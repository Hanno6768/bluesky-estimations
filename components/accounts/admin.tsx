"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Glyph } from "../ui/glyph";
import { Menu, MenuItem } from "../ui/menu";
import { Dialog } from "../ui/dialog";
import { useApp } from "../shell/provider";
import { request, errorKey, RequestError } from "@/lib/client";
import type { AdminDashboard, AdminAction, AdminUser } from "@/lib/contracts/admin";
import { dateLabel } from "@/lib/presentation";
import { formatNumber } from "@/lib/calc";

type Intent =
  { action: AdminAction; person: AdminUser } | { action: "resolve-feedback"; id: string };
const categories = ["users", "verified", "suspended", "admins", "projects", "items"] as const;
function Cell({
  caption,
  children,
  numeric = false,
}: {
  caption: string;
  children: ReactNode;
  numeric?: boolean;
}) {
  return (
    <td>
      <span className="mobile-column" aria-hidden="true">
        {caption}
      </span>
      <div className={numeric ? "mono" : undefined}>{children}</div>
    </td>
  );
}
export default function Admin() {
  const t = useTranslations(),
    locale = useLocale(),
    { user, digits, online } = useApp();
  const [query, search] = useState(""),
    [page, jump] = useState(1);
  const [data, set] = useState<AdminDashboard | null>(null),
    [error, fail] = useState("");
  const [revision, refresh] = useState(0),
    [intent, choose] = useState<Intent | null>(null),
    [busy, setBusy] = useState(false);
  const number = (n: number) => formatNumber(n, locale, digits);
  const date = (value: string) => dateLabel(value, locale, digits, true);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => {
        const params = new URLSearchParams({ query, page: String(page) });
        request<AdminDashboard>("/api/admin?" + params, "GET", undefined, controller.signal)
          .then((result) => {
            set(result);
            fail("");
          })
          .catch((e) => {
            if (!controller.signal.aborted) fail(errorKey(e));
          });
      },
      query ? 250 : 0,
    );
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [page, query, revision]);
  async function apply() {
    if (!intent) return;
    setBusy(true);
    try {
      if (intent.action === "resolve-feedback")
        await request("/api/feedback/" + intent.id, "DELETE");
      else await request("/api/admin", "POST", { userId: intent.person.id, action: intent.action });
      toast.success(t(intent.action === "resolve-feedback" ? "admin.resolved" : "admin.done"));
      choose(null);
      refresh((v) => v + 1);
    } catch (e) {
      toast.error(
        t(
          e instanceof RequestError && [400, 403, 409].includes(e.status)
            ? "admin.denied"
            : errorKey(e),
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  function menu(person: AdminUser) {
    if (person.id === user?.id) return <strong className="caption">{t("admin.you")}</strong>;
    const actions: AdminAction[] = [
      "revoke-sessions",
      person.suspended ? "restore" : "suspend",
      person.role === "admin" ? "revoke-admin" : "grant-admin",
    ];
    return (
      <Menu
        trigger={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("projects.more", { name: person.name })}
          >
            <Glyph name="dots" />
          </Button>
        }
      >
        {actions.map((action) => (
          <MenuItem
            key={action}
            disabled={
              !online || (action === "grant-admin" && (!person.emailVerified || person.suspended))
            }
            onSelect={() => choose({ action, person })}
          >
            {t("admin.actions." + action)}
          </MenuItem>
        ))}
      </Menu>
    );
  }
  return (
    <div className="shell page admin">
      <div className="page-head">
        <h1>{t("admin.title")}</h1>
        <p className="lead">{t("admin.intro")}</p>
      </div>
      {error && (
        <div className="save-issue" role="alert">
          <p>{t(error)}</p>
          <Button onClick={() => refresh((v) => v + 1)}>{t("common.retry")}</Button>
        </div>
      )}
      {!data && !error && (
        <div className="loading">
          <div className="skeleton h-24" />
          <div className="skeleton h-72" role="status" aria-label={t("common.loading")} />
        </div>
      )}
      {data && (
        <>
          <dl className="stats">
            {categories.map((key) => (
              <div key={key}>
                <dt>{t("admin." + key)}</dt>
                <dd className="mono">{number(data.stats[key])}</dd>
              </div>
            ))}
          </dl>
          <section className="panel admin-section">
            <div className="spread">
              <h2>{t("admin.users")}</h2>
              <div className="search">
                <Glyph name="search" />
                <input
                  className="control"
                  aria-label={t("admin.search")}
                  placeholder={t("admin.search")}
                  maxLength={100}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    jump(1);
                    search(e.target.value);
                  }}
                />
              </div>
            </div>
            <div className="table-scroll" tabIndex={0} role="region" aria-label={t("admin.users")}>
              <table className="admin-table">
                <thead>
                  <tr>
                    {["name", "status", "role", "projects", "sessions", "last"].map((k) => (
                      <th key={k} scope="col">
                        {t("admin." + k)}
                      </th>
                    ))}
                    <th scope="col">{t("common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <th scope="row">
                        <bdi>{u.name}</bdi>
                        <span dir="ltr">{u.email}</span>
                      </th>
                      <Cell caption={t("admin.status")}>
                        <span className={u.suspended ? "destructive" : undefined}>
                          {t(
                            u.suspended
                              ? "admin.suspended"
                              : u.emailVerified
                                ? "admin.verified"
                                : "admin.pending",
                          )}
                        </span>
                      </Cell>
                      <Cell caption={t("admin.role")}>{t("admin." + u.role)}</Cell>
                      <Cell caption={t("admin.projects")} numeric>
                        {number(u.projectCount)}
                      </Cell>
                      <Cell caption={t("admin.sessions")} numeric>
                        {number(u.sessionCount)}
                      </Cell>
                      <Cell caption={t("admin.last")}>
                        {u.lastActiveAt ? date(u.lastActiveAt) : "—"}
                      </Cell>
                      <Cell caption={t("common.actions")}>{menu(u)}</Cell>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!data.users.length && (
              <p role="status" className="caption">
                {t("admin.empty")}
              </p>
            )}
            {data.pages > 1 && (
              <div className="pagination">
                <Button
                  variant="secondary"
                  size="small"
                  disabled={page <= 1}
                  onClick={() => jump(page - 1)}
                >
                  {t("common.previous")}
                </Button>
                <bdi>
                  {number(data.page)} / {number(data.pages)}
                </bdi>
                <Button
                  variant="secondary"
                  size="small"
                  disabled={page >= data.pages}
                  onClick={() => jump(page + 1)}
                >
                  {t("common.next")}
                </Button>
              </div>
            )}
          </section>
          <section className="panel admin-section">
            <h2>{t("admin.feedback")}</h2>
            {data.feedback.length ? (
              <ul>
                {data.feedback.map((n) => (
                  <li className="report" key={n.id}>
                    <div>
                      <p lang={n.locale} dir="auto">
                        {n.message}
                      </p>
                      <time className="caption">{date(n.createdAt)}</time>
                    </div>
                    <Button
                      size="small"
                      variant="secondary"
                      disabled={!online}
                      onClick={() => choose({ action: "resolve-feedback", id: n.id })}
                    >
                      {t("admin.resolve")}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="caption">{t("admin.noReports")}</p>
            )}
          </section>
          <section className="panel admin-section">
            <h2>{t("admin.activity")}</h2>
            {data.events.length ? (
              <div
                className="table-scroll"
                role="region"
                tabIndex={0}
                aria-label={t("admin.activity")}
              >
                <table className="admin-table">
                  <thead>
                    <tr>
                      {["createdAt", "actor", "event", "target"].map((key) => (
                        <th key={key} scope="col">
                          {t("admin." + key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.events.map((event) => (
                      <tr key={event.id}>
                        <Cell caption={t("admin.createdAt")}>{date(event.createdAt)}</Cell>
                        <Cell caption={t("admin.actor")}>
                          <bdi>{event.actorEmail ?? t("admin.system")}</bdi>
                        </Cell>
                        <Cell caption={t("admin.event")}>
                          {t(
                            event.action === "resolve-feedback"
                              ? "admin.resolve-feedback"
                              : "admin.actions." + event.action,
                          )}
                        </Cell>
                        <Cell caption={t("admin.target")}>
                          <bdi>{event.targetEmail ?? "—"}</bdi>
                        </Cell>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="caption">{t("admin.noEvents")}</p>
            )}
          </section>
        </>
      )}
      {intent && (
        <Dialog
          open
          title={
            intent.action === "resolve-feedback"
              ? t("admin.resolveText")
              : t("admin.confirm", {
                  action: t("admin.actions." + intent.action),
                  email: intent.person.email,
                })
          }
          description={
            intent.action === "resolve-feedback" ? undefined : t("admin.impact." + intent.action)
          }
          onOpenChange={() => {
            if (!busy) choose(null);
          }}
        >
          <div className="dialog-actions">
            <Button variant="secondary" disabled={busy} onClick={() => choose(null)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={apply} disabled={busy || !online}>
              {t("common.confirm")}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
