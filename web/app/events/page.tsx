import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark, CalendarDays, ChevronRight, MapPin } from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import { changeSavedEvent } from "@/app/events/actions";
import { OfficialKoloEventCard } from "@/components/official-kolo-event-card";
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
  searchParams?: Promise<{ city?: string; saved?: string; error?: string }>;
}) {
  const locale = await getRequestLocale();
  const uk = locale === "uk";
  const params = await searchParams;
  const city = typeof params?.city === "string" ? getCity(params.city) : undefined;
  const savedOnly = params?.saved === "1";
  const eventsHref = city ? "/events?city=" + encodeURIComponent(city.slug) : "/events";
  const user = await getCurrentUser();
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
    <section className="container max-w-6xl py-12 md:py-16">
      <h1 className="text-4xl font-black md:text-5xl">
        {uk ? "Події для української спільноти" : "Events for the Ukrainian community"}
      </h1>
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <form className="flex items-end gap-2" action="/events">
          <label className="grid gap-1 text-sm font-semibold">
            {uk ? "Місто" : "City"}
            <select name="city" defaultValue={city?.slug ?? ""} className="h-10 rounded-md border bg-card px-2">
              <option value="">{uk ? "Вся Канада" : "All Canada"}</option>
              {cities.map((option) => <option key={option.slug} value={option.slug}>{localizeCity(option, locale).name}</option>)}
            </select>
          </label>
          <Button type="submit" variant="outline">{uk ? "Показати" : "Show"}</Button>
        </form>
        {user ? <Button variant="outline" asChild>
          <Link href={savedOnly ? "/events" : "/events?saved=1"}>
            <Bookmark className="size-4" fill={savedOnly ? "currentColor" : "none"} aria-hidden />
            {savedOnly ? (uk ? "Усі події" : "All events") : (uk ? "Збережені події" : "Saved events")}
          </Link>
        </Button> : null}
      </div>
      {params?.error === "save" ? <p role="alert" className="mt-4 text-sm text-destructive">
        {uk ? "Не вдалося зберегти зміну. Спробуйте ще раз." : "Could not update your saved events. Try again."}
      </p> : null}
      {isKoloSummerPartyVisible(now) && !savedOnly ? <div className="mt-8">
        <OfficialKoloEventCard locale={locale} variant="full" />
      </div> : null}
      {sections.map(({ kind, title, items }) => (
        <section key={kind} className="mt-8 space-y-3" aria-labelledby={`events-${kind}`}>
          <div className="flex items-center gap-3">
            {kind === "weekend" ? (
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-foreground">
                <CalendarDays className="size-5" aria-hidden />
              </span>
            ) : null}
            <div>
              <h2 id={`events-${kind}`} className="text-xl font-black sm:text-2xl">{title}</h2>
              {kind === "weekend" ? (
                <p className="text-sm text-muted-foreground">
                  {formatWeekendDates(locale, now, getEventTimeZone(city?.slug ?? ""))}
                </p>
              ) : null}
            </div>
          </div>
          {items.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(({ business, item, date }) => {
                const isSaved = savedIds.has(item.id);
                const when = new Intl.DateTimeFormat(uk ? "uk" : "en-CA", {
                  dateStyle: "medium", timeStyle: "short", timeZone: getEventTimeZone(business.citySlug),
                }).format(date);
                return (
                  <li className="flex min-w-0 flex-col rounded-lg border bg-card" key={item.id}>
                    <div className="flex-1 space-y-2 p-4">
                      <time dateTime={item.startsAt} className="block text-xs font-bold text-muted-foreground">{when}</time>
                      <Link
                        className="group flex items-start justify-between gap-2 text-base font-black hover:underline"
                        href={`/business/${business.slug}?content=${item.id}`}
                      >
                        {item.title}
                        <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden />
                      </Link>
                      <p className="text-sm text-muted-foreground">{business.name}</p>
                      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                        {item.isOnline ? (uk ? "Онлайн" : "Online") : item.location || business.city}
                      </p>
                    </div>
                    <div className="border-t px-3 py-1.5">
                      {user ? (
                        <form action={changeSavedEvent}>
                          <input type="hidden" name="eventId" value={item.id} />
                          <Button size="sm" variant="ghost" type="submit" name="intent" value={isSaved ? "remove" : "save"}
                            aria-label={isSaved ? (uk ? "Прибрати зі збережених" : "Remove from saved") : undefined}>
                            <Bookmark className="size-4" fill={isSaved ? "currentColor" : "none"} aria-hidden />
                            {isSaved ? (uk ? "Збережено" : "Saved") : (uk ? "Зберегти" : "Save")}
                          </Button>
                        </form>
                      ) : (
                        <form action={signInWithGoogle}>
                          <input name="next" type="hidden" value={eventsHref} />
                          <Button variant="ghost" size="sm" type="submit">
                            <Bookmark className="size-4" aria-hidden />
                            {uk ? "Увійти, щоб зберегти" : "Sign in to save"}
                          </Button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
              {kind === "saved" ? (uk ? "У вас немає збережених майбутніх подій." : "You have no saved upcoming events.")
                : (uk ? "На ці вихідні поки немає подій." : "No events listed for this weekend yet.")}
            </p>
          )}
        </section>
      ))}
    </section>
  );
}
