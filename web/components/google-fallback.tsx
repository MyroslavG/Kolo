"use client";

import { type ReactNode, useId, useState, useTransition } from "react";
import { ArrowUpRight, ChevronDown, LoaderCircle, MessageCircle, Search } from "lucide-react";
import Link from "next/link";

import { isLocationPlaceholder } from "@/lib/location";
import { Button } from "@/components/ui/button";
import type { GoogleAnswer } from "@/lib/google-directory";
import type { Locale } from "@/lib/i18n";
import { getRecommendationDraft } from "../../shared/retention";

type Props = {
  locale: Locale;
  moreOptions: ReactNode;
  prompt: string;
  query: string;
  city: string;
  searchAction: (cityInput: string) => Promise<GoogleAnswer>;
};

export function GoogleFallback({ locale, moreOptions, prompt, query, city, searchAction }: Props) {
  const uk = locale === "uk";
  const [location, setLocation] = useState(city);
  const [answer, setAnswer] = useState<GoogleAnswer>();
  const [pending, start] = useTransition();
  const place = location.trim();
  const feed = "/feed?" + new URLSearchParams({ ask: "1", q: query, city: place });
  const retry = answer?.status === "error";
  const showDraft = answer && answer.status !== "found";

  function search() {
    if (pending || !place || isLocationPlaceholder(place)) return;
    start(async () => {
      try {
        setAnswer(await searchAction(place));
      } catch {
        setAnswer({ status: "error" });
      }
    });
  }

  const options = (
    <SearchOptions locale={locale}>
      {!showDraft && (
        <Link href={feed} prefetch={false} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-muted">
          <MessageCircle className="size-4" aria-hidden />
          {uk ? "Запитати у спільноти" : "Ask the community"}
        </Link>
      )}
      {moreOptions}
    </SearchOptions>
  );

  return (
    <div className="mt-4 min-w-0 text-left" data-google-fallback="">
      {(!answer || retry) && (
        <div className="flex min-w-0 flex-wrap items-start gap-x-1">
          <form className="flex min-w-0 max-w-full flex-wrap items-start gap-2" onSubmit={e => { e.preventDefault(); search(); }}>
            {!city && (
              <input
                className="h-11 min-w-0 w-full sm:w-44 rounded-xl border bg-background px-3 py-2 text-base"
                aria-label={uk ? "Місто" : "City"} placeholder={uk ? "Вкажіть місто" : "Enter a city"}
                maxLength={80} required disabled={pending} value={location}
                onChange={event => { setAnswer(undefined); setLocation(event.target.value); }}
              />
            )}
            <Button type="submit" variant="brand" className="h-11 min-w-0 max-w-full rounded-full px-4" disabled={pending || !place || isLocationPlaceholder(place)}>
              {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Search aria-hidden />}
              {pending ? <span className="min-w-0 truncate">{uk ? "Шукаємо…" : "Searching…"} {prompt}</span>
                : retry ? uk ? "Спробувати ще раз" : "Try again" : uk ? "Шукати в Google" : "Search Google"}
            </Button>
          </form>
          {options}
          <p className="mt-1.5 w-full text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
            {uk ? "Google отримає запит" : "Google will receive"} «{query}»{place && ` · ${place}`}
          </p>
        </div>
      )}
      <div aria-live="polite" aria-busy={pending}>
        {retry && <p className="mt-3 text-sm">{uk ? "Не вдалося завершити пошук у Google. Спробуйте ще раз або запитайте у спільноти."
          : "Google search couldn’t finish. Try again or ask the community."}</p>}
        {answer?.status === "unverified" && (
          <p className="text-sm">{uk ? "Gemini не зміг підтвердити збіг через пошук Google. Запитайте у спільноти."
            : "Gemini couldn’t verify a match through Google. Try asking the community."}</p>
        )}
        {(answer?.status === "found" || answer?.status === "empty") && (
          <section className="pt-1">
            <h2 className="text-xl font-extrabold tracking-tight">{uk ? "Результати з Google" : "Results from Google"} · {place}</h2>
            {answer.status === "found" ? (
              <>
                <p className="mt-1 text-sm text-muted-foreground">{uk ? "Відповідь Gemini за відкритими джерелами. Уточніть наявність напряму."
                  : "Gemini’s answer from public sources. Check availability directly."}</p>
                <ul className="mt-3 divide-y">
                  {answer.results.map(({ text, sources }, i) => (
                    <li key={i} className="py-3 text-sm leading-relaxed [overflow-wrap:anywhere]">
                      <p>{text.split(/\s*\|\s*/).join(" · ")}</p>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                        {sources.map(({ href, label }) => (
                          <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline">
                            <span className="min-w-0">{label}</span><ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                          </a>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm">{uk ? "У Google теж не знайшли точного збігу. Можливо, хтось у спільноті знає."
                : "Google didn’t turn up a verified match either. Someone in the community might know."}</p>
            )}
            <iframe title={uk ? "Пошукові підказки Google" : "Google Search suggestions"}
              className="mt-1 block h-20 w-full border-0" sandbox="allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https:"><base target="_blank">${answer.suggestions}`} />
          </section>
        )}
      </div>
      {showDraft && (
        <div className="mt-4 rounded-3xl bg-muted/60 p-4">
          <h3 className="font-bold">{uk ? "Ваше запитання для стрічки" : "Your Feed question"}</h3>
          <p className="mt-2 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{getRecommendationDraft(query, place, locale)}</p>
          <p className="mt-2 text-xs text-muted-foreground">{uk ? "Перед публікацією можна змінити текст." : "You can edit this before posting."}</p>
        </div>
      )}
      {showDraft && (
        <Button asChild variant="brand" className="mt-3 max-w-full rounded-full">
          <Link href={feed} prefetch={false}>
            <MessageCircle aria-hidden />
            {uk ? "Відкрити чернетку у стрічці" : "Open draft in Feed"}
          </Link>
        </Button>
      )}
      {answer && answer.status !== "found" && place && !isLocationPlaceholder(place) && (
        <a target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold underline underline-offset-4"
          href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: [query, place, "Canada"].join(", ") })}`}>
          {uk ? "Шукати на карті" : "Search on Maps"} · {place}<ArrowUpRight className="size-4" aria-hidden />
        </a>
      )}
      {answer && !retry && options}
    </div>
  );
}

export function SearchOptions({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-fit items-center gap-1 rounded-full px-2 text-sm font-bold hover:bg-muted sm:px-3">
        <span className="sm:hidden">{locale === "uk" ? "Ще" : "More"}</span>
        <span className="hidden sm:inline">{locale === "uk" ? "Інші варіанти" : "More options"}</span>
        <ChevronDown aria-hidden className={open ? "size-4 rotate-180" : "size-4"} />
      </button>
      <div id={id} hidden={!open} className="order-last mt-1 w-full min-w-0 rounded-2xl border bg-card p-1.5">
        <div className="grid gap-0.5">{children}</div>
      </div>
    </>
  );
}
