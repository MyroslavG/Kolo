import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { notFound } from "next/navigation";

import { BusinessCard } from "@/components/business-card";
import { ContactAccessCard } from "@/components/contact-access-card";
import { SearchLauncher } from "@/components/search-launcher";
import { ResultsMap } from "@/components/results-map";
import { SearchResultsTracker } from "@/components/search-results-tracker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  categories,
  cities,
  getAllExploreParams,
  getCategory,
  getCity,
} from "@/lib/data";
import { searchDirectoryBusinesses } from "@/lib/directory-data";
import {
  copy,
  localizeBusinesses,
  localizeCategories,
  localizeCategory,
  localizeCities,
  localizeCity,
} from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/supabase/auth";

type ExplorePageProps = {
  params: Promise<{
    city: string;
    category: string;
  }>;
  searchParams?: Promise<{
    q?: string;
    localOnly?: string;
  }>;
};

export function generateStaticParams() {
  return getAllExploreParams();
}

export async function generateMetadata({
  params,
}: ExplorePageProps): Promise<Metadata> {
  const { city: citySlug, category: categorySlug } = await params;
  const locale = await getRequestLocale();
  const labels = copy[locale].explore;
  const city = getCity(citySlug);
  const category = getCategory(categorySlug);

  if (!city || !category) {
    return {
      title: labels.fallbackTitle,
    };
  }

  const localizedCity = localizeCity(city, locale);
  const localizedCategory = localizeCategory(category, locale);

  return {
    title: labels.title(localizedCategory.name, localizedCity.name),
    description: labels.metadataDescription(
      localizedCategory.name,
      localizedCity.name,
      localizedCity.province,
    ),
    alternates: {
      canonical: `/${city.slug}/${category.slug}`,
    },
  };
}

export default async function ExplorePage({
  params,
  searchParams,
}: ExplorePageProps) {
  const { city: citySlug, category: categorySlug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const query = resolvedSearchParams.q;
  const localOnly = resolvedSearchParams.localOnly === "1";
  const locale = await getRequestLocale();
  const labels = copy[locale];
  const city = getCity(citySlug);
  const category = getCategory(categorySlug);
  const user = await getCurrentUser();
  const canViewContacts = Boolean(user);

  if (!city || !category) {
    notFound();
  }

  const nextParams = new URLSearchParams();

  if (query) {
    nextParams.set("q", query);
  }

  if (localOnly) {
    nextParams.set("localOnly", "1");
  }

  const nextPath = `/${city.slug}/${category.slug}${
    nextParams.size ? `?${nextParams.toString()}` : ""
  }`;

  const localizedCity = localizeCity(city, locale);
  const localizedCategory = localizeCategory(category, locale);
  const localizedCities = localizeCities(cities, locale);
  const filterCities = localizedCities.map((localizedFilterCity) => ({
    ...localizedFilterCity,
    summary: "",
  }));
  const localizedCategories = localizeCategories(categories, locale);
  const exploreBusinesses = localizeBusinesses(
    await searchDirectoryBusinesses({
      categorySlug: category.slug,
      citySlug: city.slug,
      currentUserId: user?.id,
      localOnly,
      query,
    }),
    locale,
  );
  const mapBusinesses = exploreBusinesses.map(({ address, id, name, slug }) => ({
    address,
    id,
    name,
    slug,
  }));

  return (
    <div className="bg-background">
      <SearchResultsTracker
        categorySlug={category.slug}
        city={city.slug}
        enabled
        localOnly={localOnly}
        query={query}
        resultCount={exploreBusinesses.length}
        source="city_category_route"
      />
      <section className="container pt-4 sm:pt-6">
        <div className="flex min-w-0 flex-col gap-4 rounded-[1.75rem] bg-[#211529] p-4 text-white sm:p-7 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-[-0.045em] [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl">
              {labels.explore.title(localizedCategory.name, localizedCity.name)}
            </h1>
            <p className="mt-2 text-sm font-medium text-white/75 [overflow-wrap:anywhere]">
              {locale === "uk" ? "Знайдено" : "Results"}: {exploreBusinesses.length}
              {localOnly ? ` · ${labels.search.localOnly}` : null}
            </p>
          </div>
          <div className="min-w-0 md:w-[42%] md:max-w-md md:shrink-0">
            <SearchLauncher
              tone="filters"
              cities={filterCities}
              categories={localizedCategories}
              defaultCity={city.slug}
              defaultCategory={category.slug}
              defaultLocalOnly={localOnly}
              defaultQuery={query}
              locale={locale}
            />
          </div>
        </div>
      </section>

      <section className="container grid gap-5 pb-12 pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,30%)]">
        <div>
          {exploreBusinesses.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 [&>:only-child]:col-span-full">
              {exploreBusinesses.map((business, index) => (
                <BusinessCard
                  key={business.slug}
                  business={business}
                  canViewContacts={canViewContacts}
                  priority={index < 2}
                  locale={locale}
                  searchTracking={
                    query?.trim()
                      ? { position: index + 1, query }
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border bg-card p-8 text-center">
              <h2 className="text-2xl font-bold">{labels.explore.noPlaces}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                {labels.explore.noPlacesText}
              </p>
              <Button asChild className="mt-5" variant="outline">
                <Link href={`/${city.slug}/${category.slug}`}>
                  {labels.common.clearSearch}
                </Link>
              </Button>
            </div>
          )}
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-24 overflow-hidden rounded-[1.5rem] border border-foreground/10 bg-card shadow-sm">
            <div className="flex items-center justify-between border-b bg-card/95 p-4">
              <div>
                <p className="text-xs font-black uppercase text-primary">
                  {labels.explore.mapPreview}
                </p>
                <p className="text-sm font-bold">
                  {labels.explore.area(localizedCity.name)}
                </p>
              </div>
              <Badge variant="outline">{localizedCategory.name}</Badge>
            </div>
            {canViewContacts ? (
              <ResultsMap
                businesses={mapBusinesses}
                title={labels.explore.mapTitle(
                  localizedCategory.name,
                  localizedCity.name,
                )}
                labels={{
                  mapPreview: labels.explore.mapPreview,
                  noAddresses: labels.explore.mapNoAddresses,
                  showing: labels.explore.mapShowing,
                  openInMaps: labels.explore.openInMaps,
                }}
              />
            ) : (
              <div className="grid place-items-center bg-card p-2">
                <ContactAccessCard
                  className="max-w-sm"
                  locale={locale}
                  nextPath={nextPath}
                  tone="map"
                />
              </div>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
