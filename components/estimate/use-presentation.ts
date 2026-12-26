"use client";

import { useMemo } from "react";
import { useLocale, useMessages } from "next-intl";
import { useApp } from "@/components/shell/provider";
import type { Presentation } from "@/lib/presentation";

/** Keep the client on the dictionary supplied for this request, including offline. */
export function usePresentation() {
  const locale = useLocale();
  const { digits } = useApp();
  const copy = useMessages() as Presentation["copy"];
  return useMemo(() => ({ locale, digits, copy }), [locale, digits, copy]);
}
