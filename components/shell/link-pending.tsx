"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";

// Public tools render in the initial HTML. On a slow client navigation
// show progress without obscuring the page or changing the link's name.
export function LinkPending({ insideMark = false }: { insideMark?: boolean }) {
  const { pending } = useLinkStatus();
  const t = useTranslations("common");
  if (!pending) return null;
  if (insideMark)
    return (
      <span role="status" className="brand-wait no-print">
        <span className="sr-only">{t("loading")}</span>
      </span>
    );
  return createPortal(
    <div className="link-pending no-print" role="status">
      <span className="sr-only">{t("loading")}</span>
      <span className="skeleton" />
    </div>,
    document.body,
  );
}
