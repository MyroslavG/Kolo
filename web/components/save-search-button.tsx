import type { Locale } from "@/lib/i18n";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { Bookmark, Check } from "lucide-react";

import { saveSearch } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";

export function SaveSearchButton({
  canSave,
  locale,
  categorySlug,
  city,
  isSaved,
  localOnly,
  query,
}: {
  canSave: boolean;
  locale: Locale;
  categorySlug?: string;
  city?: string;
  isSaved: boolean;
  localOnly: boolean;
  query?: string;
}) {
  const labels = locale === "uk" ? {
    save: "Стежити за пошуком",
    saved: "Ви стежите за пошуком",
    signIn: "Увійдіть, щоб стежити",
  } : {
    save: "Follow search",
    saved: "Following",
    signIn: "Sign in to follow",
  };
  const label = canSave ? (isSaved ? labels.saved : labels.save) : labels.signIn;

  if (!canSave) {
    const params = new URLSearchParams();
    if (query?.trim()) params.set("q", query.trim());
    if (city) params.set("near", city);
    if (categorySlug && categorySlug !== "all") params.set("category", categorySlug);
    if (localOnly) params.set("localOnly", "1");
    const searchPath = params.size ? "/search?" + params : "/search";
    return (
      <Button asChild className="rounded-full" size="sm" variant="outline">
        <Link href={`/dashboard?next=${encodeURIComponent(searchPath)}`}>
          <Bookmark className="h-3.5 w-3.5" strokeWidth={2.6} />
          {label}
        </Link>
      </Button>
    );
  }

  if (isSaved) {
    return (
      <Button className="rounded-full" disabled size="sm" variant="secondary">
        <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
        {label}
      </Button>
    );
  }

  return (
    <form action={saveSearch}>
      <input name="query" type="hidden" value={query?.trim() ?? ""} />
      <input name="city" type="hidden" value={city?.trim() ?? ""} />
      <input name="categorySlug" type="hidden" value={categorySlug?.trim() ?? ""} />
      <input name="localOnly" type="hidden" value={localOnly ? "1" : "0"} />
      <Button className="rounded-full" size="sm" type="submit" variant="outline">
        <Bookmark className="h-3.5 w-3.5" strokeWidth={2.6} />
        {label}
      </Button>
    </form>
  );
}
