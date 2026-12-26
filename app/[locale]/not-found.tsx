import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
export default async function NotFound() {
  const t = await getTranslations();
  return (
    <div className="shell page empty">
      <h1>{t("common.notFound")}</h1>
      <p>{t("common.missing")}</p>
      <Button asChild>
        <Link href="/">{t("nav.home")}</Link>
      </Button>
    </div>
  );
}
