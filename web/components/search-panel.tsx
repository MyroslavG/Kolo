"use client";

import { FormEvent, useId, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Loader2,
  Search,
  SlidersHorizontal,
  Tags,
  X,
} from "lucide-react";
import { useNavigate } from "@/components/navigation-feedback";

import { CategoryCombobox } from "@/components/category-combobox";
import { preferredCity, rememberCity } from "@/components/discovery-location";
import { LocationField } from "@/components/location-field";
import type { Category, City } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { geocodeSearchLocation } from "@/lib/client-geocoding";
import { copy, type Locale } from "@/lib/i18n";
import { resolveCityFromLocationInput, type Coordinates } from "@/lib/location";
import { getSearchIntentSuggestions } from "@/lib/search-aliases";

type SearchPanelProps = {
  cities: City[];
  categories: Category[];
  defaultCity?: string;
  defaultCategory?: string;
  defaultLocalOnly?: boolean;
  defaultQuery?: string;
  defaultLocation?: string;
  defaultCoordinates?: Coordinates;
  locale: Locale;
  keepCityRoute?: boolean;
  onSubmitted?: () => void;
};

export function SearchPanel({
  cities,
  categories,
  defaultCity,
  defaultCategory,
  defaultLocalOnly = false,
  defaultQuery = "",
  defaultLocation,
  defaultCoordinates,
  locale,
  keepCityRoute = false,
  onSubmitted,
}: SearchPanelProps) {
  const navigate = useNavigate();
  const labels = copy[locale];
  const filtersLabel = locale === "uk" ? "Фільтри" : "Filters";
  const initialCitySlug = defaultCity ?? "";
  const initialCityName = defaultCity
    ? (cities.find((city) => city.slug === initialCitySlug)?.name ?? "")
    : "";
  const [query, setQuery] = useState(defaultQuery);
  const [location, setLocation] = useState(defaultLocation ?? initialCityName);
  const [locationCoordinates, setLocationCoordinates] = useState<
    Coordinates | undefined
  >(defaultCoordinates);
  const [citySlug, setCitySlug] = useState(initialCitySlug);
  const [categorySlug, setCategorySlug] = useState(defaultCategory ?? "all");
  const [localOnly, setLocalOnly] = useState(defaultLocalOnly);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const filterId = useId();
  const [areFiltersOpen, setAreFiltersOpen] = useState(true);
  const hasFilters = Boolean(
    location.trim() || categorySlug !== "all" || localOnly,
  );
  const uk = locale === "uk";

  function clearFilters() {
    setLocation("");
    setLocationCoordinates(undefined);
    setCitySlug("");
    setCategorySlug("all");
    setLocalOnly(false);
  }

  const searchSuggestions = useMemo(
    () => getSearchIntentSuggestions(query, locale),
    [locale, query],
  );

  function applySearchSuggestion(
    suggestion: (typeof searchSuggestions)[number],
  ) {
    setQuery(suggestion.query);
    setCategorySlug(suggestion.categorySlug);
    setAreFiltersOpen(true);
  }

  const searchSuggestionsView = searchSuggestions.length ? (
    <div
      aria-label={locale === "uk" ? "Підказки пошуку" : "Search suggestions"}
      className="flex min-w-0 flex-wrap items-center gap-1.5 px-1"
    >
      <span className="text-xs font-semibold text-muted-foreground">
        {locale === "uk" ? "Підказки" : "Suggestions"}
      </span>
      {searchSuggestions.map((suggestion) => (
        <Button
          className="h-8 max-w-full rounded-full border-transparent bg-muted px-3 text-xs font-semibold text-foreground shadow-none hover:bg-[#ffe794] hover:text-[#211529]"
          key={`${suggestion.categorySlug}-${suggestion.query}`}
          onClick={() => applySearchSuggestion(suggestion)}
          type="button"
          variant="outline"
        >
          <span className="truncate">{suggestion.title}</span>
        </Button>
      ))}
    </div>
  ) : null;

  useEffect(() => {
    setQuery(defaultQuery);
  }, [defaultQuery]);

  useEffect(() => {
    setCategorySlug(defaultCategory ?? "all");
  }, [defaultCategory]);

  useEffect(() => {
    setLocalOnly(defaultLocalOnly);
  }, [defaultLocalOnly]);

  useEffect(() => {
    const nextCitySlug = defaultCity ?? "";
    const nextCityName = defaultCity
      ? (cities.find((city) => city.slug === nextCitySlug)?.name ?? "")
      : "";

    const remembered = !defaultCity && !defaultLocation && !defaultCoordinates && !defaultQuery && !keepCityRoute
      ? preferredCity(cities) : undefined;
    setCitySlug(remembered?.slug ?? nextCitySlug);
    setLocation(remembered?.name ?? defaultLocation ?? nextCityName);
    setLocationCoordinates(defaultCoordinates);
  }, [cities, defaultCity, defaultLocation, defaultCoordinates, defaultQuery, keepCityRoute]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    const params = new URLSearchParams();

    try {
      if (query.trim()) {
        params.set("q", query.trim());
      }

      const selectedCity = keepCityRoute && !locationCoordinates
        ? resolveCityFromLocationInput(cities, location)
        : undefined;

      if (localOnly) params.set("localOnly", "1");
      if (selectedCity?.kind === "city" && categorySlug !== "all") {
        const path = `/${selectedCity.city.slug}/${categorySlug}`;
        navigate(
          params.size ? `${path}?${params}` : path,
          categories.find((entry) => entry.slug === categorySlug)?.name,
          { destination: "search" },
        );
        onSubmitted?.();
        return;
      }

      const searchLocation = locationCoordinates
        ? {
            label: location.trim() || labels.search.currentLocation,
            coordinates: locationCoordinates,
          }
        : await geocodeSearchLocation(cities, location);

      if (searchLocation) {
        params.set("near", searchLocation.label);
        params.set("lat", searchLocation.coordinates.latitude.toFixed(6));
        params.set("lng", searchLocation.coordinates.longitude.toFixed(6));
      } else if (location.trim()) {
        params.set("near", location.trim());
      } else if (!location.trim() && citySlug) {
        params.set("city", citySlug);
      }

      if (categorySlug !== "all") {
        params.set("category", categorySlug);
      }

      if (citySlug && !locationCoordinates) rememberCity(citySlug);
      if (!location.trim() && !citySlug && !searchLocation) {
        params.set("locationReady", "1");
      }

      navigate(
        `/search${params.size ? `?${params}` : ""}`,
        query.trim() || categories.find((entry) => entry.slug === categorySlug)?.name,
      );
      onSubmitted?.();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-col text-card-foreground"
    >
      <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain p-4 pb-2 sm:p-5 sm:pb-2">
        <div className="min-w-0 space-y-2">
          <div className="flex h-12 items-center gap-3 rounded-full border border-foreground/15 bg-background pl-4 pr-2 shadow-sm transition focus-within:border-[#705282] focus-within:ring-2 focus-within:ring-[#705282]/20 sm:h-[3.25rem] sm:pl-5 dark:focus-within:border-[#ffd54d]">
            <Search
              aria-hidden
              className="h-5 w-5 shrink-0 text-[#563963] dark:text-[#ffd54d]"
            />
            <Input
              aria-label={labels.search.label}
              name="q"
              maxLength={500}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-11 min-w-0 border-0 bg-transparent p-0 text-base font-medium shadow-none placeholder:text-muted-foreground focus-visible:ring-0"
              placeholder={
                uk ? "Що ви шукаєте?" : "What do you need?"
              }
            />
            {query ? (
              <button
                aria-label={uk ? "Очистити пошук" : "Clear search"}
                type="button"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted hover:bg-foreground/10"
                onClick={() => setQuery("")}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </div>
          {searchSuggestionsView}
        </div>
        <div>
          <div className="flex min-h-9 items-center justify-between">
            <button
              type="button"
              className="flex h-10 items-center gap-2 rounded-full text-sm font-bold"
              aria-expanded={areFiltersOpen}
              aria-controls={filterId}
              onClick={() => setAreFiltersOpen((open) => !open)}
            >
              <SlidersHorizontal aria-hidden className="h-4 w-4" />
              {filtersLabel}
              <ChevronDown
                aria-hidden
                className={"h-4 w-4 motion-safe:transition-transform motion-safe:duration-200" + (areFiltersOpen ? " rotate-180" : "")}
              />
            </button>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {uk ? "Скинути фільтри" : "Reset filters"}
              </button>
            ) : null}
          </div>
          <div id={filterId} className="search-filters" data-expanded={areFiltersOpen} inert={!areFiltersOpen}>
            <div className="min-h-0">
              <div className="mt-1 grid min-w-0 items-start gap-2 sm:grid-cols-2">
                <LocationField
                  locale={locale}
                  inline
                  cities={cities}
                  value={location}
                  onValueChange={setLocation}
                  onCitySlugChange={setCitySlug}
                  labels={{
                    label: uk ? "Де шукати" : "Where",
                    placeholder: uk
                      ? "Місто, район, індекс"
                      : "City, area, postal code",
                    useCurrent: labels.search.useCurrentLocation,
                    locating: labels.search.locating,
                    unavailable: labels.search.locationUnavailable,
                    denied: labels.search.locationDenied,
                    currentLocation: labels.search.currentLocation,
                    closestCity: labels.search.closestCity,
                    citySuggestion: labels.search.citySuggestion,
                    nearbySuggestion: labels.search.nearbySuggestion,
                  }}
                  onCoordinatesChange={setLocationCoordinates}
                />
                <div data-search-field className="grid min-w-0 grid-cols-[1.125rem_minmax(0,1fr)] items-center gap-x-3 rounded-2xl border border-foreground/10 bg-muted/50 px-3 py-2 focus-within:border-[#705282] dark:focus-within:border-[#ffd54d]">
                  <Tags
                    aria-hidden
                    className="row-span-2 mt-3 h-5 w-5 self-start text-[#563963] dark:text-[#ffd54d]"
                  />
                  <span className="self-start text-xs font-semibold text-muted-foreground">
                    {labels.common.category}
                  </span>
                  <CategoryCombobox
                    inline
                    categories={categories}
                    value={categorySlug}
                    onValueChange={setCategorySlug}
                    allLabel={labels.search.allCategories}
                    ariaLabel={labels.search.selectCategory}
                    searchPlaceholder={labels.search.categorySearchPlaceholder}
                    emptyLabel={labels.search.categoryNoResults}
                    className="col-start-2 row-start-2 min-w-0"
                    triggerClassName="h-7 text-base font-semibold tracking-tight"
                  />
                </div>
                <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-1 text-sm font-semibold sm:col-span-2">
                  {labels.search.localOnly}
                  <input
                    className="h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-foreground/25 p-1 transition-colors before:block before:h-4 before:w-4 before:rounded-full before:bg-white before:shadow-sm before:transition-transform checked:bg-[#563963] checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 dark:checked:bg-[#ffd54d] dark:checked:before:bg-[#211529]"
                    type="checkbox"
                    role="switch"
                    checked={localOnly}
                    onChange={(event) => setLocalOnly(event.target.checked)}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
        <Button
          className="h-12 w-full rounded-full bg-gradient-to-b from-[#ffe384] to-[#ffd54d] py-3 text-base font-extrabold text-[#211529] shadow-[inset_0_1px_2px_#ffffffaa,0_3px_7px_#21152916] hover:translate-y-0 hover:text-[#211529] hover:brightness-105"
          variant="ghost"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? <span className="min-w-0 truncate">{locale === "uk" ? "Шукаємо…" : "Searching…"}{query.trim() && ` ${query.trim()}`}</span>
            : labels.search.submit}
          {isSubmitting ? (
            <Loader2 aria-hidden className="motion-safe:animate-spin" />
          ) : (
            <ArrowRight aria-hidden />
          )}
        </Button>
      </div>
    </form>
  );
}
