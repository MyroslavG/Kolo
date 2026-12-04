export type RetentionLocale = "uk" | "en";

export type HomeUpdate = {
  kind: "match" | "following";
  business_slug: string;
  business_name: string;
  content_id: string | null;
  title: string;
  created_at: string;
};

export type FeedActivity = {
  id: string;
  user_id: string;
  post_id: string;
  comment_id: string;
  kind: "reply" | "points";
  created_at: string;
  read_at: string | null;
};

export type SavedEvent = {
  user_id: string;
  content_item_id: string;
  reminder_enabled: boolean;
  reminded_for: string | null;
};

export type OwnerMonthlySummary = {
  month_start: string;
  profile_views: number;
  contact_clicks: number;
};

export function formatOwnerSummaryMonth(value: string, locale: RetentionLocale) {
  return new Intl.DateTimeFormat(locale === "uk" ? "uk" : "en-CA", {
    month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
}

export function isRetentionId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}

export function getFeedThreadHref(postId: string, commentId?: string) {
  return "/feed?post=" + encodeURIComponent(postId) +
    (commentId ? "#comment-" + encodeURIComponent(commentId) : "");
}

export function getFeedActivityTitle(kind: FeedActivity["kind"], locale: RetentionLocale) {
  if (kind === "points") {
    return locale === "uk"
      ? "Ваша рекомендація отримала 10 Kolo Points"
      : "Your recommendation earned 10 Kolo Points";
  }
  return locale === "uk" ? "На ваш запит відповіли" : "Someone replied to your request";
}

export function getRecommendationDraft(query: string, city: string, locale: RetentionLocale) {
  const what = query.trim().slice(0, 120);
  const where = city.trim().slice(0, 120);
  const topic = what ? `«${what}»` : "";
  if (locale === "uk") {
    return [
      where ? `Місто: ${where}` : "",
      topic ? `Підкажіть, будь ласка, де знайти ${topic}?` : "Підкажіть, будь ласка, де знайти…",
    ].filter(Boolean).join("\n");
  }
  return [
    where ? `City: ${where}` : "",
    topic ? `Could you recommend where to find ${topic}?` : "Could you recommend where to find…",
  ].filter(Boolean).join("\n");
}

function getWeekendDates(now: Date, timeZone?: string) {
  // Use local calendar dates so a daylight-saving transition can't shift the weekend.
  const formatter = timeZone
    ? new Intl.DateTimeFormat("en-CA", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      })
    : null;
  function toCalendarDate(date: Date) {
    if (!formatter) {
      return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    }

    // Some Hermes builds do not expose formatToParts. Numeric fields still respect the selected zone.
    const parts = formatter.formatToParts?.(date);
    const get = (type: "year" | "month" | "day") => Number(parts
      ? parts.find((part) => part.type === type)?.value
      : new Intl.DateTimeFormat("en-US", { timeZone, [type]: "numeric" }).format(date));
    return new Date(Date.UTC(get("year"), get("month") - 1, get("day")));
  }
  const today = toCalendarDate(now);
  const friday = new Date(today);
  const weekday = today.getUTCDay();
  friday.setUTCDate(today.getUTCDate() + (weekday === 0 ? -2 : 5 - weekday));
  const sunday = new Date(friday);
  sunday.setUTCDate(friday.getUTCDate() + 2);
  return { friday, sunday, toCalendarDate };
}

export function isThisWeekend(startsAt: string | undefined, now = new Date(), timeZone?: string) {
  if (!startsAt) return false;
  const event = new Date(startsAt);
  if (!Number.isFinite(event.getTime()) || event < now) return false;

  const { friday, sunday, toCalendarDate } = getWeekendDates(now, timeZone);
  const localEventDate = toCalendarDate(event);
  return localEventDate >= friday && localEventDate <= sunday;
}

export function formatWeekendDates(locale: RetentionLocale, now = new Date(), timeZone?: string) {
  const { friday, sunday } = getWeekendDates(now, timeZone);
  const formatter = new Intl.DateTimeFormat(locale === "uk" ? "uk-UA" : "en-CA", {
    month: "long", day: "numeric", timeZone: "UTC",
  });
  if (friday.getUTCMonth() !== sunday.getUTCMonth()) {
    return `${formatter.format(friday)} – ${formatter.format(sunday)}`;
  }
  return locale === "uk"
    ? `${friday.getUTCDate()}–${formatter.format(sunday)}`
    : `${formatter.format(friday)}–${sunday.getUTCDate()}`;
}

export function getOwnerPerformanceSuggestion(
  hasUpcomingEvent: boolean,
  locale: RetentionLocale,
) {
  if (!hasUpcomingEvent) {
    return { panel: "events" as const, label: locale === "uk"
      ? "Опублікуйте найближчу подію, якщо ви її плануєте"
      : "Publish your next event if you have one planned" };
  }
  return { panel: "profile" as const, label: locale === "uk"
    ? "Перевірте, чи актуальні контакти у вашому профілі"
    : "Check that the contact details on your profile are up to date" };
}
