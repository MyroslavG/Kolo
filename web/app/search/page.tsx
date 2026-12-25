import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { LoaderCircle, Search } from "lucide-react";

import { BusinessCard } from "@/components/business-card";
import { BusinessContentTiles } from "@/components/business-content-cards";
import { ContactAccessCard } from "@/components/contact-access-card";
import { ResultsMap } from "@/components/results-map";
import { SearchLauncher } from "@/components/search-launcher";
import { SearchLocationAutoFilter } from "@/components/search-location-auto-filter";
import { SearchFeedback } from "@/components/search-feedback";
import { SearchResultsTracker } from "@/components/search-results-tracker";
import { SaveSearchButton } from "@/components/save-search-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { categories, cities, getCategory, getCity } from "@/lib/data";
import {
  getDirectoryBusinesses,
  searchDirectoryBusinesses,
} from "@/lib/directory-data";
import { getSearchIntentSuggestions } from "@/lib/search-aliases";
import {
  copy,
  localizeBusinesses,
  localizeCategories,
  localizeCities,
  localizeCategory,
  localizeCity,
  type Locale,
} from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { Business } from "@/lib/types";

type SearchPageProps = {
  searchParams?: Promise<{
    q?: string;
    city?: string;
    category?: string;
    near?: string;
    lat?: string;
    lng?: string;
    radius?: string;
    localOnly?: string;
    locationReady?: string;
    openSearch?: string;
  }>;
};

export const metadata: Metadata = {
  title: "Search",
  description: "Search Ukrainian-owned businesses across Canada on Kolo.",
};

const resultForms = new Intl.PluralRules("uk");

function resultCountUk(count: number) {
  const form = resultForms.select(count);
  const noun = form === "one" ? "результат" : form === "few" ? "результати" : "результатів";
  return `${count} ${noun}`;
}

const text = {
  uk: {
    title: "Результати пошуку",
    allCategories: "Усі категорії",
    allCities: "Усі міста",
    noResults: "Нічого не знайдено",
    noResultsText:
      "Спробуйте іншу назву, місто або категорію.",
    recoveryTitle: "Можливо, ви шукали",
    recoveryText: "Оберіть один із близьких варіантів.",
    discoverTitle: "Що нового",
    discoverText:
      "Пости, події, послуги й продукти від українських бізнесів у Kolo.",
    searchBusinessTitle: "Знайти бізнес",
    detectingLocation: "Шукаємо бізнеси поруч…",
    detectingLocationText:
      "Визначаємо ваше місто. Якщо доступ до геолокації вимкнено, покажемо результати по всій Канаді.",
    clear: "Очистити пошук",
    summary: (count: number, city: string, category: string) =>
      `${resultCountUk(count)} · ${city} · ${category}`,
    nearSummary: (count: number, place: string, category: string) =>
      `${resultCountUk(count)} · поруч: ${place} · ${category}`,
  },
  en: {
    title: "Search results",
    allCategories: "All categories",
    allCities: "All cities",
    noResults: "No results found",
    noResultsText:
      "Try a different name, city or category.",
    recoveryTitle: "Maybe you meant",
    recoveryText: "Choose one of these close matches.",
    discoverTitle: "Explore",
    discoverText:
      "Posts, events, services, and products from Ukrainian businesses on Kolo.",
    searchBusinessTitle: "Find a business",
    detectingLocation: "Finding businesses near you…",
    detectingLocationText:
      "We’re checking your location. If location access is off, we’ll show results across Canada.",
    clear: "Clear search",
    summary: (count: number, city: string, category: string) =>
      `${count} result${count === 1 ? "" : "s"} · ${city} · ${category}`,
    nearSummary: (count: number, place: string, category: string) =>
      `${count} result${count === 1 ? "" : "s"} · near ${place} · ${category}`,
  },
} satisfies Record<Locale, Record<string, string | ((...args: never[]) => string)>>;

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const locale = await getRequestLocale();
  const labels = text[locale];
  const commonLabels = copy[locale];
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const query = resolvedSearchParams.q;
  const citySlug = resolvedSearchParams.city;
  const categorySlug = resolvedSearchParams.category;
  const near = resolvedSearchParams.near?.trim();
  const latitude = Number(resolvedSearchParams.lat);
  const longitude = Number(resolvedSearchParams.lng);
  const radiusInKm = Number(resolvedSearchParams.radius) || 75;
  const localOnly = resolvedSearchParams.localOnly === "1";
  const locationReady = resolvedSearchParams.locationReady === "1";
  const shouldOpenSearch = resolvedSearchParams.openSearch === "1";
  const coordinates =
    Number.isFinite(latitude) && Number.isFinite(longitude)
      ? { latitude, longitude }
      : undefined;
  const shouldShowDiscovery =
    !query &&
    !citySlug &&
    !categorySlug &&
    !near &&
    !coordinates &&
    !localOnly &&
    !locationReady;
  const shouldAutoDetectLocation =
    !shouldShowDiscovery && !citySlug && !near && !coordinates && !locationReady;
  const hasSearchIntent = Boolean(
    query?.trim() || citySlug || categorySlug || near || coordinates || localOnly,
  );
  const city = citySlug ? getCity(citySlug) : undefined;
  const category = categorySlug ? getCategory(categorySlug) : undefined;
  const user = await getCurrentUser();
  const canViewContacts = Boolean(user);
  const nextParams = new URLSearchParams();

  if (query) {
    nextParams.set("q", query);
  }

  if (citySlug) {
    nextParams.set("city", citySlug);
  }

  if (categorySlug) {
    nextParams.set("category", categorySlug);
  }

  if (near) {
    nextParams.set("near", near);
  }

  if (resolvedSearchParams.lat) {
    nextParams.set("lat", resolvedSearchParams.lat);
  }

  if (resolvedSearchParams.lng) {
    nextParams.set("lng", resolvedSearchParams.lng);
  }

  if (resolvedSearchParams.radius) {
    nextParams.set("radius", resolvedSearchParams.radius);
  }

  if (localOnly) {
    nextParams.set("localOnly", "1");
  }

  const nextPath = `/search${nextParams.size ? `?${nextParams.toString()}` : ""}`;
  const recoverySuggestions = getSearchIntentSuggestions(query, locale);
  const localizedCities = localizeCities(cities, locale).map((cityOption) => ({
    ...cityOption,
    summary: "",
  }));
  const localizedCategories = localizeCategories(categories, locale);
  const localizedCity = city ? localizeCity(city, locale) : undefined;
  const localizedCategory = category
    ? localizeCategory(category, locale)
    : undefined;
  const savedSearchCity = city?.name ?? near ?? "";
  const canSaveSearch = Boolean(
    query?.trim() || savedSearchCity.trim() || category?.slug,
  );

  async function checkSavedSearch(userId: string) {
    const supabase = await createClient();
    const { data: savedSearch } = await supabase
      .from("saved_searches")
      .select("id")
      .eq("user_id", userId)
      .eq("query", query?.trim() ?? "")
      .eq("city", savedSearchCity.trim())
      .eq("category_slug", category?.slug ?? "")
      .eq("local_only", localOnly)
      .maybeSingle();
    return Boolean(savedSearch);
  }

  const resultsTask = shouldAutoDetectLocation || shouldShowDiscovery
    ? []
    : searchDirectoryBusinesses({
        query,
        citySlug: coordinates ? undefined : city?.slug,
        categorySlug: category?.slug,
        coordinates,
        currentUserId: user?.id,
        localOnly,
        radiusInKm,
      });
  const discoveryTask = shouldShowDiscovery
    ? getDirectoryBusinesses(user?.id, { includeContentItems: true })
    : [];
  const [results, discoveryBusinesses, isSavedSearch] = await Promise.all([
    resultsTask,
    discoveryTask,
    user && canSaveSearch && !shouldAutoDetectLocation ? checkSavedSearch(user.id) : false,
  ]);
  const localizedResults = localizeBusinesses(results, locale);
  const localizedDiscoveryBusinesses = localizeBusinesses(
    discoveryBusinesses,
    locale,
  );
  const discoveryEntries = getDiscoveryEntries(localizedDiscoveryBusinesses);
  const mapResults = localizedResults.map(({ address, id, name, slug }) => ({
    address,
    id,
    name,
    slug,
  }));
  const summary = labels.summary as (
    count: number,
    city: string,
    category: string,
  ) => string;
  const nearSummary = labels.nearSummary as (
    count: number,
    place: string,
    category: string,
  ) => string;
  const summaryText = shouldAutoDetectLocation
    ? (labels.detectingLocation as string)
    : shouldShowDiscovery
      ? (labels.discoverText as string)
    : near && coordinates
      ? nearSummary(
          localizedResults.length,
          near,
          localizedCategory?.name ?? (labels.allCategories as string),
        )
      : summary(
          localizedResults.length,
          localizedCity?.name ?? (labels.allCities as string),
          localizedCategory?.name ?? (labels.allCategories as string),
        );

  return (
    <div className="bg-background">
      <SearchResultsTracker
        categorySlug={category?.slug}
        city={coordinates ? near : city?.slug ?? near}
        enabled={!shouldShowDiscovery && !shouldAutoDetectLocation}
        localOnly={localOnly}
        query={query}
        radiusInKm={coordinates ? radiusInKm : undefined}
        resultCount={localizedResults.length}
        source="web_search"
      />
      <SearchLocationAutoFilter
        categories={categorySlug}
        cities={cities}
        enabled={shouldAutoDetectLocation}
        locale={locale}
        localOnly={localOnly}
        query={query}
        radius={resolvedSearchParams.radius}
      />
      <section className="container pt-4 sm:pt-6">
        <div className="flex flex-col gap-5 rounded-[1.75rem] bg-[#211529] p-5 text-white sm:p-7 md:flex-row md:items-center md:justify-between lg:p-9">
          <div className="min-w-0">
            <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-[-0.045em] [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl">
              {shouldShowDiscovery
                ? labels.discoverTitle
                : query?.trim() || localizedCategory?.name || labels.title}
            </h1>
            <p className="mt-2 text-sm font-medium leading-6 text-white/75 [overflow-wrap:anywhere]">
              {summaryText}
            </p>
          </div>
          <div className="min-w-0 md:w-[42%] md:max-w-md md:shrink-0">
            <SearchLauncher
              tone="hero"
              className="h-12 sm:h-14"
              categories={localizedCategories}
              cities={localizedCities}
              defaultCity={city?.slug}
              defaultCategory={category?.slug ?? "all"}
              defaultCoordinates={coordinates}
              defaultLocalOnly={localOnly}
              defaultLocation={near}
              defaultOpen={shouldOpenSearch}
              defaultQuery={query}
              locale={locale}
            />
          </div>
        </div>
      </section>

      <section
        className={
          shouldShowDiscovery
            ? "container pt-5 pb-12"
            : "container grid gap-5 pt-5 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(300px,30%)]"
        }
      >
        <div>
          {shouldShowDiscovery && discoveryEntries.length > 0 ? (
            <BusinessContentTiles
              canViewContacts={canViewContacts}
              entries={discoveryEntries}
              labels={getBusinessContentLabels(locale)}
              locale={locale}
              nextPath={nextPath}
            />
          ) : shouldAutoDetectLocation ? (
            <SearchLoadingState
              title={labels.detectingLocation as string}
              text={labels.detectingLocationText as string}
            />
          ) : !shouldShowDiscovery && localizedResults.length > 0 ? (
            <div>
              {canSaveSearch ? (
                <div className="mb-3 flex justify-start">
                  <SaveSearchButton
                    locale={locale}
                    canSave={Boolean(user)}
                    categorySlug={category?.slug}
                    city={savedSearchCity}
                    isSaved={isSavedSearch}
                    localOnly={localOnly}
                    query={query}
                  />
                </div>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2 [&>:only-child]:col-span-full">
                {localizedResults.map((business, index) => (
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
              <SearchFeedback
                categorySlug={category?.slug}
                city={coordinates ? near : city?.slug ?? near}
                enabled={
                  hasSearchIntent &&
                  !shouldAutoDetectLocation &&
                  !shouldShowDiscovery
                }
                locale={locale}
                localOnly={localOnly}
                query={query}
                radiusInKm={coordinates ? radiusInKm : undefined}
                resultCount={localizedResults.length}
                source="web_search"
              />
            </div>
          ) : (
            <div className="rounded-[1.75rem] border border-foreground/10 bg-card px-5 py-10 text-center">
              <Search className="mx-auto h-10 w-10 text-primary" />
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight">
                {labels.noResults as string}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                {shouldShowDiscovery
                  ? locale === "uk" ? "Спробуйте пошук за назвою або категорією бізнесу." : "Search by business name or category."
                  : labels.noResultsText as string}
              </p>
              {hasSearchIntent ? (
                <Button asChild className="mt-5 rounded-full">
                  <Link href={`/feed?${new URLSearchParams({
                    ask: "1",
                    q: query?.trim() || localizedCategory?.name || "",
                    city: localizedCity?.name || near || "",
                  })}`}>
                    {locale === "uk" ? "Запитати у спільноти" : "Ask the community"}
                  </Link>
                </Button>
              ) : null}
              {recoverySuggestions.length ? (
                <div className="mx-auto mt-5 max-w-lg border-t pt-5">
                  <p className="text-sm font-black">
                    {labels.recoveryTitle as string}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {labels.recoveryText as string}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {recoverySuggestions.map((suggestion) => {
                      const suggestionParams = new URLSearchParams(nextParams);
                      suggestionParams.set("q", suggestion.query);
                      suggestionParams.set("category", suggestion.categorySlug);

                      return (
                        <Button
                          asChild
                          key={`${suggestion.categorySlug}-${suggestion.query}`}
                          size="sm"
                          variant="outline"
                        >
                          <Link href={`/search?${suggestionParams.toString()}`} loadingName={suggestion.query}>
                            {suggestion.title}
                          </Link>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              {canSaveSearch ? (
                <div className="mt-5 flex justify-center">
                  <SaveSearchButton
                    locale={locale}
                    canSave={Boolean(user)}
                    categorySlug={category?.slug}
                    city={savedSearchCity}
                    isSaved={isSavedSearch}
                    localOnly={localOnly}
                    query={query}
                  />
                </div>
              ) : null}
              <Button asChild className="mt-5 rounded-full" variant="outline">
                <Link href="/search">{labels.clear as string}</Link>
              </Button>
            </div>
          )}
        </div>
        {shouldShowDiscovery ? null : (
        <aside className="hidden lg:block">
          <div className="sticky top-24 overflow-hidden rounded-[1.5rem] border border-foreground/10 bg-card shadow-sm">
            {shouldAutoDetectLocation ? (
              <div className="grid min-h-72 place-items-center bg-muted/40 p-6">
                <Skeleton className="h-80 w-full rounded-lg" />
              </div>
            ) : canViewContacts ? (
              <ResultsMap
                businesses={mapResults}
                title={commonLabels.explore.mapPreview}
                labels={{
                  mapPreview: commonLabels.explore.mapPreview,
                  noAddresses: commonLabels.explore.mapNoAddresses,
                  showing: commonLabels.explore.mapShowing,
                  openInMaps: commonLabels.explore.openInMaps,
                }}
              />
            ) : (
              <div className="bg-card">
                <ContactAccessCard
                  className="max-w-none"
                  locale={locale}
                  nextPath={nextPath}
                  tone="map"
                />
              </div>
            )}
          </div>
        </aside>
        )}
      </section>
    </div>
  );
}

function SearchLoadingState({
  text,
  title,
}: {
  text: string;
  title: string;
}) {
  return (
    <div role="status" className="rounded-[1.75rem] border border-foreground/10 bg-card p-5 sm:p-8">
      <span className="grid size-11 place-items-center rounded-full bg-[#ffd54d] text-[#211529]">
        <LoaderCircle aria-hidden className="size-6 motion-safe:animate-spin" />
      </span>
      <h2 className="mt-4 text-2xl font-extrabold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {text}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-56 rounded-3xl motion-reduce:animate-none" />
        <Skeleton className="h-56 rounded-3xl motion-reduce:animate-none" />
      </div>
    </div>
  );
}

function getDiscoveryEntries(businesses: Business[]) {
  return businesses
    .flatMap((business) =>
      (business.contentItems ?? []).map((item) => ({
        business,
        item,
      })),
    )
    .sort(
      (firstEntry, secondEntry) =>
        getContentTime(secondEntry.item) - getContentTime(firstEntry.item),
    )
    .slice(0, 80);
}

function getContentTime(item: NonNullable<Business["contentItems"]>[number]) {
  const value = item?.updatedAt || item?.createdAt;
  const time = value ? new Date(value).getTime() : 0;

  return Number.isFinite(time) ? time : 0;
}

function getBusinessContentLabels(locale: Locale) {
  return locale === "uk"
    ? {
        contactSignInText:
          "Контакти, локацію та посилання видно лише після входу.",
        contactSignInTitle: "Увійдіть, щоб побачити контакти",
        service: "Послуга",
        event: "Подія",
        product: "Продукт",
        available: "В наявності",
        outOfStock: "Немає в наявності",
        free: "Безкоштовно",
        link: "Посилання",
        online: "Онлайн",
        signIn: "Увійти",
        businessContacts: "Контакти бізнесу",
      }
    : {
        contactSignInText:
          "Contacts, location, and external links are visible after sign-in.",
        contactSignInTitle: "Sign in to view contacts",
        service: "Service",
        event: "Event",
        product: "Product",
        available: "Available",
        outOfStock: "Out of stock",
        free: "Free",
        link: "Link",
        online: "Online",
        signIn: "Sign in",
        businessContacts: "Business contacts",
      };
}
