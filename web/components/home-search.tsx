"use client";

import { ArrowRight, ChevronDown, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { useNavigate } from "@/components/navigation-feedback";
import { copy, type Locale } from "@/lib/i18n";
import { CityPicker, preferredCity, rememberCity, setPlaceParams, type SearchPlace } from "@/components/discovery-location";
import { splitDirectoryQuery } from "@/lib/location";
import { localDiscovery } from "@/lib/local-discovery";
import type { City } from "@/lib/types";

export function HomeSearch({ locale, cities, initialQuery = "", category, askCity = false }: {
  locale: Locale; cities: City[]; initialQuery?: string; category?: string; askCity?: boolean;
}) {
  const uk = locale === "uk";
  const [place, setPlace] = useState<SearchPlace>();
  const [open, setOpen] = useState(askCity);
  const [waiting, setWaiting] = useState(askCity);
  const [allCanada, setAllCanada] = useState(false);
  useEffect(() => {
    if (askCity) return;
    const last = preferredCity(cities);
    if (last) setPlace({ name: last.name, slug: last.slug });
  }, [cities, askCity]);

  const labels = copy[locale].home;
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [showHeaderSearch, setShowHeaderSearch] = useState(false);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    const search = form.current;
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!search || !header) return;
    const hero = search.closest(".directory-hero");
    const heroObserver = new IntersectionObserver(([entry]) => {
      hero?.toggleAttribute("data-scrolled-past", entry.boundingClientRect.bottom <= 0);
    });
    if (hero) heroObserver.observe(hero);

    // Rotation can change the safe inset and the height of the sticky header.
    let observer: IntersectionObserver | undefined;
    const resize = new ResizeObserver(() => {
      observer?.disconnect();
      observer = new IntersectionObserver(([entry]) => {
        setShowHeaderSearch(entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0));
      }, { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` });
      observer.observe(search);
    });
    resize.observe(header);
    return () => {
      heroObserver.disconnect();
      hero?.removeAttribute("data-scrolled-past");
      resize.disconnect();
      observer?.disconnect();
    };
  }, []);

  function attract(event: React.PointerEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    if (event.pointerType !== "mouse" || !window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches) return;

    // Move the face, leaving the actual hit area in place.
    const rect = button.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const weight = Math.min(0.09, 6 / Math.max(Math.hypot(x, y), 1));
    button.style.setProperty("--pull", [x * weight + "px", y * weight + "px"].join(" "));
  }

  function resetPull(event: React.SyntheticEvent<HTMLButtonElement>) {
    event.currentTarget.style.removeProperty("--pull");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = input.current?.value.trim();
    if (!value) {
      setEmpty(true);
      input.current?.focus();
      return;
    }
    const parsed = splitDirectoryQuery(cities, value);
    if (!parsed.location && !place && localDiscovery(value)) {
      setWaiting(true);
      setOpen(true);
      return;
    }
    search(value, place);
  }

  function search(value: string, selected?: SearchPlace) {
    const params = new URLSearchParams({ q: value, locationReady: "1" });
    const embedded = splitDirectoryQuery(cities, value).location;
    if (embedded && "city" in embedded) rememberCity(embedded.city);
    if (!embedded && selected) {
      setPlaceParams(params, selected);
    }
    if (category) params.set("category", category);
    navigate("/search?" + params, value);
  }

  function pick(selected?: SearchPlace) {
    rememberCity(selected?.slug);
    setPlace(selected);
    setAllCanada(!selected);
    setWaiting(false);
    if (waiting && selected && input.current?.value.trim()) search(input.current.value.trim(), selected);
  }

  return (
    <div className="directory-search mx-auto mt-10 max-w-3xl sm:mt-12">
      <form
        action="/search"
        ref={form}
        role="search"
        data-home-search-visible={showHeaderSearch ? undefined : ""}
        onSubmit={submit}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-[1.75rem] bg-white p-2 text-[#211529] shadow-[0_10px_30px_#1008173d] focus-within:ring-4 focus-within:ring-[#ffd54d]/55 md:grid-cols-[minmax(0,1fr)_17rem_auto] md:rounded-full"
      >
        <div className="col-span-2 flex min-w-0 items-center gap-3 px-3 md:col-span-1 md:px-4">
          <Search aria-hidden className="size-5 shrink-0 text-[#6b5c70]" />
          <input
            ref={input}
            name="q"
            defaultValue={initialQuery}
            maxLength={500}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label={copy[locale].search.label}
            aria-invalid={empty}
            aria-describedby={empty ? "search-error" : undefined}
            onChange={() => setEmpty(false)}
            placeholder={uk ? "Що ви шукаєте?" : "What are you looking for?"}
            className="h-[3.25rem] min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-[#736877] md:h-12"
          />
        </div>
        <button type="button" aria-haspopup="dialog" aria-expanded={open} data-search-place=""
          onClick={() => { setWaiting(false); setOpen(true); }}
          className="mr-2 flex h-12 min-w-0 items-center gap-3 border-t border-[#211529]/15 px-3 text-left text-base font-semibold max-[359px]:gap-1.5 max-[359px]:px-2 max-[359px]:text-sm md:border-l md:border-t-0 md:gap-2 md:px-3 md:text-sm">
          <MapPin aria-hidden className="size-5 shrink-0 text-[#6b5c70]" />
          <span className="truncate">{place?.name || (allCanada
            ? uk ? "Уся Канада" : "All Canada"
            : uk ? "Місто або локація" : "City or my location")}</span>
          <ChevronDown aria-hidden className="ml-auto size-4 shrink-0" />
        </button>
        <input type="hidden" name="locationReady" value="1" />
        <button
          type="submit"
          aria-label={labels.searchAction}
          className="search-submit relative shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211529]"
          onPointerMove={attract}
          onPointerLeave={resetPull}
          onPointerCancel={resetPull}
          onBlur={resetPull}
        >
          <span className="pointer-events-none flex size-[3.25rem] items-center justify-center gap-2 rounded-full bg-[#ffd54d] px-3 font-extrabold tracking-tight md:h-12 md:w-auto md:px-6">
            <span className="hidden md:inline">{labels.searchAction}</span>
            <ArrowRight aria-hidden className="size-6 sm:size-5" />
          </span>
        </button>
      </form>
      <CityPicker locale={locale} cities={cities} open={open} onOpenChange={setOpen} required={waiting} onPick={pick} />
      {empty ? <p id="search-error" role="alert" className="mt-3 text-sm text-[#ffd54d]">{labels.emptyQuery}</p> : null}
    </div>
  );
}
