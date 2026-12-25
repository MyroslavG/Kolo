"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { copy, type Locale } from "@/lib/i18n";
import { spotlightQuestion } from "@/lib/spotlight-questions";
import { cn } from "@/lib/utils";

type Slide = { category: string; name: string; slug: string; city: string; src: string };

export function BusinessSpotlight({
  slides,
  locale,
  children,
}: {
  slides: Slide[];
  locale: Locale;
  children: React.ReactNode;
}) {
  const uk = locale === "uk";
  const heroSearch = useRef<HTMLDivElement>(null);
  const [showHeaderSearch, setShowHeaderSearch] = useState(false);

  useEffect(() => {
    const search = heroSearch.current;
    if (!search) return;
    // The sticky header covers the first 4rem of the viewport.
    const observer = new IntersectionObserver(([entry]) => {
      setShowHeaderSearch(entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0));
    }, { rootMargin: "-64px 0px 0px 0px" });
    observer.observe(search);
    return () => observer.disconnect();
  }, []);

  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string[]>([]);
  const [selectedSrc, setSelectedSrc] = useState(slides[0]?.src);
  const direction = useRef(1);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  const available = useMemo(
    () => slides.filter(({ src }) => !failed.includes(src)),
    [slides, failed],
  );
  const count = available.length;
  const position = Math.max(0, available.findIndex(({ src }) => src === selectedSrc));
  const current = available[position];
  const move = useCallback((step: number) => {
    if (count < 2) return;
    direction.current = step;
    setSelectedSrc(available[(position + step + count) % count].src);
  }, [available, count, position]);

  const playing = !reducedMotion && !hovered && !focused && !hidden;
  const ready = current && loaded.includes(current.src);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(media.matches);
    const syncVisibility = () => setHidden(document.hidden);
    syncMotion();
    syncVisibility();
    media.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      media.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (count < 2 || !ready || !playing) return;
    const timer = window.setTimeout(() => move(1), 7000);
    return () => window.clearTimeout(timer);
  }, [count, move, ready, playing]);

  const labels = copy[locale].home;
  const question = current
    ? spotlightQuestion(current.category, locale, labels.question)
    : labels.question;
  const hero = (
    <div className="spotlight-hero pointer-events-none container relative z-10 -top-[min(4svh,2.25rem)] py-32 text-center sm:px-10 md:px-16">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-balance text-[clamp(2.125rem,11.25vw,4.25rem)] font-extrabold leading-[1.03] tracking-[-0.045em] [text-shadow:0_2px_20px_#16081c4d] sm:text-[clamp(2.125rem,8vw,4.25rem)] md:text-[clamp(3.25rem,min(7.5vw,12svh),6.5rem)]">
          {/* Reserve two lines so the answer and search stay fixed as questions wrap. */}
          <span className="-mt-[1.03em] flex min-h-[2.06em] items-end justify-center text-[0.98em] font-bold tracking-[-0.04em]">
            <span key={current?.src} className="spotlight-question">{question}</span>
          </span>{" "}
          <span className="mt-2 block text-[0.86em] tracking-[-0.055em]">
            {labels.answer}<span className="text-[#ffd54d]">.</span>
          </span>
        </h1>
        <div
          ref={heroSearch}
          data-home-search-visible={showHeaderSearch ? undefined : ""}
          className="spotlight-search pointer-events-auto mx-auto mt-12 max-w-xl"
        >
          {children}
        </div>
      </div>
    </div>
  );

  if (!current) return hero;

  const button =
    "pointer-events-auto relative z-10 grid size-12 touch-manipulation shrink-0 md:absolute md:top-1/2 md:-translate-y-1/2 place-items-center text-white drop-shadow-[0_1px_4px_#100817] transition hover:text-[#ffd54d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffd54d]";

  const carousel = (
    <div
      role="region"
      aria-label={uk ? "Бізнеси на Kolo" : "Businesses on Kolo"}
      aria-roledescription={uk ? "Карусель" : "Carousel"}
      className="pointer-events-none absolute inset-0"
      onPointerOver={(event) => {
        if (event.pointerType === "mouse") {
          setHovered(event.target instanceof Element && Boolean(event.target.closest("button, span")));
        }
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlurCapture={() => setFocused(false)}
    >
      <div className="absolute inset-0">
        {available.map(({ src }, i) => {
          const active = current.src === src;
          // Keep just the adjacent photos ready for navigation, even after a full loop.
          const adjacent = i === (position + 1) % count || i === (position + count - 1) % count;
          if (!active && !(ready && adjacent)) return null;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt=""
              key={src}
              src={src}
              fetchPriority={active ? "high" : "low"}
              onLoad={() =>
                setLoaded((previous) => previous.includes(src) ? previous : [...previous, src])
              }
              onError={() => {
                setFailed((previous) => [...previous, src]);
                if (active && count > 1) move(direction.current);
              }}
              className={cn(
                "absolute inset-0 h-full w-full object-cover",
                "transition-opacity duration-700 motion-reduce:transition-none",
                active ? "opacity-100" : "opacity-0",
              )}
            />
          );
        })}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#16092020,#17092358_35%,#190c2599_62%,#190b21ed),radial-gradient(ellipse_at_center,#16081c96,transparent_74%)]" />
      <div className="absolute inset-0 flex flex-col justify-end [--caption-bottom:calc(4.5rem+env(safe-area-inset-bottom))] pb-[var(--caption-bottom)] md:pb-10 lg:pb-12">
        <div className="container flex items-center justify-center gap-1 max-md:h-[4.625rem] max-md:px-3 md:block">
          {count > 1 ? (
            <button
              aria-label={uk ? "Попередній бізнес" : "Previous business"}
              className={cn(button, "md:left-1 lg:left-5")}
              type="button"
              onClick={() => move(-1)}
            >
              <ChevronLeft className="pointer-events-none h-8 w-8 md:h-9 md:w-9" aria-hidden />
            </button>
          ) : null}
          <Link
            href={`/business/${current.slug}`}
            loadingName={current.name}
            aria-live={playing ? "off" : "polite"}
            className="pointer-events-auto after:absolute after:inset-0 max-md:after:bottom-[calc(4.625rem+var(--caption-bottom))] flex min-w-0 flex-1 flex-col justify-center text-center max-md:h-full md:block md:w-fit md:max-w-[calc(100%-12rem)] md:text-left rounded-sm text-white outline-offset-4 hover:text-[#ffd54d]"
            prefetch={false}
          >
            <span className="relative block [overflow-wrap:anywhere] text-xl font-extrabold leading-tight tracking-[-0.035em] lg:text-[clamp(1.75rem,2.2vw,2.25rem)]">
              <span className="line-clamp-2">{current.name}</span>
            </span>
            <span className="relative mt-1 block truncate text-sm font-medium text-[#ffd54d] md:text-base">{current.city}</span>
          </Link>
          {count > 1 ? (
            <button
              aria-label={uk ? "Наступний бізнес" : "Next business"}
              className={cn(button, "md:right-1 lg:right-5")}
              type="button"
              onClick={() => move(1)}
            >
              <ChevronRight className="pointer-events-none h-8 w-8 md:h-9 md:w-9" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {carousel}
      {hero}
    </>
  );
}
