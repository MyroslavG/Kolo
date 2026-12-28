"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LocateFixed, LoaderCircle, MapPin } from "lucide-react";

import { geocodeSearchLocation } from "@/lib/client-geocoding";
import { copy, type Locale } from "@/lib/i18n";
import { isLocationPlaceholder, nearbyCityLabel, resolveCityFromLocationInput, type Coordinates } from "@/lib/location";
import type { LocalDiscovery } from "@/lib/local-discovery";
import type { City } from "@/lib/types";

type Props = { locale: Locale; cities: City[]; query: string; category?: string; kind: LocalDiscovery };

export function DiscoveryLocation({ cities, query, category, locale, kind }: Props) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const disabled = busy || pending;
  const uk = locale === "uk";
  const labels = copy[locale].search;
  const missing = uk ? "Не вдалося визначити місто. Введіть його вручну." : "We couldn’t identify the city. Please enter it below.";

  function openResults(name: string, coordinates?: Coordinates, slug?: string) {
    const params = new URLSearchParams({ q: query, locationReady: "1" });
    if (category) params.set("category", category);
    if (slug) params.set("city", slug);
    else if (coordinates) {
      params.set("near", name);
      params.set("lat", coordinates.latitude.toFixed(5));
      params.set("lng", coordinates.longitude.toFixed(5));
    }
    start(() => router.replace("/search?" + params));
  }

  function locate() {
    setError("");
    if (!navigator.geolocation) return setError(labels.locationUnavailable);
    setBusy(true);
    navigator.geolocation.getCurrentPosition(position => {
      const { latitude, longitude } = position.coords;
      const city = nearbyCityLabel(cities, { latitude, longitude });
      if (city) openResults(city, { latitude, longitude });
      else setError(missing);
      setBusy(false);
    }, () => {
      setBusy(false);
      setError(uk ? "Немає доступу до геолокації. Введіть місто нижче." : "Location unavailable. Enter a city below.");
    }, { timeout: 8000, maximumAge: 300000 });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (disabled || !value.trim()) return;
    setError("");
    const name = value.trim();
    if (isLocationPlaceholder(name)) return locate();
    const match = resolveCityFromLocationInput(cities, name);
    if (match?.kind === "city") return openResults(match.city.name, undefined, match.city.slug);
    setBusy(true);
    try {
      const place = await geocodeSearchLocation(cities, name);
      if (place) openResults(name, place.coordinates);
      else setError(missing);
    } catch {
      setError(missing);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container py-6 sm:py-12" data-location-choice="">
      <section className="mx-auto max-w-xl rounded-[1.75rem] border bg-card p-5 sm:p-8">
        <p className="mb-2 text-sm font-semibold text-muted-foreground [overflow-wrap:anywhere]">{query}</p>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {uk ? "У якому місті шукаємо?" : "Which city should we search?"}
        </h1>
        <p className="mt-2 text-sm leading-5 text-muted-foreground">
          {kind === "dining"
            ? uk ? "Покажемо місцеві ресторани та кафе." : "We’ll show local restaurants and cafés."
            : uk ? "Покажемо місцеві заклади й найближчі події." : "We’ll look for local venues and upcoming events."}
        </p>
        <button type="button" onClick={locate} disabled={disabled}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#ffd54d] px-4 py-2 font-bold text-[#211529] disabled:opacity-60">
          {disabled ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <LocateFixed className="size-5" aria-hidden />}
          {pending ? uk ? "Шукаємо…" : "Searching…" : busy ? labels.locating : labels.useCurrentLocation}
        </button>
        <form onSubmit={submit} className="mt-4">
          <label htmlFor="place-city" className="text-sm font-bold">{uk ? "Або введіть місто" : "Or enter a city"}</label>
          <div className="mt-2 flex min-w-0 items-center gap-2 rounded-full border bg-background p-1.5 pl-4 focus-within:ring-2 focus-within:ring-primary">
            <MapPin aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input id="place-city" list="place-choices" required maxLength={80} disabled={disabled}
              placeholder={uk ? "Наприклад, Оттава" : "For example, Ottawa"}
              value={value} onChange={event => { setValue(event.target.value); setError(""); }}
              className="min-w-0 flex-1 bg-transparent text-base outline-none" />
            <datalist id="place-choices">
              {cities.map(city => <option key={city.slug} value={city.name} />)}
            </datalist>
            <button type="submit" aria-label={uk ? "Показати результати" : "Show results"} disabled={disabled || !value.trim()}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background disabled:opacity-40">
              <ArrowRight aria-hidden className="size-5" />
            </button>
          </div>
        </form>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p>}
      </section>
    </div>
  );
}
