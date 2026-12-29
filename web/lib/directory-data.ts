import { isBroadParachuteSearch, withRelatedActivities } from "../../shared/related-activities";
import { discoveryReason, generalDiscovery, outingDates, type LocalDiscovery } from "@/lib/local-discovery";
import { categories, cities } from "@/lib/data";
import {
  getDistanceInKm,
  normalizeLocationInput,
  resolveCityFromLocationInput,
  resolveLocationCoordinates,
  type Coordinates,
} from "@/lib/location";
import { rankBusinesses } from "@/lib/business-ranking";
import { getSearchIntentWithQueryRules } from "@/lib/search-query-rules";
import type { SearchIntent } from "@/lib/search-aliases";
import { confirmsRequirements, containsTerm, listingFacts, listingQuery, relevantExcerpts, requestedRequirements, supportsProvider } from "@/lib/directory-excerpts";
import { redact, selectListings, type DirectoryIntent } from "@/lib/directory-ai";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import type {
  Business,
  BusinessContentItem,
  BusinessRankingSignals,
} from "@/lib/types";

type PublishedBusiness = Database["public"]["Tables"]["businesses"]["Row"];
type BusinessContentRow =
  Database["public"]["Tables"]["business_content_items"]["Row"];
type BusinessContentSignalRow = Pick<
  BusinessContentRow,
  "content_type" | "created_at" | "registration_id" | "starts_at" | "updated_at"
>;
type SavedBusinessRow =
  Database["public"]["Tables"]["saved_businesses"]["Row"];
type PublicBusinessOwner =
  Database["public"]["Functions"]["get_public_business_owners"]["Returns"][number];

type SearchDirectoryBusinessesOptions = {
  query?: string;
  citySlug?: string;
  categorySlug?: string;
  coordinates?: Coordinates;
  localOnly?: boolean;
  radiusInKm?: number;
  currentUserId?: string;
};

type GetDirectoryBusinessesOptions = {
  contentItemsLimit?: number;
  includeContentItems?: boolean;
};

type SearchRelevanceMatch = {
  business_id: string;
  match_reason: NonNullable<Business["searchMatch"]>["reason"];
  relevance_score: number;
};

export async function getDirectoryBusinesses(
  currentUserId?: string,
  options: GetDirectoryBusinessesOptions = {},
) {
  return getPublishedBusinesses({
    contentItemsLimit: options.contentItemsLimit,
    currentUserId,
    includeContentItems: options.includeContentItems ?? true,
  });
}

export async function getDirectoryBusiness(slug: string, currentUserId?: string) {
  if (!slug) return undefined;
  const [business] = await getPublishedBusinesses({ slug, currentUserId });
  return business;
}

export async function getDirectoryBusinessesByCityAndCategory(
  citySlug: string,
  categorySlug: string,
  currentUserId?: string,
  localOnly = false,
  includeContentItems = false,
) {
  const directoryBusinesses = await getDirectoryBusinesses(currentUserId, {
    includeContentItems,
  });

  return directoryBusinesses.filter(
    (business) =>
      (business.citySlug === citySlug ||
        (!localOnly && business.servesAllCanada)) &&
      business.categorySlug === categorySlug,
  );
}

export async function getRelatedDirectoryBusinesses(
  business: Business,
  limit = 3,
) {
  const directoryBusinesses = await getDirectoryBusinesses(undefined, {
    includeContentItems: false,
  });

  return directoryBusinesses
    .filter(
      (candidate) =>
        candidate.slug !== business.slug &&
        (candidate.citySlug === business.citySlug ||
          candidate.servesAllCanada ||
          candidate.categorySlug === business.categorySlug),
    )
    .slice(0, limit);
}

export async function searchDirectoryBusinesses(options: SearchDirectoryBusinessesOptions) {
  return (await searchDirectory(options)).businesses;
}

export async function searchDirectory({
  discovery,
  intent,
  placeLabel,
  query,
  citySlug,
  categorySlug,
  coordinates,
  localOnly = false,
  radiusInKm = 75,
  currentUserId,
}: SearchDirectoryBusinessesOptions & { discovery?: LocalDiscovery; intent?: DirectoryIntent | null; placeLabel?: string }) {
  const hasContentSearch = Boolean(discovery || query?.trim());
  const searchIntent = await getSearchIntentWithQueryRules(discovery ? undefined : query);
  if (intent && !discovery) {
    searchIntent.expandedTerms = [...new Set([...searchIntent.expandedTerms, ...intent.focus, intent.need, ...intent.terms])];
    searchIntent.inferredCategorySlugs = [...new Set([...searchIntent.inferredCategorySlugs, ...intent.categories])];
  }
  const selectedCity = citySlug ? cities.find((city) => city.slug === citySlug) : undefined;
  const [directoryBusinesses, relevanceMatches] = await Promise.all([
    getDirectoryBusinesses(currentUserId, {
      includeContentItems: hasContentSearch,
    }),
    fetchSearchRelevanceMatches({
      categorySlug,
      city: selectedCity?.name,
      localOnly,
      query: searchIntent.normalizedQuery,
      searchIntent,
    }),
  ]);
  // A local business can also serve customers nationwide. Only mark listings
  // that needed nationwide coverage to get past this search's location filter.
  const hasPlace = Boolean(citySlug || coordinates || placeLabel);
  const locationPriority = (business: Business) =>
    Number(Boolean(hasPlace ? business.nationwideFallback : business.servesAllCanada));
  const filteredBusinesses = directoryBusinesses.flatMap((business): Business[] => {
    if (categorySlug && business.categorySlug !== categorySlug) return [];
    if (!hasPlace) {
      return localOnly && business.servesAllCanada ? [] : [business];
    }

    const samePlace = Boolean(placeLabel && normalizeLocationInput(business.city) === normalizeLocationInput(placeLabel));
    if (coordinates) {
      const location = resolveLocationCoordinates(cities, business.city || business.neighborhood);
      const distance = samePlace ? 0 : location
        ? Math.round(getDistanceInKm(coordinates, location.coordinates))
        : undefined;
      if (distance !== undefined && distance <= radiusInKm) {
        return [{ ...business, distanceInKm: distance }];
      }
    } else if (citySlug ? business.citySlug === citySlug : samePlace) {
      return [business];
    }

    return !localOnly && business.servesAllCanada ? [{ ...business, nationwideFallback: true }] : [];
  });
  function withAlternatives(businesses: Business[], suggestions: Business[]) {
    const ranked = { businesses, suggestions };
    if (!isBroadParachuteSearch(query ?? "")) return ranked;
    return withRelatedActivities<Business>(query ?? "", filteredBusinesses.filter(b => !b.nationwideFallback),
      ranked, (business, evidence) => ({
        ...stripListingSignals(business), searchMatch: { reason: "description", score: 0, evidence: redact(evidence) },
      }));
  }
  if (discovery) {
    const now = Date.now();
    const ranges = new Map<string, ReturnType<typeof outingDates>>();
    const candidates = rankBusinesses(filteredBusinesses, { citySlug, categorySlug });
    const matches: Business[] = [];
    const suggestions: Business[] = [];
    const keywordVenues: Business[] = [];
    const upcoming = new Map<string, string>();
    const relevance = intent?.visit ? listingQuery(query ?? "", intent) : null;
    const ranked = candidates.flatMap(business => {
      if (!ranges.has(business.citySlug)) {
        ranges.set(business.citySlug, intent?.visit?.dates ?? outingDates(query ?? "", business.citySlug, now));
      }
      const dates = ranges.get(business.citySlug);
      const reason = discoveryReason(business, discovery, now, dates);
      if (dates && reason) upcoming.set(business.id, reason);
      const venue = reason || discoveryReason({ ...business, contentItems: [] }, discovery, now);
      if (venue) {
        const card = stripListingSignals(business);
        card.searchMatch = { reason: "description", score: 0, evidence: redact(venue).slice(0, 180) };
        if (reason) keywordVenues.push(card);
        else if (suggestions.length < 3 &&
            (business.ownerId || business.phone || business.website || business.instagram)) suggestions.push(card);
      }
      if (!relevance || !intent || business.nationwideFallback) return [];
      // Retrieve by the activity inferred from the situation. This lets a studio,
      // bookshop or unusual host compete without a hand-written venue rule.
      const facts = listingFacts(business).map(normalizeLocationInput);
      const item = facts.some(fact => containsTerm(fact, relevance.focus));
      const topic = facts.some(fact => containsTerm(fact, relevance.terms) || supportsProvider(fact, relevance.providers));
      const category = intent.categories.includes(business.categorySlug);
      if (!venue && !item && !topic && !category) return [];
      const score = (dates && reason ? 12 : 0) + (item ? 6 : 0) + (topic ? 4 : 0) + (venue ? 2 : 0) + Number(category);
      return [{ business, score }];
    });

    if (!intent?.visit || !relevance) {
      return withAlternatives(keywordVenues, keywordVenues.length ? [] : suggestions);
    }
    const shortlist = ranked.sort((a, b) => b.score - a.score).slice(0, 30).map(row => row.business);
    const selected = await selectListings(query ?? "", shortlist, relevance, true, {
      ...intent.visit,
      dates: intent.visit.dates ?? outingDates(query ?? "", shortlist[0]?.citySlug ?? "", now),
    }, upcoming);
    if (selected === null) {
      // Keep specific requests out of a general venue list on provider failure.
      const fallback = intent.visit.preference ? [] : keywordVenues;
      return withAlternatives(fallback, fallback.length || intent.visit.preference ? [] : suggestions);
    }
    const leads: Business[] = [];
    for (const { business, evidence, kind } of selected) {
      const card = stripListingSignals(business);
      const scheduled = upcoming.get(business.id);
      card.searchMatch = { reason: "description", score: 0, evidence: scheduled && kind === "direct"
        ? redact(scheduled).slice(0, 180) : evidence };
      (kind === "direct" ? matches : leads).push(card);
    }
    // Broad questions have no additional constraints for the model to verify.
    // Preserve profile-backed venues and dated events even if the model omitted them.
    if (generalDiscovery(query ?? "", discovery)) {
      const seen = new Set(matches.map(card => card.id));
      for (const venue of keywordVenues) {
        if (!seen.has(venue.id)) {
          matches.push(venue);
          seen.add(venue.id);
        }
      }
      return withAlternatives(matches, leads.filter(card => !seen.has(card.id)));
    }
    return withAlternatives(matches, leads);
  }
  if (!searchIntent.normalizedQuery) {
    return {
      businesses: rankBusinesses(filteredBusinesses, { citySlug, categorySlug }).map(stripListingSignals),
      suggestions: [] as Business[],
    };
  }

  // Include profile and published service evidence even if the RPC hit its limit
  // before the distance filter. The model can only choose from this filtered set.
  const byId = new Map((relevanceMatches ?? []).map((row) => [row.business_id, row]));
  const terms = [...new Set(searchIntent.expandedTerms.map(normalizeLocationInput))]
    .filter((term) => term.length >= 2).slice(0, 48);
  const inferred = new Set(searchIntent.inferredCategorySlugs);
  const relevance = intent ? listingQuery(query ?? "", intent) : null;
  const candidates = filteredBusinesses.flatMap((business) => {
    const row = byId.get(business.id);
    const exact = normalizeLocationInput(business.name) === normalizeLocationInput(query ?? "");
    const facts = listingFacts(business).map(normalizeLocationInput);
    const specific = relevance && facts.some(fact => containsTerm(fact, relevance.focus));
    const related = relevance && facts.some(fact => supportsProvider(fact, relevance.providers));
    const service = [...facts, normalizeLocationInput(business.keywords ?? "")]
      .some(fact => containsTerm(fact, terms));
    const category = inferred.has(business.categorySlug);
    // A weak partial SQL match alone is unreliable for conversational searches.
    if (!specific && !related && !service && !category && !exact && (!row || terms.length > 1 && row.match_reason !== "name")) return [];
    const nameMatch = containsTerm(normalizeLocationInput(business.name), terms);
    // A specific service in a late listing must survive the 30-profile shortlist.
    const strength = exact ? 7 : specific ? 6 : nameMatch ? 5 : service ? 4 : related ? 3 : category ? 2 : 1;
    const score = row?.relevance_score ?? 0;
    const reason = row?.match_reason ?? (exact ? "name" : category ? "category" : "description");
    const listing = { ...business, searchMatch: { reason, score } };
    return [{ listing, strength, score }];
  });
  candidates.sort((a, b) =>
    b.strength - a.strength ||
    locationPriority(a.listing) - locationPriority(b.listing) ||
    (a.listing.distanceInKm ?? Infinity) - (b.listing.distanceInKm ?? Infinity) ||
    b.score - a.score,
  );
  const ordered = candidates.map(({ listing }) => listing);
  let askOnly = false;
  if (intent && relevance) {
    // Give the model room to find a service described in different words.
    const retrieved = new Set(ordered.map((business) => business.id));
    const shortlist: Business[] = ordered.slice(0, 30);
    for (const business of filteredBusinesses) {
      if (shortlist.length >= 30) break;
      if (!retrieved.has(business.id)) shortlist.push(business);
    }
    const selected = await selectListings(query ?? "", shortlist, relevance, hasPlace);
    if (selected !== null) {
      const matches: Business[] = [];
      const suggestions: Business[] = [];
      for (const { business, evidence, kind } of selected) {
        const card = stripListingSignals(business);
        card.searchMatch = { ...(card.searchMatch ?? { reason: "description", score: 0 }), evidence };
        (kind === "direct" ? matches : suggestions).push(card);
      }
      if (matches.length || suggestions.length) return withAlternatives(matches, suggestions);
      // Never promote an empty model selection to direct matches. A public
      // provider phrase can still support a contact for an unverified detail.
      askOnly = true;
    }
  }

  // During a timeout, only show direct results when public text supports
  // the request. Keep a few related providers as contacts for unverified details.
  const requirements = requestedRequirements(query ?? "");
  const positives = relevance?.focus.length ? relevance.focus : relevance?.terms ?? terms;
  const lexical = relevance ?? { focus: [], terms, providers: [] };
  const matches: Business[] = [];
  const suggestions: Business[] = [];
  for (const business of ordered) {
    const facts = relevantExcerpts(business, lexical, redact);
    const evidence = !askOnly && facts.find(text => containsTerm(normalizeLocationInput(text), positives)
      && confirmsRequirements(text, requirements));
    const canAsk = !business.nationwideFallback &&
      (business.ownerId || business.phone || business.website || business.instagram);
    const lead = !evidence && canAsk
      ? facts.find(text => {
          const normalized = normalizeLocationInput(text);
          if (normalized === normalizeLocationInput(business.category)) return false;
          // With no model response, only a close service term can justify a lead.
          // For a valid empty response respect the provider list, including [].
          if (relevance) return supportsProvider(normalized, relevance.providers);
          return requirements.length > 0 && containsTerm(normalized, terms);
        })
      : undefined;
    if (!evidence && !lead) continue;
    const card = stripListingSignals(business);
    card.searchMatch = { ...(card.searchMatch ?? { reason: "description", score: 0 }), evidence: evidence || lead };
    if (evidence) matches.push(card);
    else if (suggestions.length < 3) suggestions.push(card);
    if (askOnly && suggestions.length === 3) break;
  }
  return withAlternatives(matches, matches.length ? [] : suggestions);
}

async function fetchSearchRelevanceMatches({
  categorySlug,
  city,
  localOnly,
  query,
  searchIntent,
}: {
  categorySlug?: string;
  city?: string;
  localOnly: boolean;
  query: string;
  searchIntent: SearchIntent;
}): Promise<SearchRelevanceMatch[] | null> {
  if (!query || !isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_published_businesses", {
    p_category_filter: categorySlug ?? null,
    p_city_filter: city ?? null,
    p_expanded_terms: searchIntent.expandedTerms,
    p_inferred_category_slugs: searchIntent.inferredCategorySlugs,
    p_limit: 100,
    p_local_only: localOnly,
    p_query: query,
  });

  if (error || !data) {
    if (error) {
      console.error("[kolo:web-search-relevance]", error);
    }

    return null;
  }

  return data as SearchRelevanceMatch[];
}

export async function getSavedDirectoryBusinesses(currentUserId: string) {
  const businesses = await getPublishedBusinesses({
    currentUserId,
    includeContentItems: false,
  });

  return businesses.filter((business) => business.isSaved);
}

async function getPublishedBusinesses({
  contentItemsLimit,
  currentUserId,
  includeContentItems = true,
  slug,
}: {
  contentItemsLimit?: number;
  currentUserId?: string;
  includeContentItems?: boolean;
  slug?: string;
} = {}): Promise<Business[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const published = supabase
    .from("businesses")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });
  const { data, error } = await (slug
    ? published.eq("slug", slug).limit(1)
    : published);

  if (error || !data?.length) {
    return [];
  }

  const ownerIds = Array.from(
    new Set(
      data
        .map((row) => row.owner_id)
        .filter((ownerId): ownerId is string => Boolean(ownerId)),
    ),
  );
  const ownersById = new Map<string, PublicBusinessOwner>();
  const registrationIds = data
    .map((row) => row.registration_id)
    .filter((registrationId): registrationId is string =>
      Boolean(registrationId),
    );
  const [
    contentItemsByRegistrationId,
    rankingSignalsByRegistrationId,
    savedBusinessIds,
    followerCountsByBusinessId,
    ownerResult,
  ] = await Promise.all([
    includeContentItems
      ? getPublishedBusinessContentItems(registrationIds, contentItemsLimit)
      : new Map<string, BusinessContentItem[]>(),
    getPublishedBusinessContentSignals(registrationIds),
    currentUserId ? getSavedBusinessIds(currentUserId) : new Set<string>(),
    getBusinessFollowerCounts(data.map((row) => row.id)),
    ownerIds.length
      ? supabase.rpc("get_public_business_owners", { owner_ids: ownerIds })
      : null,
  ]);

  if (ownerResult && !ownerResult.error && ownerResult.data) {
    for (const owner of ownerResult.data) {
      ownersById.set(owner.owner_id, owner);
    }
  }

  return data.map((row) =>
    mapPublishedBusiness(
      row,
      row.owner_id ? ownersById.get(row.owner_id) : undefined,
      row.registration_id
        ? contentItemsByRegistrationId.get(row.registration_id)
        : undefined,
      savedBusinessIds.has(row.id),
      row.registration_id
        ? rankingSignalsByRegistrationId.get(row.registration_id)
        : undefined,
      followerCountsByBusinessId.get(row.id) ?? 0,
    ),
  );
}

async function getSavedBusinessIds(currentUserId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_businesses")
    .select("business_id")
    .eq("user_id", currentUserId);

  if (error || !data) {
    return new Set<string>();
  }

  return new Set((data as SavedBusinessRow[]).map((row) => row.business_id));
}

async function getBusinessFollowerCounts(businessIds: string[]) {
  const followerCountsByBusinessId = new Map<string, number>();

  if (businessIds.length === 0) {
    return followerCountsByBusinessId;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_business_follower_counts", {
    business_ids: businessIds,
  });

  if (error || !data) {
    return followerCountsByBusinessId;
  }

  for (const row of data) {
    followerCountsByBusinessId.set(row.business_id, row.follower_count);
  }

  return followerCountsByBusinessId;
}

async function getPublishedBusinessContentItems(
  registrationIds: string[],
  limit?: number,
) {
  const itemsByRegistrationId = new Map<string, BusinessContentItem[]>();
  const now = Date.now();

  if (registrationIds.length === 0) {
    return itemsByRegistrationId;
  }

  const supabase = await createClient();
  let query = supabase
    .from("business_content_items")
    .select("*")
    .in("registration_id", registrationIds)
    .eq("status", "published")
    .or(getPublicContentVisibilityFilter())
    .order("created_at", { ascending: false });

  if (typeof limit === "number" && Number.isFinite(limit) && limit > 0) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error || !data) {
    return itemsByRegistrationId;
  }

  for (const row of data as BusinessContentRow[]) {
    if (!isPublicBusinessContentRowVisible(row, now)) {
      continue;
    }

    const items = itemsByRegistrationId.get(row.registration_id) ?? [];
    items.push(mapBusinessContentItem(row));
    itemsByRegistrationId.set(row.registration_id, items);
  }

  return itemsByRegistrationId;
}

async function getPublishedBusinessContentSignals(registrationIds: string[]) {
  const signalsByRegistrationId = new Map<string, BusinessRankingSignals>();

  if (registrationIds.length === 0) {
    return signalsByRegistrationId;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_content_items")
    .select("registration_id, content_type, starts_at, created_at, updated_at")
    .in("registration_id", registrationIds)
    .eq("status", "published")
    .or(getPublicContentVisibilityFilter());

  if (error || !data) {
    return signalsByRegistrationId;
  }

  const now = Date.now();

  for (const row of data as BusinessContentSignalRow[]) {
    if (!isPublicBusinessContentRowVisible(row, now)) {
      continue;
    }

    const signals = signalsByRegistrationId.get(row.registration_id) ?? {
      contentCount: 0,
      eventCount: 0,
      productCount: 0,
      serviceCount: 0,
      upcomingEventCount: 0,
    };

    signals.contentCount += 1;

    if (row.content_type === "service") {
      signals.serviceCount += 1;
    }

    if (row.content_type === "event") {
      signals.eventCount += 1;

      if (getTimestamp(row.starts_at) >= now) {
        signals.upcomingEventCount += 1;
      }
    }

    if (row.content_type === "product") {
      signals.productCount += 1;
    }

    signals.latestContentAt = getLatestDate([
      signals.latestContentAt,
      row.updated_at,
      row.created_at,
    ]);

    signalsByRegistrationId.set(row.registration_id, signals);
  }

  return signalsByRegistrationId;
}

function stripListingSignals(business: Business): Business {
  const businessWithoutListingSignals = { ...business };
  delete businessWithoutListingSignals.contentItems;
  delete businessWithoutListingSignals.rankingSignals;

  return businessWithoutListingSignals;
}

function getLatestDate(values: Array<string | undefined | null>) {
  const latestTimestamp = Math.max(0, ...values.map(getTimestamp));

  return latestTimestamp ? new Date(latestTimestamp).toISOString() : undefined;
}

function getPublicContentVisibilityFilter() {
  return `content_type.neq.event,starts_at.gte.${new Date().toISOString()}`;
}

function isPublicBusinessContentRowVisible(
  row: Pick<BusinessContentRow, "content_type" | "starts_at">,
  now: number,
) {
  return row.content_type !== "event" || getTimestamp(row.starts_at) >= now;
}

function getTimestamp(value: string | undefined | null) {
  if (!value) {
    return 0;
  }

  const timestamp = new Date(value).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function normalizeCategorySlug(value: string | null | undefined) {
  const normalizedSlug = value?.trim().toLowerCase();

  if (!normalizedSlug || normalizedSlug === "others") {
    return "other";
  }

  return normalizedSlug;
}

function getFallbackCategoryName(slug: string) {
  if (slug === "other") {
    return "Other";
  }

  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function mapPublishedBusiness(
  row: PublishedBusiness,
  owner?: PublicBusinessOwner,
  contentItems: BusinessContentItem[] = [],
  isSaved = false,
  rankingSignals?: BusinessRankingSignals,
  followerCount = 0,
): Business {
  const categorySlug = normalizeCategorySlug(row.category_slug);
  const category =
    categories.find((candidate) => candidate.slug === categorySlug) ?? {
      description: "",
      name: getFallbackCategoryName(categorySlug),
      slug: categorySlug,
    };
  const rawLocation = row.city.trim();
  const cityResolution = resolveCityFromLocationInput(cities, rawLocation);
  const businessName = row.name;
  const address = row.address ?? "";

  return {
    id: row.id,
    registrationId: row.registration_id ?? undefined,
    ownerId: row.owner_id ?? undefined,
    slug: row.slug,
    name: businessName,
    category: category.name,
    categorySlug,
    city: rawLocation || cityResolution?.city.name || "",
    citySlug: cityResolution?.city.slug ?? "",
    neighborhood: cityResolution?.kind === "nearby" ? rawLocation : "",
    servesAllCanada: row.serves_all_canada,
    description: row.description,
    keywords: row.keywords ?? "",
    longDescription: row.description,
    phone: row.phone ?? "",
    website: row.website ?? "",
    instagram: row.instagram ?? "",
    logoUrl: row.logo_url ?? "",
    ownerName: owner?.owner_name ?? "",
    ownerAvatarUrl: owner?.owner_avatar_url ?? "",
    address,
    languages: row.owner_id ? ["Ukrainian", "English"] : [],
    image: "",
    gallery: [],
    featured: false,
    followerCount,
    hours: "",
    isSaved,
    tags: [category.name, ...(row.keywords ? splitKeywords(row.keywords) : [])],
    contentItems,
    createdAt: row.created_at,
    rankingSignals,
    updatedAt: row.updated_at,
    verifiedAt: row.owner_id ? row.verified_at ?? undefined : undefined,
  };
}

function splitKeywords(value: string) {
  return value
    .split(/[,;\n]/)
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}

function mapBusinessContentItem(row: BusinessContentRow): BusinessContentItem {
  const imageUrls = getBusinessContentImageUrls(row);

  return {
    id: row.id,
    registrationId: row.registration_id,
    ownerId: row.owner_id,
    type: row.content_type,
    title: row.title,
    description: row.description,
    imageUrl: imageUrls[0],
    imageUrls,
    isAvailable: row.is_available,
    isFree: row.is_free,
    isOnline: row.is_online,
    price: row.price ?? undefined,
    startsAt: row.starts_at ?? undefined,
    location: row.location ?? undefined,
    linkUrl: row.link_url ?? undefined,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getBusinessContentImageUrls(
  row: Pick<BusinessContentRow, "image_url" | "image_urls">,
) {
  const imageUrls = Array.isArray(row.image_urls)
    ? row.image_urls.filter((url): url is string => typeof url === "string" && Boolean(url.trim()))
    : [];
  const coverImageUrl = row.image_url?.trim();

  if (coverImageUrl && !imageUrls.includes(coverImageUrl)) {
    return [coverImageUrl, ...imageUrls];
  }

  return imageUrls;
}
