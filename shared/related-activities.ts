type ActivityListing = {
  id: string;
  name: string;
  description: string;
  longDescription?: string;
  contentItems?: { type: string; status: string; isAvailable?: boolean; title: string; description: string }[];
};

// A bare equipment name may also be a request for an experience. More specific
// searches (buying, repairs, lessons, etc.) keep their normal requirements.
const broadParachute = /^(?:парашут(?:и)?|парашют(?:ы)?|parachutes?)[.!?]*$/iu;
const requestedActivity = /(?:parachut|skydiv|парашут|парашют|скайдайв)/iu;
const nearbyActivity = /(?:\bparagliding\b|параплан[\p{L}]*)/iu;
const unavailable = /(?:\b(?:not|no|without|discontinued|unavailable|closed|ceased|stopped)\b|(?:^|\s)(?:не|без|немає|більше не)\s)/iu;

function alternativeEvidence(profile: ActivityListing) {
  const facts = [
    profile.description, profile.longDescription, profile.name,
    ...(profile.contentItems ?? [])
      .filter(item => item.status === "published" && (item.type !== "product" || item.isAvailable !== false))
      .flatMap(item => [item.title, item.description]),
  ].filter((fact): fact is string => Boolean(fact));
  if (facts.some(fact => requestedActivity.test(fact))) return;
  const passages = facts.flatMap(fact => fact.split(/[.!?\n]+/u).map(part => part.trim()));
  if (passages.some(passage => nearbyActivity.test(passage) && unavailable.test(passage))) return;
  return passages.find(passage => passage.length <= 180 && nearbyActivity.test(passage));
}

export function withRelatedActivities<T extends ActivityListing>(
  query: string, eligible: T[], ranked: { businesses: T[]; suggestions: T[] },
  cardWithEvidence: (business: T, evidence: string) => T,
) {
  if (!broadParachute.test(query.trim())) return ranked;
  const alternatives = new Map<string, T>();
  for (const business of eligible) {
    const evidence = alternativeEvidence(business);
    if (evidence) alternatives.set(business.id, cardWithEvidence(business, evidence));
  }
  if (!alternatives.size) return ranked;
  const businesses = ranked.businesses.filter(business => !alternatives.has(business.id));
  if (businesses.length) return { businesses, suggestions: [] };
  const suggestions = new Map(ranked.suggestions.map(business => [business.id, business]));
  for (const [id, card] of alternatives) suggestions.set(id, card);
  return { businesses, suggestions: Array.from(suggestions.values()).slice(0, 3) };
}

export function isBroadParachuteSearch(query: string) {
  return broadParachute.test(query.trim());
}
