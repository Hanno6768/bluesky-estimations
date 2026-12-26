"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import { RequestError, errorKey } from "@/lib/client";
import type { Project } from "@/lib/contracts/projects";
import { createProject, draft, updateProject } from "@/lib/project-client";

type Status = "saved" | "saving" | "failed" | "conflict";
type Edit = { value: Project; refresh: Set<string> };

// One write at a time. A response only replaces the visible document if no
// newer edit has arrived. Revisions always come from the server.
export function useAutosave(original: Project) {
  const t = useTranslations(),
    router = useRouter();
  const [project, setProject] = useState(original);
  const [state, status] = useState<Status>("saved");
  const [failure, setFailure] = useState<string>();
  const server = useRef(original),
    current = useRef(original);
  const queued = useRef<Edit | null>(null),
    writing = useRef(false),
    conflict = useRef(false);
  async function flush() {
    if (!queued.current || writing.current || conflict.current) return;
    writing.current = true;
    status("saving");
    while (queued.current) {
      const edit = queued.current;
      queued.current = null;
      try {
        const saved = await updateProject(
          original.id,
          server.current.version,
          draft(edit.value, edit.refresh),
        );
        server.current = saved;
        if (!queued.current) {
          setProject(saved);
          current.current = saved;
          status("saved");
          setFailure(undefined);
        }
      } catch (e) {
        const changed = e instanceof RequestError && e.status === 409;
        conflict.current = changed;
        status(changed ? "conflict" : "failed");
        setFailure(errorKey(e));
        const later = queued.current as Edit | null;
        queued.current = later
          ? { ...later, refresh: new Set([...later.refresh, ...edit.refresh]) }
          : edit;
        break;
      }
    }
    writing.current = false;
  }
  function change(apply: (p: Project) => Project, refreshId?: string) {
    if (!navigator.onLine) {
      toast.error(t("common.offline"));
      return;
    }
    const value = apply(current.current);
    current.current = value;
    setProject(value);
    const refresh = queued.current?.refresh ?? new Set<string>();
    if (refreshId) refresh.add(refreshId);
    queued.current = { value, refresh };
    void flush();
  }
  async function saveCopy() {
    try {
      const saved = await createProject(draft(current.current));
      queued.current = null;
      status("saved");
      router.replace("/projects/" + saved.id);
    } catch (e) {
      toast.error(t(errorKey(e)));
    }
  }
  function reload() {
    queued.current = null;
    conflict.current = false;
    location.reload();
  }
  useEffect(() => {
    function hasPending() {
      return !!queued.current || writing.current;
    }
    function unload(e: BeforeUnloadEvent) {
      if (hasPending()) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    function beforeNavigation(e: Event) {
      if (hasPending() && !window.confirm(t("projects.unsaved"))) e.preventDefault();
    }
    function leaving(e: MouseEvent) {
      const anchor = (e.target as Element)?.closest("a");
      if (
        !anchor ||
        anchor.href === location.href ||
        anchor.getAttribute("href")?.startsWith("#") ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        anchor.target === "_blank"
      )
        return;
      beforeNavigation(e);
      if (e.defaultPrevented) e.stopPropagation();
    }
    window.addEventListener("beforeunload", unload);
    window.addEventListener("sky-navigate", beforeNavigation);
    document.addEventListener("click", leaving, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("sky-navigate", beforeNavigation);
      document.removeEventListener("click", leaving, true);
    };
  }, [t]);
  return { project, state, failure, change, flush, saveCopy, reload };
}
