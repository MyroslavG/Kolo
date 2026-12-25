import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowUpRight, Bookmark, CalendarDays, ChevronRight, Clock3, MapPin } from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import { changeSavedEvent } from "@/app/events/actions";
import { OfficialKoloEventCard } from "@/components/official-kolo-event-card";
import { CommunityDialog } from "@/components/community-dialog";
import { SignInPanel } from "@/components/sign-in-panel";
import { Button } from "@/components/ui/button";
import { cities, getCity } from "@/lib/data";
import { getDirectoryBusinesses } from "@/lib/directory-data";
import { localizeCity } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import { isKoloSummerPartyVisible } from "@/lib/official-events";
import { getSavedEvents } from "@/lib/retention";
import { getCurrentUser } from "@/lib/supabase/auth";
import { formatWeekendDates, isThisWeekend } from "../../../shared/retention";

export const metadata: Metadata = {
  title: "Kolo Events",
  description: "Upcoming Ukrainian community events and Kolo meetups across Canada.",
};

const timeZones: Record<string, string> = {
  BC: "America/Vancouver",
  AB: "America/Edmonton",
  SK: "America/Regina",
  MB: "America/Winnipeg",
  NB: "America/Moncton",
  NS: "America/Halifax",
  PE: "America/Halifax",
  NL: "America/St_Johns",
};

function getEventTimeZone(slug: string) {
  return timeZones[getCity(slug)?.province ?? ""] ?? "America/Toronto";
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams?: Promise<{ city?: string; event?: string; saved?: string; error?: string }>;
}) {
  const locale = await getRequestLocale();
  const uk = locale === "uk";
  const params = await searchParams;
  const city = typeof params?.city === "string" ? getCity(params.city) : undefined;
  const savedOnly = params?.saved === "1";
  const user = await getCurrentUser();
  if (savedOnly && !user) {
    return <SignInPanel locale={locale} next="/events?saved=1" />;
  }
  const [businesses, saved] = await Promise.all([getDirectoryBusinesses(), getSavedEvents(user?.id)]);
  const savedIds = new Set(saved.map((event) => event.content_item_id));
  const now = new Date();
  const entries = businesses.flatMap((business) => (business.contentItems ?? []).flatMap((item) => {
    if (item.type !== "event" || !item.startsAt) return [];
    const date = new Date(item.startsAt);
    return date > now ? [{ business, item, date }] : [];
  })).sort((a, b) => a.date.getTime() - b.date.getTime());
  const localEntries = entries.filter(({ business, item }) => !city ||
    (!item.isOnline && (business.citySlug === city.slug ||
      item.location?.toLowerCase().includes(city.name.toLowerCase()))));
  const weekend = localEntries.filter(({ business, item }) => !item.isOnline &&
    isThisWeekend(item.startsAt, now, getEventTimeZone(city?.slug ?? business.citySlug)));
  const weekendIds = new Set(weekend.map(({ item }) => item.id));
  const upcoming = localEntries.filter(({ item }) => !weekendIds.has(item.id));
  const sections = savedOnly
    ? [{ kind: "saved", title: uk ? "Збережені події" : "Saved events", items: entries.filter(({ item }) => savedIds.has(item.id)) }]
    : [
        { kind: "weekend", title: uk ? "Цими вихідними" : "This weekend", items: weekend },
        ...(upcoming.length ? [{ kind: "upcoming", title: uk ? "Далі в календарі" : "Coming up", items: upcoming }] : []),
      ];

  return (
    <section className="container pb-14 pt-4 sm:pt-6">
      <div className="flex flex-col gap-6 rounded-[1.75rem] bg-[#211529] p-5 text-white sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:p-9">
        <div className="min-w-0">
          <h1 className="text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl">
            {uk ? "Події" : "Events"}
          </h1>
          <p className="mt-2 max-w-lg text-sm font-medium leading-6 text-white/75 sm:text-base">
            {savedOnly
              ? (uk ? "Ваші майбутні події з усієї Канади." : "Your saved upcoming events across Canada.")
              : city
                ? (uk ? "Зустрічі української спільноти у вашому місті." : "Ukrainian community events in your city.")
                : (uk ? "Зустрічі української спільноти в Канаді й онлайн." : "Ukrainian community gatherings across Canada and online.")}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3 sm:flex-nowrap">
          {!savedOnly ? (
            <form className="flex w-full min-w-0 items-center gap-2 rounded-full bg-white p-1.5 pl-3 text-[#211529] sm:w-auto" action="/events">
              <MapPin aria-hidden className="size-5 shrink-0 text-[#654373] max-[360px]:hidden" />
              <label className="min-w-0 flex-1">
                <span className="sr-only">{uk ? "Місто" : "City"}</span>
                <select name="city" defaultValue={city?.slug ?? ""} className="h-10 w-full min-w-0 cursor-pointer truncate rounded-lg bg-white pr-1 text-base font-bold sm:w-44">
                  <option value="">{uk ? "Вся Канада" : "All of Canada"}</option>
                  {cities.map((option) => (
                    <option key={option.slug} value={option.slug}>{localizeCity(option, locale).name}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" className="h-11 rounded-full bg-gradient-to-b from-[#ffe384] to-[#ffd54d] px-3 sm:px-4 text-[#211529] shadow-sm hover:text-[#211529] hover:brightness-105">
                {uk ? "Показати" : "Show"}
              </Button>
            </form>
          ) : null}
          {user ? (
            <Button className="h-12 rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white" variant="ghost" asChild>
              <Link href={savedOnly ? "/events" : "/events?saved=1"}>
                <Bookmark fill={savedOnly ? "currentColor" : "none"} aria-hidden />
                {savedOnly ? (uk ? "Усі події" : "All events") : (uk ? "Збережені" : "Saved")}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
      {params?.error === "save" ? <p role="alert" className="mt-4 text-sm text-destructive">
        {uk ? "Не вдалося зберегти зміну. Спробуйте ще раз." : "Could not update your saved events. Try again."}
      </p> : null}
      {isKoloSummerPartyVisible(now) && !savedOnly ? <div className="mt-8">
        <OfficialKoloEventCard locale={locale} variant="full" />
      </div> : null}
      {sections.map(({ kind, title, items }) => (
        <section key={kind} className="mt-8 space-y-4 sm:mt-10" aria-labelledby={`events-${kind}`}>
          <div className="flex items-center gap-3">
            {kind === "weekend" ? (
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#ffd54d] text-[#211529]">
                <CalendarDays className="size-5" aria-hidden />
              </span>
            ) : null}
            <div>
              <h2 id={`events-${kind}`} className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">{title}</h2>
              {kind === "weekend" ? (
                <p className="text-sm text-muted-foreground">
                  {formatWeekendDates(locale, now, getEventTimeZone(city?.slug ?? ""))}
                </p>
              ) : null}
            </div>
          </div>
          {items.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(({ business, item, date }) => {
                const isSaved = savedIds.has(item.id);
                const timeZone = getEventTimeZone(business.citySlug);
                const dateLocale = uk ? "uk" : "en-CA";
                const when = new Intl.DateTimeFormat(dateLocale, {
                  year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone,
                }).format(date);
                const day = new Intl.DateTimeFormat(dateLocale, { day: "numeric", timeZone }).format(date);
                const month = new Intl.DateTimeFormat(dateLocale, { month: "short", timeZone }).format(date);
                const time = new Intl.DateTimeFormat(dateLocale, {
                  weekday: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone,
                }).format(date);
                const place = item.isOnline ? (uk ? "Онлайн" : "Online") : item.location || business.city;
                const href = `/business/${business.slug}?content=${item.id}`;
                const returnParams = new URLSearchParams({ event: item.id });
                if (city) returnParams.set("city", city.slug);
                const saveControl = user ? (
                  <form action={changeSavedEvent}>
                    <input type="hidden" name="eventId" value={item.id} />
                    <Button size="sm" className="rounded-full bg-muted/60 hover:bg-[#ffd54d]/25" variant="ghost" type="submit" name="intent" value={isSaved ? "remove" : "save"}
                      aria-label={isSaved ? (uk ? "Прибрати зі збережених" : "Remove from saved") : undefined}>
                      <Bookmark className="size-4" fill={isSaved ? "currentColor" : "none"} aria-hidden />
                      {isSaved ? (uk ? "Збережено" : "Saved") : (uk ? "Зберегти" : "Save")}
                    </Button>
                  </form>
                ) : (
                  <form action={signInWithGoogle}>
                    <input name="next" type="hidden" value={"/events?" + returnParams} />
                    <Button className="rounded-full bg-muted/60 hover:bg-[#ffd54d]/25" variant="ghost" size="sm" type="submit">
                      <Bookmark className="size-4" aria-hidden />
                      {uk ? "Увійти, щоб зберегти" : "Sign in to save"}
                    </Button>
                  </form>
                );

                return (
                  <li className="flex min-w-0 flex-col rounded-[1.5rem] border border-foreground/10 bg-card p-4 shadow-sm transition hover:border-[#705282]/50 sm:p-5" key={item.id}>
                    <CommunityDialog
                      key={params?.event === item.id ? "returned" : "preview"}
                      defaultOpen={params?.event === item.id}
                      title={item.title}
                      description={business.name}
                      trigger={
                        <button type="button" className="group flex min-w-0 flex-1 flex-col items-start rounded-2xl text-left focus-visible:outline-offset-4 [overflow-wrap:anywhere]">
                          <span className="flex w-full items-center gap-3">
                            <time dateTime={item.startsAt} className="grid size-16 shrink-0 place-content-center rounded-2xl bg-[#ffd54d] text-center text-[#211529]">
                              <span className="text-2xl font-extrabold leading-6">{day}</span>
                              <span className="text-xs font-bold uppercase">{month}</span>
                            </time>
                            <span className="min-w-0 text-sm font-bold">{time}</span>
                            <ChevronRight aria-hidden className="ml-auto size-9 shrink-0 rounded-full bg-muted p-2 transition group-hover:bg-[#ffd54d] group-hover:text-[#211529]" />
                          </span>
                          <span className="mt-4 text-xl font-extrabold leading-tight tracking-tight">{item.title}</span>
                          <span className="mt-1 text-sm font-semibold text-muted-foreground">{business.name}</span>
                          <span className="mt-3 flex min-w-0 items-start gap-2 text-sm text-muted-foreground">
                            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                            {place}
                          </span>
                        </button>
                      }
                    >
                      <div className="grid min-w-0 grid-cols-1 gap-5 [overflow-wrap:anywhere]">
                        <div className="grid gap-3 rounded-2xl bg-muted/60 p-4 text-sm font-semibold">
                          <time dateTime={item.startsAt} className="flex items-start gap-2">
                            <Clock3 aria-hidden className="mt-0.5 size-4 shrink-0" />
                            {when}
                          </time>
                          <p className="flex items-start gap-2"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />{place}</p>
                        </div>
                        {item.description ? (
                          <p className="whitespace-pre-line leading-7">{item.description}</p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-2">
                          <Button asChild variant="brand" className="h-11 rounded-full">
                            <Link href={href} loadingName={business.name}>
                              {uk ? "Повна інформація" : "Full event details"} <ArrowUpRight aria-hidden />
                            </Link>
                          </Button>
                          {saveControl}
                        </div>
                      </div>
                    </CommunityDialog>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-foreground/10 pt-3">
                      {saveControl}
                      <Link href={href} loadingName={business.name} className="inline-flex items-center gap-1 rounded-full px-2 py-2 text-sm font-bold hover:underline">
                        {uk ? "Сторінка події" : "Event page"} <ArrowUpRight className="size-4" aria-hidden />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-[1.5rem] bg-[#f1ebf6] p-5 text-[#211529] dark:bg-[#33243f] dark:text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="min-w-0">
                <p className="text-lg font-bold tracking-tight">
                  {kind === "saved"
                    ? (uk ? "Немає збережених майбутніх подій" : "No upcoming events saved")
                    : (uk ? "На ці вихідні поки що немає подій" : "No events listed for this weekend yet")}
                </p>
                <p className="mt-1 text-sm leading-6 text-current/75">
                  {savedOnly
                    ? (uk ? "Натисніть «Зберегти» біля події, щоб додати її сюди." : "Select Save on an event to find it here.")
                    : city
                      ? (uk ? "Перегляньте зустрічі в інших містах та онлайн." : "Explore other cities and online events.")
                      : (uk ? "Зазирніть до стрічки, щоб побачити новини спільноти." : "Check the feed for community updates.")}
                </p>
              </div>
              <Button asChild variant="brand" className="h-11 rounded-full px-5">
                <Link href={savedOnly || city ? "/events" : "/feed"}>
                  {savedOnly || city ? (uk ? "Усі події" : "All events") : (uk ? "До стрічки" : "Open feed")}
                  <ArrowUpRight aria-hidden />
                </Link>
              </Button>
            </div>
          )}
        </section>
      ))}
    </section>
  );
}
