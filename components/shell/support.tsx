"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/forms";
import { Button } from "@/components/ui/button";
import { useApp } from "./provider";
import { request, errorKey } from "@/lib/client";
export default function Support({ mode }: { mode: "feedback" | "shortcuts" }) {
  const { show, online } = useApp(),
    t = useTranslations(),
    locale = useLocale();
  const [busy, setBusy] = useState(false);
  const shortcut = mode === "shortcuts";
  return (
    <Dialog
      open
      onOpenChange={() => show(null)}
      title={t(shortcut ? "nav.help" : "nav.feedbackTitle")}
      description={shortcut ? undefined : t("nav.feedbackBody")}
    >
      {shortcut ? (
        <dl className="shortcuts">
          {[
            [t("nav.commandKey"), "openCommand"],
            [t("nav.keyEnter"), "enter"],
            [t("nav.keyEsc"), "escape"],
            ["?", "helpKey"],
          ].map(([key, desc]) => (
            <div key={key}>
              <dt>{t("nav." + desc)}</dt>
              <dd>
                <kbd dir="ltr">{key}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const message = String(new FormData(e.currentTarget).get("message")).trim();
            if (!message) {
              toast.error(t("validation.requiredText"));
              return;
            }
            setBusy(true);
            try {
              await request("/api/feedback", "POST", { message, locale });
              toast.success(t("nav.sent"));
              show(null);
            } catch (error) {
              toast.error(t(errorKey(error)));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field id="feedback" label={t("nav.message")}>
            <textarea
              className="control"
              id="feedback"
              required
              name="message"
              maxLength={1500}
              rows={5}
              dir="auto"
            />
          </Field>
          <Button type="submit" disabled={busy || !online}>
            {t("nav.feedback")}
          </Button>
        </form>
      )}
    </Dialog>
  );
}
