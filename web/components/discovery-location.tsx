"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, LocateFixed, LoaderCircle, MapPin } from "lucide-react";

import { LocationPermissionHelp } from "./location-permission-help";
import { geocodeSearchLocation } from "@/lib/client-geocoding";
import { copy, type Locale } from "@/lib/i18n";
import { isLocationPlaceholder, nearbyCityLabel, splitDirectoryQuery, type Coordinates } from "@/lib/location";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { City } from "@/lib/types";

export type SearchPlace = { name: string; slug?: string; coordinates?: Coordinates };

const storageKey = "kolo.search.cities";

function readCities() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(saved) ? saved.filter((s): s is string => typeof s === "string").slice(0, 4) : [];
  } catch {
    return [];
  }
}

// Keep the last directory city separate from the history. Clearing the
// default or using GPS should never silently restore an older choice.
export function preferredCity(cities: City[]) {
  try {
    const slug = localStorage.getItem(storageKey + ".selected");
    return cities.find(city => city.slug === slug);
  } catch {
    return undefined;
  }
}

export function rememberCity(slug?: string) {
  try {
    if (!slug) {
      localStorage.removeItem(storageKey + ".selected");
      return;
    }
    localStorage.setItem(storageKey + ".selected", slug);
    const recent = readCities().filter(item => item !== slug);
    localStorage.setItem(storageKey, JSON.stringify([slug, ...recent].slice(0, 4)));
  } catch {
    // Private browsing can disable storage.
  }
}

export function recentCities(cities: City[]) {
  return readCities().flatMap(slug => cities.filter(city => city.slug === slug));
}

export function setPlaceParams(params: URLSearchParams, place: SearchPlace) {
  if (place.slug) params.set("city", place.slug);
  else if (place.coordinates) {
    params.set("near", place.name);
    params.set("lat", place.coordinates.latitude.toFixed(6));
    params.set("lng", place.coordinates.longitude.toFixed(6));
  }
}

type PickerProps = {
  cities: City[];
  locale: Locale;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (place?: SearchPlace) => void;
  required: boolean;
};

export function CityPicker({ cities, locale, open, onOpenChange, onPick, required }: PickerProps) {
  const [recent, setRecent] = useState<City[]>([]);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const attempt = useRef(0);
  const [error, setError] = useState<"permission" | "unavailable" | "position" | "city" | null>(null);
  const uk = locale === "uk";
  const labels = copy[locale].search;
  const missing = uk ? "Не вдалося знайти місто. Перевірте назву." : "City not found. Check the spelling.";
  useEffect(() => {
    if (open) {
      setRecent(recentCities(cities));
      setValue("");
      setError(null);
    }
  }, [open, cities]);

  function dismiss() {
    attempt.current++;
    setBusy(false);
    onOpenChange(false);
  }

  function choose(place?: SearchPlace) {
    onOpenChange(false);
    onPick(place);
  }

  function locate() {
    setError(null);
    if (!navigator.geolocation) return setError("unavailable");
    const token = ++attempt.current;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(position => {
      if (token !== attempt.current) return;
      const { latitude, longitude } = position.coords;
      const name = nearbyCityLabel(cities, { latitude, longitude });
      setBusy(false);
      const city = cities.find(option => option.name === name);
      if (city) choose({ name, slug: city.slug });
      else choose({ name: name || labels.currentLocation, coordinates: { latitude, longitude } });
    }, error => {
      if (token !== attempt.current) return;
      setBusy(false);
      setError(error.code === 1 ? "permission" : "position");
    }, { timeout: 15000, maximumAge: 300000 });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const name = value.trim();
    if (busy || !name) return;
    if (isLocationPlaceholder(name)) return locate();
    const { location, query } = splitDirectoryQuery(cities, name);
    if (location && !query && "city" in location) {
      const city = cities.find(item => item.slug === location.city);
      if (city) return choose({ name: city.name, slug: city.slug });
    }
    const token = ++attempt.current;
    setBusy(true);
    try {
      const place = await geocodeSearchLocation(cities, name);
      if (token !== attempt.current) return;
      if (place) choose({ name, coordinates: place.coordinates });
      else setError("city");
    } catch {
      if (token === attempt.current) setError("city");
    } finally {
      if (token === attempt.current) setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => { if (next) onOpenChange(true); else dismiss(); }}>
      <DialogContent data-location-choice="" className="max-h-[90dvh] max-w-md overflow-y-auto overscroll-contain rounded-[1.75rem] p-5 sm:p-6">
        <DialogTitle className="pr-8 text-2xl font-extrabold tracking-tight">
          {uk ? "У якому місті шукаємо?" : "Which city should we search?"}
        </DialogTitle>
        <DialogDescription className="sr-only">{uk ? "Виберіть локацію або введіть місто." : "Use your location or enter a city."}</DialogDescription>
        <button type="button" onClick={locate} disabled={busy}
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#ffd54d] px-4 font-bold text-[#211529] disabled:opacity-60">
          {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <LocateFixed className="size-5" aria-hidden />}
          {busy ? labels.locating : error === "permission" ? (uk ? "Повторити визначення локації" : "Try my location again") : labels.useCurrentLocation}
        </button>
        <form onSubmit={submit} className="flex min-w-0 items-center gap-2 rounded-full border bg-muted/50 p-1.5 pl-4 focus-within:ring-2 focus-within:ring-primary">
          <MapPin aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input id="place-city" list="place-choices" required maxLength={80} disabled={busy}
            aria-label={uk ? "Місто" : "City"} placeholder={uk ? "Введіть місто" : "Enter a city"}
            value={value} onChange={event => { setValue(event.target.value); setError(null); }}
            className="min-w-0 flex-1 bg-transparent text-base outline-none" />
          <datalist id="place-choices">
            {cities.map(city => <option key={city.slug} value={city.name} />)}
          </datalist>
          <button type="submit" aria-label={uk ? "Вибрати місто" : "Select city"} disabled={busy || !value.trim()}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background disabled:opacity-40">
            <ArrowRight aria-hidden className="size-5" />
          </button>
        </form>
        {error === "permission" ? <LocationPermissionHelp locale={locale} /> : error && (
          <p role="alert" className="text-sm text-destructive">
            {error === "city" ? missing : error === "unavailable" ? labels.locationUnavailable
              : uk ? "Не вдалося отримати локацію. Спробуйте ще раз або введіть місто." : "Couldn’t get your location. Try again or enter your city."}
          </p>
        )}
        {!!recent.length && <div className="flex flex-wrap items-center gap-2">
          <span className="w-full text-sm text-muted-foreground">{uk ? "Нещодавні міста" : "Recent cities"}</span>
          {recent.map(city => <button key={city.slug} type="button" disabled={busy}
            onClick={() => choose({ name: city.name, slug: city.slug })}
            className="min-h-11 rounded-full bg-muted px-4 text-sm font-bold hover:bg-accent">{city.name}</button>)}
        </div>}
        {!required && <button type="button" disabled={busy} onClick={() => choose()}
          className="min-h-11 font-semibold hover:underline">{uk ? "Уся Канада" : "All Canada"}</button>}
      </DialogContent>
    </Dialog>
  );
}

type Props = { locale: Locale; cities: City[]; query: string; category?: string; city?: string; near?: string; required: boolean; localOnly?: boolean };

export function DiscoveryLocation({ cities, query, category, locale, city, near, required, localOnly }: Props) {
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(required && !city && !near);
  const current = cities.find(item => item.slug === city);
  const name = current?.name || near;
  useEffect(() => {
    if (city) rememberCity(city);
  }, [city]);

  function change(place?: SearchPlace) {
    const params = new URLSearchParams({ locationReady: "1" });
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    if (localOnly) params.set("localOnly", "1");
    rememberCity(place?.slug);
    if (place) setPlaceParams(params, place);
    setPending(true);
    window.location.replace("/search?" + params.toString());
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="mt-3 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20">
        {pending ? <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin text-[#ffd54d]" />
          : <MapPin aria-hidden className="size-4 shrink-0 text-[#ffd54d]" />}
        <span className="truncate">{name || (locale === "uk" ? "Вибрати місто" : "Choose city")}</span>
        {name && <span className="text-white/70">{locale === "uk" ? "Змінити" : "Change"}</span>}
      </button>
      <CityPicker cities={cities} locale={locale} required={required} open={open} onOpenChange={setOpen} onPick={change} />
    </>
  );
}
