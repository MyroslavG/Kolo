import "server-only";

import { categories, cities } from "@/lib/data";
import { understandRequest } from "@/lib/directory-ai";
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

function extractPlace(text: string) {
  const clean = text.trim().replace(/[?.!]+$/u, "");
  const suffix = clean.match(/^(.*?)\s+(?:in|near|around|у|в|біля|поблизу)\s+([\p{L}\p{M} .’'-]{2,65}(?:,\s*[a-z]{2})?)$/iu);
  if (!suffix || /^(?:my city|my area|me|моєму місті|канаді|canada)$/iu.test(suffix[2])) return;
  return { term: suffix[1], place: suffix[2].trim() };
}

export async function prepareDirectoryRequest(raw: string, locale: Locale, hasPlaceFilter: boolean) {
  const input = raw.trim().replace(/\s+/g, " ").slice(0, 500);
  const parsed = splitDirectoryQuery(cities, input);
  const intent = input ? await understandRequest(input, locale, categories) : null;
  const possiblePlace = !parsed.location && !intent ? extractPlace(input) : undefined;
  const place = intent?.place || possiblePlace?.place;
  let location: DirectoryLocation | undefined = parsed.location;
  let unknownPlace: string | undefined;
  let term = parsed.query;
  if (place && !location && /^[\p{L}\p{M} .’',-]{2,80}$/u.test(place)) {
    const index = input.toLowerCase().lastIndexOf(place.toLowerCase());
    if (index >= 0) {
      term = possiblePlace?.term ??
        (input.slice(0, index).replace(/(?:^|\s)(?:in|near|around|у|в|біля|поблизу)\s*$/iu, "") + " " +
        input.slice(index + place.length)).trim().replace(/[,?:!]+$/, "");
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
  return {
    query: searchSubject(term),
    location: hasPlaceFilter ? undefined : location,
    unknownPlace,
    intent,
  };
}
