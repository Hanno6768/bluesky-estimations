import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LinkPending } from "@/components/shell/link-pending";
import { Button } from "../ui/button";
import { Glyph } from "../ui/glyph";
import Image from "next/image";
export function GuestProjects({ create = false }: { create?: boolean }) {
  const t = useTranslations(),
    suffix = create ? "?from=new" : "?from=projects";
  return (
    <section className="shell page guest-projects">
      <div className="stack">
        <h1>{t("projects.start")}</h1>
        <p>{t("projects.guestHint")}</p>
        <div className="h-group">
          <Button asChild>
            <Link href={"/auth/sign-in" + suffix}>
              {t("nav.signIn")}
              <Glyph name="arrow" />
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href={"/auth/sign-up" + suffix}>{t("nav.signUp")}</Link>
          </Button>
        </div>
        <Link href="/quick" className="page-link">
          {t("nav.quick")}
          <Glyph name="open" width={16} />
          <LinkPending />
        </Link>
      </div>
      <Image
        src="/art/plans.svg"
        loading="eager"
        width={700}
        height={530}
        unoptimized
        alt=""
        className="plan-set"
      />
    </section>
  );
}
