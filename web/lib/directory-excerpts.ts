import type { Business } from "@/lib/types";
import { normalizeLocationInput } from "@/lib/location";

export type ListingQuery = {
  focus: string[];
  terms: string[];
  providers: string[];
};

export function listingFacts(business: Business) {
  return [
    business.name, business.category, business.description,
    ...(business.contentItems ?? [])
      .filter((item) => item.status === "published" && !(item.type === "product" && item.isAvailable === false))
      .flatMap((item) => [item.title, item.description]),
    business.longDescription,
  ].filter((part): part is string => Boolean(part?.trim()));
}

function phrases(values: string[]) {
  return [...new Set(values.map(normalizeLocationInput).filter(term => term.length >= 2))];
}

// A provider category alone cannot verify a specific constraint.
const requirements = [
  /(?:^|\s)(?:marine|boats?|watercraft|човн[\p{L}]*|катер[\p{L}]*)(?![\p{L}])/iu,
  /gluten[ -]?free|без глютену|безглютен[\p{L}]*/iu,
  /nut[ -]?free|no nuts|without nuts|без горіхів/iu,
  /dairy[ -]?free|без молока|без молочних продуктів/iu,
  /lactose[ -]?free|без лактози|безлактоз[\p{L}]*/iu,
  /(?:lawyers?|barristers?|attorneys?|law firm|юрист(?:и|ів|а|ка|ку|ом)?|адвокат(?:и|ів|а|ка|ку|ом)?)(?![\p{L}])/iu,
  /vegan|веган[\p{L}]*/iu,
  /passport photos?|passport pictures?|(?:фото|фотографії) (?:на|для) паспорт(?:а|у)?/iu,
  /(?:data|file|hard drive) recovery|відновлення даних|відновити файли|відновлення файлів/iu,
  /(?:surprise )?proposal (?:photo|shoot)|фотосесія освідчення|зйомка освідчення/iu,
  /french manicure|френч/iu,
  /kitchen (?:hood|extractor)|range hood|витяжк[\p{L}]*/iu,
  /24\s*\/\s*7|цілодобово|круглосуточно|open all night/iu,
  /in[ -]person|on[ -]site|offline|not online|не онлайн|офлайн|з виїздом/iu,
];

// A static profile cannot confirm a time slot or current stock.
const liveAvailability = /(?:^|\s)(?:in stock|available now|в наявності|є в наявності|today|tonight|right now|open now|last minute|same day|сьогодні|зараз|на сьогодні|прямо зараз|завтра|на завтра|терміново|\d{1,2}(?::\d{2})?\s*(?:am|pm))(?:$|[\s,.?!])/iu;

// Keep the requested language as a literal requirement when a visitor
// names one. A listing written in Ukrainian alone does not prove fluency.
const languageRequest = /(?:speaks?|speaking|fluent in|service in|розмовляє|говорить|володіє)\s+([\p{L}-]{3,36})/iu;

export function requestedRequirements(text: string) {
  const positive = text.replace(/(?:^|\s)(?:not|except|excluding|не|крім|окрім)(?: an?)? (?!online|онлайн)[\p{L}-]+/giu, " ");
  const requested = requirements.filter(pattern => pattern.test(positive));
  if (liveAvailability.test(text)) requested.push(liveAvailability);
  const language = languageRequest.exec(positive)?.[1];
  if (language && !/^(?:with|the|your|about|my|мій|про|наш)$/iu.test(language)) {
    requested.push(new RegExp('(?:^|[^\\p{L}])' + language + '(?![\\p{L}])', "iu"));
  }
  return requested;
}

export function confirmsRequirements(text: string, requested: RegExp[]) {
  return requested.every(pattern => {
    if (pattern === liveAvailability) return false;
    const match = pattern.exec(text);
    if (!match) return false;
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + match[0].length);
    return !/(?:^|\s)(?:not|no|never|without|не|немає|не робимо|не пропонуємо|do not offer|don[’\x27]t offer)\s*$/iu.test(before)
      && !/^\s*(?:unavailable|not available|не робимо|недоступн|немає)/iu.test(after);
  });
}

export function listingQuery(query: string, intent: ListingQuery): ListingQuery {
  return {
    focus: phrases(intent.focus),
    terms: phrases([query, ...intent.terms]),
    providers: phrases(intent.providers),
  };
}

export function containsTerm(normalized: string, terms: string[]) {
  return terms.some(term => (" " + normalized + " ").includes(" " + term + " "));
}

// Provider descriptions may insert qualifiers, e.g. "European and International Delicatessen".
export function supportsProvider(normalized: string, terms: string[]) {
  const words = new Set(normalized.split(" "));
  return terms.some(term => term.split(" ").every(word => words.has(word)));
}

// Keep entire short facts. Overlap long passages so a phrase at a cut still has context.
function passages(fact: string) {
  const pieces: string[] = [];
  let start = 0;
  while (start < fact.length) {
    let end = start + 240;
    if (end < fact.length) {
      const space = fact.lastIndexOf(" ", end);
      if (space > start + 180) end = space;
    }
    pieces.push(fact.slice(start, end).trim());
    if (end >= fact.length) break;
    const next = fact.indexOf(" ", end - 90);
    start = next < 0 || next >= end ? end - 80 : next + 1;
  }
  return pieces;
}

// Score the whole public profile locally. Only send the best passages to Gemini.
export function relevantExcerpts(business: Business, query: ListingQuery, redact: (value: string) => string) {
  const facts = [...new Set(listingFacts(business).map(redact).filter(Boolean))];
  const identity = [...new Set([business.name, business.category].map(redact).filter(Boolean))];
  const ranked = facts.filter(fact => !identity.includes(fact)).flatMap(passages).map(text => {
    const normalized = normalizeLocationInput(text);
    const hits = query.terms.filter(term => containsTerm(normalized, [term])).length;
    const score = (containsTerm(normalized, query.focus) ? 100 : 0) + hits * 5 +
      (supportsProvider(normalized, query.providers) ? 2 : 0);
    return { text, score };
  }).sort((a, b) => b.score - a.score);

  const snippets = identity.map(value => value.slice(0, 90));
  let remaining = 740 - snippets.join(" · ").length;
  for (const { text } of ranked) {
    if (remaining < 4) break;
    if (!text || snippets.some(s => s.includes(text))) continue;
    if (text.length + 3 > remaining) continue;
    snippets.push(text);
    remaining -= text.length + 3;
  }
  return snippets;
}
