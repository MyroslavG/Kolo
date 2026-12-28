"use client";

import { ChevronDown, MapPin } from "lucide-react";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { useState } from "react";

import { RollingCount, useListMotion } from "@/components/ui/motion";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Locale } from "@/lib/i18n";
import type { City } from "@/lib/types";

// Positions in the Natural Earth map's viewBox. Group nearby cities so
// people can select the Ottawa–Gatineau area without hitting another pin.
const regions = [
  { x: 226, y: 274, slugs: ["vancouver"] },
  { x: 285, y: 257, slugs: ["edmonton", "calgary", "saskatoon"] },
  { x: 364, y: 299, slugs: ["winnipeg"] },
  { x: 489, y: 318, slugs: ["ottawa", "gatineau", "toronto", "montreal", "quebec-city"] },
  { x: 558, y: 296, slugs: ["halifax"] },
  { x: 598, y: 240, slugs: ["st-johns"] },
];

export function CityMapPicker({ cities, locale }: { cities: City[]; locale: Locale }) {
  const uk = locale === "uk";
  const [selected, setSelected] = useState<(typeof regions)[number] | null>(null);
  const { list, measure } = useListMotion<HTMLElement>();
  const visibleCities = selected ? cities.filter((city) => selected.slugs.includes(city.slug)) : cities;

  return (
    <Dialog onOpenChange={() => setSelected(null)}>
      <DialogTrigger asChild>
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-medium text-white shadow-[inset_0_1px_0_#ffffff24] backdrop-blur-lg transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          type="button"
        >
          <MapPin className="h-4 w-4 text-[#ffd54d]" aria-hidden />
          {uk ? "Обрати місто на мапі" : "Choose a city on the map"}
          <ChevronDown className="h-4 w-4" aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto p-4 sm:p-7">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold tracking-tight">
            {uk ? "Оберіть місто" : "Choose your city"}
          </DialogTitle>
        </DialogHeader>
        <div className="flex w-full justify-center overflow-hidden rounded-xl bg-[#f3f1f4] dark:bg-[#322839]">
          <div className="relative aspect-[460/380] w-full max-w-[min(43.58dvh,24.2rem)]">
            <div
              aria-hidden
              className="absolute inset-0 bg-[url('/canada.svg')] bg-[length:173.913%_auto] bg-center bg-no-repeat dark:opacity-75"
            />
            {regions.map((region) => {
              const nearby = cities.filter((city) => region.slugs.includes(city.slug));
              if (nearby.length === 0) return null;
              const names = nearby.map((city) => city.name).join(", ");
              const active = selected === region;
              return (
                <button
                  key={region.slugs[0]}
                  type="button"
                  aria-label={names}
                  title={names}
                  aria-pressed={active}
                  onClick={() => {
                    measure();
                    setSelected(active ? null : region);
                  }}
                  className="group absolute grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#211529]"
                  style={{ left: `${((region.x - 170) / 460) * 100}%`, top: `${((region.y - 26) / 380) * 100}%` }}
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-[#211529] text-xs font-bold text-white shadow-sm group-hover:bg-[#ffd54d] group-hover:text-[#211529] group-aria-pressed:bg-[#ffd54d] group-aria-pressed:text-[#211529]">
                    {nearby.length > 1 ? nearby.length : <MapPin className="h-3.5 w-3.5" aria-hidden />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex min-h-8 items-center justify-between text-sm">
          <span aria-live="polite" className="text-muted-foreground">
            {uk ? "Міста" : "Cities"} · <RollingCount value={visibleCities.length} />
          </span>
          {selected ? (
            <button type="button" className="font-medium underline underline-offset-4" onClick={() => { measure(); setSelected(null); }}>
              {uk ? "Усі міста" : "All cities"}
            </button>
          ) : null}
        </div>
        <nav ref={list} className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
          {visibleCities.map((city) => (
            <Link
              key={city.slug}
              href={`/search?city=${city.slug}`}
              loadingName={city.name}
              className="flex min-h-11 items-center justify-between gap-1 border-t text-sm font-medium hover:underline"
            >
              {city.name}
              <span className="text-xs text-muted-foreground">{city.province}</span>
            </Link>
          ))}
        </nav>
      </DialogContent>
    </Dialog>
  );
}
