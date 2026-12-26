import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ModuleId } from "@/lib/calc/constants";

const imageSizes =
  "(max-width: 576px) 93vw,(max-width: 816px) 480px,(max-width: 1460px) 50vw,728px";
const sourceList = (extension: "avif" | "webp") =>
  [480, 672, 720, 960, 1440].map((w) => `/art/site-${w}.${extension} ${w}w`).join(", ");

export function SiteIllustration({ eager = true }: { eager?: boolean }) {
  const t = useTranslations("home");
  return (
    <figure className="site-illustration">
      {eager && (
        <link
          rel="preload"
          as="image"
          type="image/avif"
          imageSrcSet={sourceList("avif")}
          imageSizes={imageSizes}
          fetchPriority="high"
        />
      )}
      <picture>
        <source type="image/avif" sizes={imageSizes} srcSet={sourceList("avif")} />
        <source type="image/webp" sizes={imageSizes} srcSet={sourceList("webp")} />
        <Image
          unoptimized
          src="/art/site-1440.webp"
          width={1440}
          height={960}
          alt={t("hero")}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
        />
      </picture>
    </figure>
  );
}
export function TradeArt({ module, className }: { module: ModuleId; className?: string }) {
  return (
    <Image
      unoptimized
      src={`/art/${module}.svg`}
      loading="eager"
      fetchPriority="low"
      width={176}
      height={122}
      alt=""
      className={className ?? "trade-art"}
    />
  );
}

export function Rule() {
  return (
    <svg
      width="37"
      height="14"
      viewBox="0 0 37 14"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <path d="M1 12h35M1 2v10m5-5v5m5-5v5m5-5v5m5-10v10m5-5v5m5-5v5m5-5v5" />
    </svg>
  );
}
