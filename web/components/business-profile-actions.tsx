import { NavigationLink as Link } from "@/components/navigation-feedback";

import { Button } from "@/components/ui/button";
import { copy, type Locale } from "@/lib/i18n";

type BusinessProfileActionsProps = {
  dashboardHref: string;
  locale: Locale;
};

export function BusinessProfileActions({
  dashboardHref,
  locale,
}: BusinessProfileActionsProps) {
  const labels = copy[locale].claim;

  return (
    <Button asChild variant="brand" className="min-h-12 w-full justify-center whitespace-normal">
      <Link href={dashboardHref}>{labels.claim}</Link>
    </Button>
  );
}
