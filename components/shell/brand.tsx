import type { CSSProperties } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { signature } from "@/lib/brand";
import { LinkPending } from "./link-pending";

export function Brand() {
  const locale = useLocale();
  const t = useTranslations("brand");
  const { markWidth, width, height } = signature("compact", locale, "light");
  return (
    <Link href="/" prefetch={false} className="brand" aria-label={t("name")}>
      <div
        className="brand-emblem brand-signature"
        style={{ "--mark-width": markWidth, "--signature-ratio": width / height } as CSSProperties}
      >
        {(["light", "dark"] as const).map((theme) => (
          <Image
            key={theme}
            className={"signature-" + theme}
            src={signature("compact", locale, theme).src}
            width={width}
            height={height}
            alt=""
            unoptimized
            loading="eager"
          />
        ))}
        <LinkPending insideMark />
      </div>
    </Link>
  );
}
