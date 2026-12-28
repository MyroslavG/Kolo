import { getEventTimeZone } from "@/lib/event-local-time";
import type { Business } from "@/lib/types";

export type LocalDiscovery = "dining" | "outing";

// Match named days at the destination, including after midnight UTC.
export type OutingDates = { from: string; through: string; evening: boolean };

// The model interprets meaning, not database filters, coordinates or listings.
// The original words are required for both the constraint and the time reference.
export type VisitPlan = {
  kind: LocalDiscovery;
  preference: string;
  dates?: OutingDates;
};

export function referenceDay(slug = "", now = Date.now()) {
  return localDay(now, getEventTimeZone(slug));
}

export function interpretVisit(
  input: string,
  fields: Record<string, unknown>,
  today: string,
): VisitPlan | undefined {
  if (fields.visit !== "dining" && fields.visit !== "outing") return;
  const original = (value: unknown) => typeof value === "string" && value.trim() &&
    input.toLowerCase().includes(value.trim().toLowerCase()) ? value.trim().slice(0, 180) : "";
  const preference = original(fields.preference);
  const plan: VisitPlan = { kind: fields.visit, preference };
  // A relative phrase must have been supplied by the visitor. Reject impossible
  // calendar dates, reversed ranges and unbounded catch-all windows.
  if (!original(fields.when)) return plan;
  const { firstDay, lastDay } = fields;
  if (typeof firstDay !== "string" || typeof lastDay !== "string") return plan;
  const valid = (day: string) => /^20\d\d-\d\d-\d\d$/u.test(day) && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day;
  if (valid(firstDay) && valid(lastDay) && firstDay <= lastDay &&
      Date.parse(lastDay) - Date.parse(firstDay) <= 31 * 86400000 &&
      Math.abs(Date.parse(firstDay) - Date.parse(today)) <= 2 * 366 * 86400000) {
    plan.dates = { from: firstDay, through: lastDay, evening: fields.evening === "yes" };
  }
  return plan;
}

const newYear = /(?:^| )(?:new years?(?: eve| day)?|nye|нов(?:ий|ый) (?:рік|год)|нового (?:року|года)|новорічн[\p{L}]* (?:ніч|вечір|вечірк[\p{L}]*|святкування)|новогодн[\p{L}]* (?:ночь|вечер|вечеринк[\p{L}]*))(?: |$)/u;
const celebrate = /(?:^| )(?:where|what to do|що робити|що поробити|что делать|что поделать|чим зайнятися|чем заняться|celebrate|events?|parties|party|plans|things to do|whats on|де|куди|где|куда|відсвяткувати|святкувати|зустріти|встретить|отметить|праздновать|вечірки|події|мероприятия|вечеринки)(?: |$)/u;
const dateWords = /(?:^| )(?:this weekend|on the weekend|weekend|цими вихідними|на вихідних|вихідні|на выходных|завтра|tomorrow night|tomorrow|today|tonight|this evening|сьогодні|сегодня|сьогодні ввечері|сегодня вечером)(?: |$)/u;
const eveningWords = /(?:^| )(?:tonight|evening|night|ввечері|увечері|вечором|вечером|вечір|вечер)(?: |$)/u;

function normal(text: string) {
  return text.toLowerCase().replace(/['’ʼ]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function outingDates(query: string, slug: string, now: number): OutingDates | undefined {
  const text = normal(query);
  const holiday = newYear.test(text);
  if (!holiday && !dateWords.test(text)) return;
  const today = referenceDay(slug, now);
  const year = Number(today.slice(0, 4));
  const evening = eveningWords.test(text);
  if (holiday) {
    const day = /(?:new years? day|1 січня|1 января|jan(?:uary)? 1(?:st)?)(?: |$)/u.test(text);
    const eve = !day && (evening || /(?:^| )(?:nye|eve|новорічна ніч|новогодняя ночь|31 грудня|31 декабря|dec(?:ember)? 31(?:st)?)(?: |$)/u.test(text));
    const explicit = text.match(/(?:^| )(20\d{2})(?: |$)/u);
    // "New Year 2027" spans Dec 31, 2026–Jan 1, 2027. "NYE 2027"
    // names December 31 of that year. On January 1 keep today's options.
    const y = explicit ? Number(explicit[1]) - (eve ? 0 : 1)
      : year - Number(today.endsWith("-01-01") && !eve);
    const from = day ? (y + 1) + "-01-01" : y + "-12-31";
    return { from, through: eve ? from : (y + 1) + "-01-01", evening: !day && evening };
  }
  const add = (days: number) => new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10);
  if (/weekend|вихідн|выходн/u.test(text)) {
    const weekday = new Date(today).getUTCDay();
    return { from: add(weekday === 0 ? 0 : 6 - weekday), through: add((7 - weekday) % 7), evening };
  }
  const from = add(/tomorrow|завтра/u.test(text) ? 1 : 0);
  return { from, through: from, evening };
}

function localDay(time: number, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(time);
}

export function withinDates(date: string, range: OutingDates) {
  return /^\d{4}-\d{2}-\d{2}$/u.test(date) && date >= range.from && date <= range.through;
}

// Conservative offline fallback for forms and requests without a usable model response.
export function localDiscovery(input: string): LocalDiscovery | undefined {
  const text = normal(input);
  const holiday = newYear.test(text);
  if (holiday && (celebrate.test(text) || /^(?:nye|new year|новий рік|новый год)/iu.test(text)) &&
      !/(?:^| )(?:cakes?|gift|gifts|catering|decorations|торт|подарунок|подарок|декор|кейтеринг)(?: |$)/iu.test(text)) {
    return /(?:^| )(?:eat|dine|dinner|brunch|food|поїсти|повечеряти|поесть|поужинать)(?: |$)/iu.test(text) ? "dining" : "outing";
  }
  if (dateWords.test(text) && /(?:^| )(?:events?|whats on|whats happening|what s on|what to do|plans|music|concerts?|події|подія|концерт|подітися|события|афиша|афіша|куди|куда|чим зайнятися|чем заняться)(?: |$)/iu.test(text)) return "outing";
  if (/(?:^| )(?:where (?:can (?:i|we) |should (?:i|we) |do (?:i|we) |to )?(?:eat|dine|grab (?:a bite|dinner|lunch)|go (?:for|to) (?:dinner|lunch|breakfast))|places? to eat|somewhere to eat|where (?:is|s) (?:a |the )?(?:good |nice )?place to eat|(?:де|где|куди|куда) .{0,48}(?:поїсти|попоїсти|поісти|поесть|покушать|пообідати|повечеряти|поужинать|перекусити|перекусить|поснідати|сходити на вечерю)|(?:ресторан|кафе|restaurant|cafe|restaurants|cafes|ресторани|рестораны) (?:near (?:me|here)|поруч|рядом))(?: |$)/u.test(text)) return "dining";
  if (/(?:^| )(?:where (?:to|can (?:we|i)|should (?:we|i)) go|places? to go|things to do|what (?:to|can (?:we|i)) do|night out|куди (?:можна |нам |мені )?(?:піти|сходити|поїхати|податися|погуляти|відпочити)|куда (?:можно |нам |мне )?(?:пойти|сходить|погулять|поехать)|що (?:робити|поробити) (?:сьогодні|ввечері|увечері|на вихідних)|что (?:делать|поделать) (?:вечером|сегодня))(?: |$)/u.test(text)) {
    if (/(?:^| )(?:for|to|на|за|щоб|чтобы) (?:a |an )?(?:repair|haircut|doctor|ремонт|стрижку|манікюр|маникюр|лікаря|врачу|купити|купить)(?: |$)/u.test(text)) return;
    return "outing";
  }
}

// Keep dish, cuisine and other qualifiers on the regular matching path.
export function generalDiscovery(query: string, kind: LocalDiscovery) {
  const words = normal(query).replace(newYear, " ").replace(dateWords, " ")
    .replace(/(?:^| )20\d{2}(?: |$)/u, " ").split(/\s+/u);
  return words.every(word => !word ||
    /^(?:happening|new|years|on|at|celebrate|party|parties|events|event|plans|fun|whats|s|провести|відсвяткувати|зустріти|святкувати|отметить|праздновать|встретить|де|где|події|мероприятия|события|вечірки|вечеринки|вечірка|вечеринка|новорічні|новогодние|відпочити|весело|афіша|афиша|чим|чем|зайнятися|заняться|where|can|could|would|should|we|i|the|a|an|do|to|please|go|near|me|here|myself|places?|this|today|tomorrow|tonight|evening|weekend|out|my|city|area|in|for|nice|good|best|around|now|somewhere|is|place|some|us|куди|куда|де|где|хочу|хочемо|можна|можно|нам|мені|мне|ми|я|сегодня|сьогодні|завтра|вечером|на|вечір|ввечері|увечері|поруч|рядом|поблизу|біля|мене|з|зі|мною|со|мной|тут|неподалік|гарно|смачно|вкусно|підкажіть|порадьте|що|что|робити|поробити|делать|поделать|піти|сходити|сходить|пойти|погуляти|погулять|у|в|вечер|цей|ці|вихідних)$/u.test(word) ||
    (kind === "dining"
      ? /^(?:eat|dine|food|grab|bite|cafe|cafes|café|кафе|ресторани|рестораны|ресторан|dinner|lunch|breakfast|brunch|restaurant|restaurants|поїсти|попоїсти|поісти|поесть|покушать|перекусити|перекусить|пообідати|повечеряти|поужинать|поснідати|вечерю|їсти)$/u.test(word)
      : /^(?:things|what|night|weekend|whats|on|вихідні|время|час|провести)$/u.test(word)));
}

const diningVenue = /(?:^|[^\p{L}])(?:restaurants?|caf[eé]s?|bistros?|pizzerias?|dine[ -]in|dining room|eatery|ресторан[\p{L}]*|кафе|піцері[\p{L}]*|кав[’ʼ']ярн[\p{L}]*|корчма)(?!\p{L})/iu;
const outingVenue = /(?:^|[^\p{L}])(?:brewer(?:y|ies)|taprooms?|pubs?|wine bars?|cocktail bars?|live music|bowling|karaoke|escape rooms?|cinemas?|theatres?|theaters?|музе[йї]|театр[\p{L}]*|караоке|боулінг|броварн[\p{L}]*|пивоварн[\p{L}]*|паб|жива музика|кінотеатр[\p{L}]*)(?!\p{L})/iu;

// An advertised public event is useful even if its host is outside a
// leisure category. Online events and past or daytime-only listings are not.
function eveningStart(startsAt: string, slug: string, now: number, dates?: OutingDates) {
  const time = Date.parse(startsAt);
  if (!Number.isFinite(time) || time <= now || (!dates && time > now + 7 * 86400_000)) return;
  const timeZone = getEventTimeZone(slug);
  if (dates && !withinDates(localDay(time, timeZone), dates)) return;
  const hour = new Intl.DateTimeFormat("en-CA", { timeZone, hour: "2-digit", hourCycle: "h23" });
  if ((!dates || dates.evening) && Number(hour.format(time)) < 17) return;
  return new Intl.DateTimeFormat("en-CA", { timeZone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(time);
}

export function discoveryReason(business: Business, kind: LocalDiscovery, now: number, dates?: OutingDates) {
  if (business.nationwideFallback) return;
  if (kind === "outing" || dates) {
    for (const item of business.contentItems ?? []) {
      if (kind === "dining" && !diningVenue.test(business.name + " " + item.title + " " + business.description)
        && !/dinner|brunch|supper|вечеря|вечерю|ужин/iu.test(item.title)) continue;
      if (item.status !== "published" || item.type !== "event" || item.isOnline || !item.startsAt) continue;
      const local = !item.location || [business.city, business.neighborhood].some(name =>
        name && item.location?.toLowerCase().includes(name.toLowerCase()));
      if (!local) continue;
      const starts = eveningStart(item.startsAt, business.citySlug, now, dates);
      if (starts) return `${item.title} · ${starts}`;
    }
  }
  if (dates) return;
  // A florist decorating restaurants or a contractor renovating cafés
  // does not operate a dining room.
  if (!["restaurants", "grocery-stores", "events", "travel-tours", "other"].includes(business.categorySlug)) return;
  const facts = [business.name, business.description, business.longDescription].filter(Boolean);
  if (/(?:catering only|delivery only|takeout only|no dine[ -]in|online only|лише доставка|тільки доставка|без посадкових місць)/iu.test(facts.join(" "))) return;
  for (const text of facts) {
    for (const sentence of text.split(/[.!?;\n]+/u)) {
      const match = diningVenue.exec(sentence) || (kind === "outing" ? outingVenue.exec(sentence) : null);
      if (!match) continue;
      // A shop selling supplies to cafés is not itself a café.
      const before = sentence.slice(0, match.index).trim();
      if (/(?:^|\s)(?:for|для|постачання|поставки|клієнти|customers include)(?: [\p{L}’ʼ'-]+,?){0,5}$/iu.test(before)) continue;
      const start = Math.max(0, match.index - 60);
      return sentence.slice(start, start + 175).trim();
    }
  }
}
