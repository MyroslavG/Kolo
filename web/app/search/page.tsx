import { DiscoveryLocation } from "@/components/discovery-location";
import { generalDiscovery, outingDates } from "@/lib/local-discovery";
import { isLocationPlaceholder, nearbyCityLabel } from "@/lib/location";
import { GoogleFallback, SearchOptions } from "@/components/google-fallback";
import { redact } from "@/lib/directory-ai";
import { searchGoogle } from "@/lib/google-directory";
import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowUpRight, Globe2, LoaderCircle, MessageCircle, X } from "lucide-react";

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
import { prepareDirectoryRequest } from "@/lib/directory-request";
import { categories, cities, getCategory, getCity } from "@/lib/data";
import {
  getDirectoryBusinesses,
  searchDirectory,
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
    noResults: "Поки немає точного збігу",
    noResultsText:
      "Не знайшли бізнесу за цим запитом. Можна змінити фільтри або запитати рекомендацію у спільноти.",
    recoveryTitle: "Можливо, ви шукали",
    recoveryText: "Оберіть один із близьких варіантів.",
    discoverTitle: "Що нового",
    discoverText:
      "Пости, події, послуги й продукти від українських бізнесів у Kolo.",
    searchBusinessTitle: "Знайти бізнес",
    detectingLocation: "Шукаємо…",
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
    noResults: "No confirmed match yet",
    noResultsText:
      "Try a broader search or ask the community for a recommendation.",
    recoveryTitle: "Maybe you meant",
    recoveryText: "Choose one of these close matches.",
    discoverTitle: "Explore",
    discoverText:
      "Posts, events, services, and products from Ukrainian businesses on Kolo.",
    searchBusinessTitle: "Find a business",
    detectingLocation: "Searching…",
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
  const params = searchParams ? await searchParams : {};
  const input = typeof params.q === "string" ? params.q.trim().slice(0, 500) : "";
  const hasExplicitPlace = Boolean(params.city || params.near || (params.lat && params.lng));
  const request = await prepareDirectoryRequest(input, locale, hasExplicitPlace, params.city);
  const resolvedSearchParams = { ...params, ...request.location };
  const query = request.query || undefined;
  const citySlug = resolvedSearchParams.city;
  const categorySlug = resolvedSearchParams.category;
  const rawNear = resolvedSearchParams.near?.trim() ?? "";
  const latitude = Number(resolvedSearchParams.lat);
  const longitude = Number(resolvedSearchParams.lng);
  const coordinates = resolvedSearchParams.lat?.trim() && resolvedSearchParams.lng?.trim() &&
    Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? { latitude, longitude } : undefined;
  const city = citySlug ? getCity(citySlug) : undefined;
  const kind = request.kind;
  const discovery = kind && (request.intent?.visit || generalDiscovery(query ?? "", kind)) ? kind : undefined;
  const inferredCity = coordinates ? nearbyCityLabel(cities, coordinates) : "";
  const near = (isLocationPlaceholder(rawNear) ? inferredCity : rawNear || inferredCity) || undefined;
  // locationReady also marks a skipped or denied lookup. It does not
  // establish a location for a request that requires a real destination.
  if (kind && !city && !(near && coordinates)) {
    return (
      <DiscoveryLocation
        key={input}
        cities={localizeCities(cities, locale)}
        locale={locale}
        query={input}
        category={categorySlug}
        kind={kind}
      />
    );
  }
  const radiusInKm = kind ? 15 : Number(resolvedSearchParams.radius) || 75;
  const localOnly = Boolean(kind) || resolvedSearchParams.localOnly === "1";
  const locationReady = resolvedSearchParams.locationReady === "1" || Boolean(request.unknownPlace) || request.needsClarification;
  const shouldOpenSearch = resolvedSearchParams.openSearch === "1";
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
  const hasSearchIntent = !request.needsClarification && Boolean(
    query?.trim() || citySlug || categorySlug || near || coordinates || localOnly,
  );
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
  const recoverySuggestions = request.needsClarification ? [] : getSearchIntentSuggestions(query, locale);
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
  const googleEnabled = Boolean(process.env.GEMINI_API_KEY?.trim()) && process.env.KOLO_SEARCH_AI !== "off";
  const googleQuery = redact(query?.trim() || localizedCategory?.name || "").slice(0, 120);
  const googleCity = redact(city?.name || near || request.unknownPlace || "").slice(0, 80);
  const eventsCity = city ?? cities.find(option => option.name === near);
  const dates = discovery && (request.intent?.visit?.dates ?? outingDates(query ?? "", eventsCity?.slug ?? "", Date.now()));
  const formatDay = (day: string) => new Intl.DateTimeFormat(locale === "uk" ? "uk-UA" : "en-CA", {
    timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
  }).format(new Date(day));
  const periodLabel = dates && (dates.from === dates.through
    ? formatDay(dates.from)
    : `${formatDay(dates.from)} – ${formatDay(dates.through)}`);

  // Next encrypts the search terms captured here. Only the optional city field is editable.
  async function searchOutsideKolo(cityInput: string) {
    "use server";
    const place = googleCity || (typeof cityInput === "string" ? redact(cityInput.slice(0, 80)) : "");
    if (!place || isLocationPlaceholder(place) || !/^[\p{L}\p{M} .’',-]+$/u.test(place)) return { status: "error" } as const;
    return searchGoogle(googleQuery, place, locale, kind, dates);
  }

  const canSaveSearch = !request.needsClarification && Boolean(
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

  const resultsTask = request.needsClarification || shouldAutoDetectLocation || shouldShowDiscovery
    ? { businesses: [], suggestions: [] }
    : searchDirectory({
        discovery,
        intent: request.intent,
        placeLabel: near,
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
  const [directory, discoveryBusinesses, isSavedSearch] = await Promise.all([
    resultsTask,
    discoveryTask,
    user && canSaveSearch && !shouldAutoDetectLocation ? checkSavedSearch(user.id) : false,
  ]);
  const localizedResults = localizeBusinesses(directory.businesses, locale);
  const placesToAsk = request.unknownPlace ? [] : localizeBusinesses(directory.suggestions, locale);
  const onlyNationwide = Boolean((citySlug || near || coordinates) && localizedResults.length > 0 &&
    localizedResults.every((business) => business.nationwideFallback));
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

  const moreOptions = (
    <>
      {query && (near || citySlug) && !localOnly ? (
        <Link
          className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-muted"
          href={`/search?${new URLSearchParams({
            q: query, locationReady: "1", ...(category?.slug ? { category: category.slug } : {}),
          })}`}
        >
          <Globe2 className="size-4" aria-hidden />
          {locale === "uk" ? "Шукати по всій Канаді" : "Search across Canada"}
        </Link>
      ) : null}
      {canSaveSearch ? (
        <div className="[&_button]:min-h-11 [&_button]:w-full [&_button]:justify-start [&_button]:rounded-xl [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-3 [&_button]:shadow-none [&_button:hover]:bg-muted">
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
      <Link href="/search" className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-muted">
        <X aria-hidden className="size-4" />{labels.clear as string}
      </Link>
      {recoverySuggestions.length ? (
        <div className="mt-2 border-t px-3 py-3">
          <p className="text-sm font-black">
            {labels.recoveryTitle as string}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {labels.recoveryText as string}
          </p>
          <div className="mt-2 grid gap-1">
            {recoverySuggestions.map((suggestion) => {
              const suggestionParams = new URLSearchParams(nextParams);
              suggestionParams.set("q", suggestion.query);
              suggestionParams.set("category", suggestion.categorySlug);

              return (
                <Button
                  asChild
                  key={`${suggestion.categorySlug}-${suggestion.query}`}
                  size="sm"
                  variant="ghost" className="h-auto justify-start whitespace-normal text-left"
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
    </>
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
                : input || localizedCategory?.name || labels.title}
            </h1>
            <p className="mt-2 text-sm font-medium leading-6 text-white/75 [overflow-wrap:anywhere]">
              {placesToAsk.length
                ? [locale === "uk" ? "Без точного збігу" : "No exact match", near || localizedCity?.name, localizedCategory?.name].filter(Boolean).join(" · ")
                : summaryText}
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

      {kind && (
        <div className="container flex flex-wrap items-center gap-x-5 gap-y-1 pt-4 text-sm">
          {discovery && (
            <p className="text-muted-foreground">
              {periodLabel && <strong className="mr-2 text-foreground">{periodLabel}</strong>}
              {locale === "uk" ? "Перевірте години роботи та розклад перед візитом." : "Check opening hours and event times before visiting."}
            </p>
          )}
          {discovery && googleCity && localizedResults.length > 0 && (
            <a className="inline-flex min-h-10 items-center gap-1 font-bold hover:underline"
              href={`https://www.google.com/maps/search/?${new URLSearchParams({
                api: "1",
                query: [googleQuery, googleCity, "Canada"].join(", "),
              })}`} target="_blank" rel="noopener noreferrer">
              {locale === "uk" ? "Більше місць на карті" : "More places on Maps"} <ArrowUpRight aria-hidden className="size-4" />
            </a>
          )}
          {kind === "outing" && eventsCity && (
            <Link className="inline-flex min-h-10 items-center gap-1 font-bold hover:underline" href={`/events?city=${eventsCity.slug}`}>
              {locale === "uk" ? "Усі події в місті" : "All local events"} <ArrowUpRight aria-hidden className="size-4" />
            </Link>
          )}
          <Link href={`/search?${new URLSearchParams({ q: query || input, ...(categorySlug ? { category: categorySlug } : {}) })}`}
            className="inline-flex min-h-10 items-center font-bold underline underline-offset-4">
            {locale === "uk" ? "Змінити місто" : "Change city"}
          </Link>
        </div>
      )}
      {request.unknownPlace ? (
        <p role="status" className="container pt-4 text-sm font-bold">
          {locale === "uk"
            ? `Не вдалося визначити місце «${request.unknownPlace}». Показуємо результати по Канаді. Уточніть місто у фільтрах.`
            : `Couldn’t locate “${request.unknownPlace}”. Showing results across Canada. Choose a location in Filters.`}
        </p>
      ) : null}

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
              title={input ? `${labels.detectingLocation} ${input}` : labels.detectingLocation as string}
              text={labels.detectingLocationText as string}
            />
          ) : !shouldShowDiscovery && localizedResults.length > 0 ? (
            <div>
              {onlyNationwide ? (
                <p role="status" className="mb-4 text-sm font-semibold text-muted-foreground">
                  {locale === "uk"
                    ? "Місцевих збігів немає. Ці бізнеси працюють по всій Канаді. Уточніть у них можливість виїзду."
                    : "No local matches. These businesses serve Canada nationwide. Check with them about in-person visits."}
                </p>
              ) : null}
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
            <div className="min-w-0 rounded-[1.5rem] border border-foreground/10 bg-card p-4 sm:p-6">
              {placesToAsk.length ? (
                <section aria-labelledby="places-to-ask">
                  <h2 id="places-to-ask" className="text-xl font-extrabold tracking-tight">
                    {dates
                      ? locale === "uk" ? "Де уточнити плани на ці дати" : "Places to ask about these dates"
                      : locale === "uk" ? "У кого можна запитати" : "Places worth asking"}
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    {dates
                      ? locale === "uk"
                        ? "На ці дати в Kolo немає підтверджених подій. Запитайте заклади про програму й вільні місця."
                        : "Kolo has no confirmed events for these dates. Ask these venues about their plans and availability."
                      : locale === "uk" ? "Точного збігу немає. Уточніть деталі напряму." : "No exact match. Contact these businesses to check."}
                  </p>
                  <div className="mt-4 divide-y border-y">
                    {placesToAsk.map((business) => (
                      <Link
                        key={business.id}
                        href={`/business/${business.slug}#contact`}
                        className="group flex items-center gap-3 py-3.5 hover:text-primary"
                      >
                        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                          <span className="flex flex-wrap items-baseline gap-x-3">
                            <strong className="text-base font-extrabold group-hover:underline">{business.name}</strong>
                            <span className="text-xs text-muted-foreground">{business.neighborhood || business.city} · {business.category}</span>
                          </span>
                          <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">{business.searchMatch?.evidence}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-sm font-bold">
                          <span className="max-sm:sr-only">{locale === "uk" ? "Контакти" : "Contact"}</span>
                          <ArrowUpRight aria-hidden className="size-4" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              ) : (
                <>
                  <h2 className="text-xl font-extrabold tracking-tight">{dates
                    ? locale === "uk" ? "Поки немає підтверджених подій на ці дати" : "No confirmed events for these dates yet"
                    : discovery
                    ? locale === "uk" ? "Поки не знайшли місць поблизу" : "No places nearby on Kolo yet"
                    : labels.noResults as string}</h2>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    {discovery && googleEnabled
                      ? locale === "uk"
                        ? "Спробуйте Google для цього міста або запитайте у спільноти."
                        : "Search Google in this city or ask the community."
                      : request.needsClarification
                      ? locale === "uk"
                        ? "Опишіть, що шукаєте. Наприклад, «хто полагодить ноутбук в Оттаві?»"
                        : "Describe what you’re looking for. For example, “Who can fix a laptop in Ottawa?”"
                      : shouldShowDiscovery
                        ? locale === "uk" ? "Спробуйте пошук за назвою або категорією бізнесу." : "Search by business name or category."
                        : labels.noResultsText as string}
                  </p>
                </>
              )}
              {hasSearchIntent && googleQuery && googleEnabled ? (
                <GoogleFallback
                  key={JSON.stringify([query, citySlug, near, categorySlug, locale])}
                  locale={locale}
                  prompt={input || googleQuery}
                  query={googleQuery}
                  city={googleCity}
                  moreOptions={moreOptions}
                  searchAction={searchOutsideKolo}
                />
              ) : (
                <div className="mt-5 flex flex-wrap items-start gap-2">
                  {hasSearchIntent ? (
                    <Button asChild className="rounded-full">
                      <Link href={`/feed?${new URLSearchParams({
                        ask: "1",
                        q: googleQuery,
                        city: googleCity,
                      })}`}>
                        <MessageCircle aria-hidden />{locale === "uk" ? "Запитати у спільноти" : "Ask the community"}
                      </Link>
                    </Button>
                  ) : null}
                  <SearchOptions locale={locale}>{moreOptions}</SearchOptions>
                </div>
              )}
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
      <h2 className="mt-4 text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere]">{title}</h2>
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
