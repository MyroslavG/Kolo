"use client";

import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";

import { SearchPanel } from "@/components/search-panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { copy, type Locale } from "@/lib/i18n";
import type { Coordinates } from "@/lib/location";
import type { Category, City } from "@/lib/types";
import { cn } from "@/lib/utils";

type SearchLauncherProps = {
  cities: City[];
  categories: Category[];
  defaultCity?: string;
  defaultCategory?: string;
  defaultLocalOnly?: boolean;
  defaultQuery?: string;
  defaultLocation?: string;
  defaultCoordinates?: Coordinates;
  defaultOpen?: boolean;
  locale: Locale;
  className?: string;
  placeholder?: string;
  tone?: "default" | "hero" | "header" | "filters";
};

export function SearchLauncher({
  cities,
  categories,
  defaultCity,
  defaultCategory,
  defaultLocalOnly,
  defaultQuery,
  defaultLocation,
  defaultCoordinates,
  defaultOpen = false,
  locale,
  className,
  placeholder,
  tone = "default",
}: SearchLauncherProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const labels = copy[locale];
  const filters = tone === "filters";
  const filterLabel = locale === "uk" ? "Фільтри" : "Filters";
  const title = locale === "uk" ? "Пошук бізнесів" : "Search businesses";
  const displayText = getDisplayText({
    categories,
    cities,
    defaultCategory,
    defaultCity,
    defaultLocation,
    defaultQuery,
    fallback: placeholder ?? labels.search.placeholder,
  });

  useEffect(() => {
    if (defaultOpen) {
      setIsOpen(true);
    }
  }, [defaultOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <button
          className={cn(
            "group flex w-full min-w-0 items-center gap-3 rounded-full border border-border/70 bg-card/95 text-left text-sm font-bold text-muted-foreground shadow-sm transition hover:border-hover-blue-border hover:bg-hover-blue hover:text-hover-blue-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            tone === "hero" || filters
              ? "h-14 gap-3 border-white/60 bg-white/95 pl-5 pr-2 text-base font-medium text-[#3b2d42] shadow-[0_8px_30px_#15091c30] backdrop-blur-xl hover:border-[#ffd54d] hover:bg-white hover:text-[#211529] sm:h-16 sm:pr-2.5"
              : "h-11 px-4",
            tone === "header" ? "h-10 bg-background/80 text-xs" : "",
            filters && "h-12 gap-2 pl-4 text-sm sm:h-14",
            className,
          )}
          aria-label={filters ? filterLabel : tone === "hero" ? placeholder ?? title : undefined}
          type="button"
        >
          <Search className="h-4 w-4 shrink-0 transition" />
          <span className={cn("min-w-0 truncate", placeholder && "max-sm:text-sm")}>{displayText}</span>
          {filters ? (
            <span className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#ffd54d] px-3 text-sm font-bold text-[#211529] sm:h-10">
              <SlidersHorizontal aria-hidden className="size-4" />
              {filterLabel}
            </span>
          ) : tone === "hero" ? (
            <span className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#ffe384] to-[#ffd54d] text-[#211529] shadow-[inset_0_1px_2px_#ffffff88,0_2px_5px_#18091e55] transition group-hover:brightness-110 sm:h-11 sm:w-11">
              <ArrowRight aria-hidden className="h-5 w-5" />
            </span>
          ) : null}
        </button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[38rem] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-visible rounded-[1.75rem] border-0 bg-card p-0 shadow-2xl [&>button:last-child]:right-3 [&>button:last-child]:top-3 [&>button:last-child]:grid [&>button:last-child]:h-10 [&>button:last-child]:w-10 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/10 [&>button:last-child]:text-white [&>button:last-child]:opacity-100 [&>button:last-child:hover]:bg-white/20 sm:[&>button:last-child]:right-5"
        onEscapeKeyDown={(event) => {
          // Let the active suggestion list handle Escape before closing the dialog.
          if (
            event.target instanceof Element &&
            event.target.closest("[data-search-options]")
          ) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader className="flex-row items-center gap-3 space-y-0 rounded-t-[1.75rem] bg-[#211529] py-4 pl-4 pr-14 text-white sm:pl-5 sm:pr-20">
          <span
            aria-hidden
            className="h-8 w-8 shrink-0 bg-[#ffd54d] [mask:url('/kolo.svg')_center/contain_no-repeat]"
          />
          <DialogTitle className="text-[1.375rem] font-extrabold leading-tight tracking-[-0.04em] sm:text-2xl">
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {locale === "uk"
              ? "Шукайте за назвою, послугою, місцем або категорією."
              : "Search by name, service, location or category."}
          </DialogDescription>
        </DialogHeader>
        <SearchPanel
          keepCityRoute={filters}
          categories={categories}
          cities={cities}
          defaultCategory={defaultCategory}
          defaultCity={defaultCity}
          defaultCoordinates={defaultCoordinates}
          defaultLocalOnly={defaultLocalOnly}
          defaultLocation={defaultLocation}
          defaultQuery={defaultQuery}
          locale={locale}
          onSubmitted={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function getDisplayText({
  categories,
  cities,
  defaultCategory,
  defaultCity,
  defaultLocation,
  defaultQuery,
  fallback,
}: {
  categories: Category[];
  cities: City[];
  defaultCategory?: string;
  defaultCity?: string;
  defaultLocation?: string;
  defaultQuery?: string;
  fallback: string;
}) {
  const parts = [
    defaultQuery?.trim(),
    defaultLocation?.trim() ||
      (defaultCity
        ? cities.find((city) => city.slug === defaultCity)?.name
        : undefined),
    defaultCategory && defaultCategory !== "all"
      ? categories.find((category) => category.slug === defaultCategory)?.name
      : undefined,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" · ") : fallback;
}
