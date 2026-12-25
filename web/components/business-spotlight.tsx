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
  const swipeStart = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  const [fade, setFade] = useState(true);
  const [dragX, setDragX] = useState<number | null>(null);
  const [settleStep, setSettleStep] = useState<number | null>(null);
  const [touching, setTouching] = useState(false);
  const [hidden, setHidden] = useState(false);
  const available = useMemo(
    () => slides.filter(({ src }) => !failed.includes(src)),
    [slides, failed],
  );
  const count = available.length;
  const position = Math.max(0, available.findIndex(({ src }) => src === selectedSrc));
  const current = available[position];
  const move = useCallback((step: number, crossfade = true) => {
    if (count < 2) return;
    direction.current = step;
    setFade(crossfade);
    setSelectedSrc(available[(position + step + count) % count].src);
  }, [available, count, position]);

  const playing = !reducedMotion && !hovered && !focused && !hidden && !touching && settleStep === null;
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

  const finishSwipe = useCallback(() => {
    if (settleStep === null) return;
    if (settleStep) move(settleStep, false);
    setDragX(null);
    setSettleStep(null);
  }, [move, settleStep]);

  // A cancelled transition or an already aligned photo may not fire transitionend.
  useEffect(() => {
    if (settleStep === null) return;
    const timer = window.setTimeout(finishSwipe, reducedMotion ? 0 : 320);
    return () => window.clearTimeout(timer);
  }, [finishSwipe, reducedMotion, settleStep]);

  const labels = copy[locale].home;
  const question = current
    ? spotlightQuestion(current.category, locale, labels.question)
    : labels.question;
  const hero = (
    <div className="pointer-events-none container relative z-10 -top-[min(4svh,2.25rem)] py-32 text-center sm:px-10 md:px-16">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-balance text-[clamp(2rem,9.6vw,4.25rem)] font-extrabold leading-[1.03] tracking-[-0.045em] [text-shadow:0_2px_20px_#16081c4d] md:text-[clamp(3.25rem,min(7.5vw,12svh),6.5rem)]">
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
          className="pointer-events-auto mx-auto mt-7 max-w-xl"
        >
          {children}
        </div>
      </div>
    </div>
  );

  if (!current) return hero;

  const button =
    "pointer-events-auto relative z-10 grid size-12 touch-manipulation shrink-0 sm:absolute sm:top-1/2 sm:-translate-y-1/2 place-items-center text-white drop-shadow-[0_1px_4px_#100817] transition hover:text-[#ffd54d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffd54d]";

  const carousel = (
    <div
      role="region"
      aria-label={uk ? "Бізнеси на Kolo" : "Businesses on Kolo"}
      aria-roledescription={uk ? "Карусель" : "Carousel"}
      className="pointer-events-none absolute inset-0 [touch-action:pan-y_pinch-zoom]"
      onPointerDown={(event) => {
        swiped.current = false;
        if (event.pointerType !== "touch" || count < 2 || settleStep !== null) return;
        if (!event.isPrimary) {
          swipeStart.current = null;
          setDragX(null);
          setTouching(false);
          return;
        }
        swipeStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
        setTouching(true);
      }}
      onPointerMove={(event) => {
        const start = swipeStart.current;
        if (!start || start.id !== event.pointerId) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (!swiped.current && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy))) return;
        swiped.current = true;
        setFade(false);
        const width = event.currentTarget.clientWidth;
        setDragX(Math.max(-width, Math.min(width, dx)));
      }}
      onPointerCancel={() => {
        swipeStart.current = null;
        setTouching(false);
        setDragX(null);
      }}
      onPointerUp={(event) => {
        const start = swipeStart.current;
        if (!start || start.id !== event.pointerId) return;
        swipeStart.current = null;
        setTouching(false);
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        const advance = Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy);
        if (!swiped.current && !advance) return;
        swiped.current = true;
        const step = dx < 0 ? 1 : -1;
        if (dragX === null) {
          if (advance) move(step);
          return;
        }
        setSettleStep(advance ? step : 0);
      }}
      onClickCapture={(event) => {
        // Some phones send a click to the profile link after a swipe.
        if (swiped.current && event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
          swiped.current = false;
        }
      }}
      onPointerOver={(event) => {
        if (event.pointerType === "mouse") {
          setHovered(event.target instanceof Element && Boolean(event.target.closest("button, span")));
        }
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlurCapture={() => setFocused(false)}
    >
      <div
        className="absolute inset-0"
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === "transform") finishSwipe();
        }}
        style={{
          transform: settleStep !== null
            ? `translateX(${-settleStep * 100}%)`
            : dragX !== null ? `translateX(${dragX}px)` : undefined,
          transition: settleStep !== null && !reducedMotion
            ? "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)"
            : "none",
        }}
      >
        {available.map(({ src }, i) => {
          const active = current.src === src;
          // Keep just the adjacent photos ready for navigation, even after a full loop.
          const adjacent = i === (position + 1) % count || i === (position + count - 1) % count;
          const dragging = dragX !== null;
          if (!active && !((ready || dragging) && adjacent)) return null;
          // With two businesses the same neighbor can enter from either side.
          const onRight = count === 2 ? (dragX ?? 0) < 0 : i === (position + 1) % count;
          const offset = active ? 0 : onRight ? 1 : -1;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt=""
              style={dragging ? { left: `${offset * 100}%` } : undefined}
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
                fade && "transition-opacity duration-700 motion-reduce:transition-none",
                active || dragging ? "opacity-100" : "opacity-0",
              )}
            />
          );
        })}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#16092020,#17092358_35%,#190c2599_62%,#190b21ed),radial-gradient(ellipse_at_center,#16081c96,transparent_74%)]" />
      <div className="absolute inset-0 flex flex-col justify-end [--caption-bottom:calc(4.5rem+env(safe-area-inset-bottom))] pb-[var(--caption-bottom)] sm:pb-10 lg:pb-12">
        <div className="container flex items-center justify-center gap-1 max-sm:h-[4.625rem] max-sm:px-3 sm:block">
          {count > 1 ? (
            <button
              aria-label={uk ? "Попередній бізнес" : "Previous business"}
              className={cn(button, "sm:left-1 lg:left-5")}
              type="button"
              onClick={() => move(-1)}
            >
              <ChevronLeft className="pointer-events-none h-8 w-8 sm:h-9 sm:w-9" aria-hidden />
            </button>
          ) : null}
          <Link
            href={`/business/${current.slug}`}
            loadingName={current.name}
            aria-live={playing ? "off" : "polite"}
            className="pointer-events-auto after:absolute after:inset-0 max-sm:after:bottom-[calc(4.625rem+var(--caption-bottom))] flex min-w-0 flex-1 flex-col justify-center text-center max-sm:h-full sm:block sm:w-fit sm:max-w-[calc(100%-12rem)] sm:text-left rounded-sm text-white outline-offset-4 hover:text-[#ffd54d]"
            prefetch={false}
          >
            <span className="relative block [overflow-wrap:anywhere] text-xl font-extrabold leading-tight tracking-[-0.035em] lg:text-[clamp(1.75rem,2.2vw,2.25rem)]">
              <span className="line-clamp-2">{current.name}</span>
            </span>
            <span className="relative mt-1 block truncate text-sm font-medium text-[#ffd54d] sm:text-base">{current.city}</span>
          </Link>
          {count > 1 ? (
            <button
              aria-label={uk ? "Наступний бізнес" : "Next business"}
              className={cn(button, "sm:right-1 lg:right-5")}
              type="button"
              onClick={() => move(1)}
            >
              <ChevronRight className="pointer-events-none h-8 w-8 sm:h-9 sm:w-9" aria-hidden />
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
