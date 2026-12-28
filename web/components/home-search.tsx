"use client";

import { ArrowRight, Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { useNavigate } from "@/components/navigation-feedback";
import { copy, type Locale } from "@/lib/i18n";

export function HomeSearch({ locale }: { locale: Locale }) {
  const labels = copy[locale].home;
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [showHeaderSearch, setShowHeaderSearch] = useState(false);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    const search = form.current;
    if (!search) return;
    // Reveal the header search once the form scrolls under the sticky header.
    const observer = new IntersectionObserver(([entry]) => {
      setShowHeaderSearch(entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0));
    }, { rootMargin: "-64px 0px 0px 0px" });
    observer.observe(search);
    return () => observer.disconnect();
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
    navigate(`/search?${new URLSearchParams({ q: value, locationReady: "1" })}`, value);
  }

  return (
    <div className="directory-search mx-auto mt-10 max-w-2xl sm:mt-12">
      <form
        action="/search"
        ref={form}
        role="search"
        data-home-search-visible={showHeaderSearch ? undefined : ""}
        onSubmit={submit}
        className="flex items-center gap-2 rounded-full bg-white py-2 pl-4 pr-2 text-[#211529] shadow-[0_10px_30px_#1008173d] focus-within:ring-4 focus-within:ring-[#ffd54d]/55 sm:gap-3 sm:pl-6"
      >
        <Search aria-hidden className="size-5 shrink-0 text-[#6b5c70]" />
        <div className="relative min-w-0 flex-1">
          <input
            ref={input}
            name="q"
            maxLength={500}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label={copy[locale].search.label}
            aria-invalid={empty}
            aria-describedby={empty ? "search-error" : undefined}
            onChange={() => setEmpty(false)}
            placeholder={labels.searchPrompt}
            className="peer h-[3.25rem] w-full min-w-0 bg-transparent text-base font-medium outline-none placeholder:text-transparent sm:h-12"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden items-center text-left text-sm min-[360px]:text-[0.9375rem] font-medium leading-tight text-[#736877] peer-placeholder-shown:flex sm:text-base"
          >
            {labels.searchPrompt}
          </span>
        </div>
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
          <span className="pointer-events-none flex size-[3.25rem] items-center justify-center gap-2 rounded-full bg-[#ffd54d] px-3 font-extrabold tracking-tight sm:h-12 sm:w-auto sm:px-6">
            <span className="hidden sm:inline">{labels.searchAction}</span>
            <ArrowRight aria-hidden className="size-6 sm:size-5" />
          </span>
        </button>
      </form>
      {empty ? <p id="search-error" role="alert" className="mt-3 text-sm text-[#ffd54d]">{labels.emptyQuery}</p> : null}
    </div>
  );
}
