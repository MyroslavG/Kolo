import "server-only";

import { generalDiscovery, localDiscovery } from "@/lib/local-discovery";
import { categories, cities } from "@/lib/data";
import { redact, understandRequest } from "@/lib/directory-ai";
import { geocodePlace } from "@/lib/geocode-place";
import type { Locale } from "@/lib/i18n";
import { splitDirectoryQuery, type DirectoryLocation } from "@/lib/location";

// Keep the original service/name intact, removing only the conversational framing.
export function searchSubject(value: string) {
  const cleaned = value.trim()
    .replace(/[?.!]+$/u, "")
    .replace(/^(?:(?:hey|hi|hello|please|привіт|підкажіть|порадьте|будь ласка)[,!: ]+)+/iu, "")
    .replace(/^(?:(?:where|how) (?:can|do|could|would) (?:i|we) (?:find|get|buy|hire|order|book)|(?:i|we)(?:’m|'m| am| are)? (?:need|want|looking for)|looking for|can (?:someone|anyone|you) (?:help me )?(?:find |recommend )?|who can|де (?:мені |можна )?(?:знайти|купити|замовити)|мені (?:потрібен|потрібна|потрібні|потрібно)|шукаю|потрібен|потрібна|потрібно|хто може)\s+/iu, "")
    .replace(/^(?:an?|the|some|someone to|somebody to|будь ласка,?)\s+/iu, "")
    .replace(/\s+(?:in my city|in my area|near me|поруч зі мною|у моєму місті|в моєму місті|please|будь ласка)$/iu, "")
    .trim();
  return cleaned || value.trim();
}

// Without AI, only geocode a likely proper name. "In the kitchen" and
// "у воду" describe the problem, not the town. Known cities are handled first.
function extractPlace(text: string) {
  const suffix = text.replace(/[?.!]+$/u, "").match(/^(.*?)\s+(?:in|near|around|у|в|біля|поблизу)\s+([^?!;:]{2,65})$/iu);
  if (!suffix || !/^\p{Lu}[\p{L}.’'-]+(?: (?:\p{Lu}[\p{L}.’'-]+|de|of)){0,4}(?:, [A-Z]{2})?$/u.test(suffix[2])) return;
  if (/^(?:canada|канаді|my city|my area|me|моєму місті)$/iu.test(suffix[2])) return;
  return { term: suffix[1], place: suffix[2].trim() };
}

const symbols = new Map([
  ["💅", "manicure"], ["🥟", "pierogies"], ["🍕", "pizza"], ["📷", "photographer"],
  ["📸", "photographer"], ["💇", "haircut"], ["💐", "flowers"], ["🍰", "cake"],
  ["🎂", "cake"], ["🚚", "movers"], ["🧹", "cleaning"], ["💆", "massage"],
]);

function symbolicService(text: string) {
  if (/[\p{L}\p{N}]/u.test(text)) return text;
  if (text.includes("💻") && /[🛠🔧☕💦💧]/u.test(text)) return "laptop repair";
  const needs = new Set(Array.from(text, char => symbols.get(char)).filter(Boolean));
  return needs.size === 1 ? [...needs][0]! : text;
}

export async function prepareDirectoryRequest(raw: string, locale: Locale, hasPlaceFilter: boolean, selectedSlug?: string) {
  const input = raw.trim().replace(/\s+/g, " ").slice(0, 500);
  // Exclusions must never turn into positive city filters, even if the
  // excluded city is the last word and the provider is unavailable.
  const positive = input.replace(/(?:^|[\s,])(?:not|except|excluding|не|крім|окрім)\s+(?:(?:in|near|у|в|біля)\s+)?([^,;!?.]+)/giu,
    (clause, name: string) => {
      const parsed = splitDirectoryQuery(cities, name);
      return parsed.location && !parsed.query ? " " : clause;
    }).trim().replace(/[,;]+\s*$/, "");
  const parsed = splitDirectoryQuery(cities, positive);
  const referenceCity = selectedSlug ?? (parsed.location && "city" in parsed.location ? parsed.location.city : undefined);
  const intent = input && /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(input) ? await understandRequest(input, locale, categories, referenceCity) : null;
  // Interpret the whole question first. The lexical path is an offline fallback.
  const kind = intent ? intent.visit?.kind : localDiscovery(positive);
  const broad = kind && generalDiscovery(parsed.query, kind);
  const possiblePlace = !broad && !parsed.location && !intent && !hasPlaceFilter ? extractPlace(positive) : undefined;
  const place = intent?.place && positive.toLowerCase().includes(intent.place.toLowerCase()) ? intent.place : possiblePlace?.place;
  let location: DirectoryLocation | undefined = parsed.location;
  let unknownPlace: string | undefined;
  let term = parsed.query;
  if (place && !location && /^[\p{L}\p{M} .’',-]{2,80}$/u.test(place)) {
    const index = positive.toLowerCase().lastIndexOf(place.toLowerCase());
    if (index >= 0) {
      term = possiblePlace?.term ??
        (positive.slice(0, index).replace(/(?:^|\s)(?:in|near|around|у|в|біля|поблизу)\s*$/iu, "") + " " +
        positive.slice(index + place.length)).trim().replace(/[,?:!]+$/, "");
      location = splitDirectoryQuery(cities, place).location;
      if (!location && !hasPlaceFilter) {
        const found = await geocodePlace(place);
        if (found) {
          location = { near: place, lat: String(found.latitude), lng: String(found.longitude) };
        } else {
          unknownPlace = place;
        }
      }
    }
  }
  const subject = symbolicService(searchSubject(term));
  const service = subject && !/[\p{L}\p{N}]/u.test(subject) ? intent?.need || subject : subject;
  // A city by itself is a valid browse request. An unintelligible query is not.
  const needsClarification = Boolean(input && (!redact(input) || (!service && !location) ||
    (service && !/[\p{L}\p{N}]/u.test(service)) ||
    /^(?:hey|hi|hello|i am looking for|i need|can anyone help|can someone help|help|привіт|потріб(?:но|ен|на|ні)|хелп|поможіть|підкажіть|допоможіть|підкажіть будь ласка|будь хто взагалі|шукаю|де|хто|хто може допомогти|хтось може допомогти|будь ласка)[.?!]*$/iu.test(service)));
  return {
    kind,
    query: needsClarification ? input : service,
    needsClarification,
    location: hasPlaceFilter ? undefined : location,
    unknownPlace,
    intent,
  };
}
