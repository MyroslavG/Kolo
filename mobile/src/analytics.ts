import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  AnalyticsContactType,
  AnalyticsEventType,
} from "./analytics-taxonomy";
import {
  ANALYTICS_ALL_CATEGORY,
  ANALYTICS_ALL_LOCATION,
  normalizeAnalyticsCategorySlug,
  normalizeAnalyticsCity,
} from "./analytics-normalization";
import {
  getAttributionCity,
  getMobileAcquisitionAttribution,
  getMobileAcquisitionMetadata,
  type MobileAcquisitionAttribution,
} from "./acquisition";
import { isSupabaseConfigured, supabase } from "./supabase";
import type { Business, BusinessContentItem } from "./types";

type TrackMobileAnalyticsEventInput = {
  business?: Business;
  businessId?: string;
  businessName?: string;
  businessSlug?: string;
  categorySlug?: string;
  city?: string;
  contactType?: AnalyticsContactType;
  contentItem?: BusinessContentItem;
  eventType: AnalyticsEventType;
  metadata?: Record<string, unknown>;
  searchQuery?: string;
  userId?: string;
};

const anonymousIdKey = "kolo-anonymous-id";
const sessionIdKey = "kolo-analytics-session-id";
const syncedAttributionKeys = new Set<string>();

export async function trackMobileAnalyticsEvent({
  business,
  businessId,
  businessName,
  businessSlug,
  categorySlug,
  city,
  contactType,
  contentItem,
  eventType,
  metadata,
  searchQuery,
  userId,
}: TrackMobileAnalyticsEventInput) {
  if (!isSupabaseConfigured) {
    return;
  }

  try {
    const attribution = await getMobileAcquisitionAttribution();
    const attributionCity = getAttributionCity(city ?? business?.city);
    const rawCategorySlug = categorySlug ?? business?.categorySlug ?? null;
    const rawCity = city ?? business?.city ?? null;
    const hasSearchContext =
      eventType === "search" ||
      eventType === "search_zero_results" ||
      eventType === "search_feedback";
    const normalizedCategorySlug = normalizeAnalyticsCategorySlug(
      rawCategorySlug,
      hasSearchContext ? ANALYTICS_ALL_CATEGORY : null,
    );
    const normalizedCity = normalizeAnalyticsCity(
      rawCity,
      hasSearchContext ? ANALYTICS_ALL_LOCATION : null,
    );

    await supabase.from("analytics_events").insert({
      anonymous_id: await getOrCreateStoredId(anonymousIdKey, "anon"),
      business_id: businessId ?? business?.id ?? null,
      business_name: businessName ?? business?.name ?? null,
      business_slug: businessSlug ?? business?.slug ?? null,
      category_slug: normalizedCategorySlug,
      city: normalizedCity,
      contact_type: contactType ?? null,
      content_item_id: contentItem?.id ?? null,
      content_type: contentItem?.type ?? null,
      event_type: eventType,
      metadata: removeUndefinedValues({
        ...getMobileAcquisitionMetadata(attribution, attributionCity),
        ...metadata,
      }),
      platform: "mobile",
      search_query: searchQuery ?? null,
      session_id: await getOrCreateStoredId(sessionIdKey, "session"),
      user_id: userId ?? null,
    });

    if (userId) {
      void syncUserAttribution({
        attribution,
        city: attributionCity,
        userId,
      });
    }
  } catch (error) {
    console.error("[kolo:mobile-analytics]", error);
  }
}

async function syncUserAttribution({
  attribution,
  city,
  userId,
}: {
  attribution: MobileAcquisitionAttribution;
  city?: string;
  userId: string;
}) {
  const syncKey = `${userId}:${city ?? "first-touch"}`;

  if (syncedAttributionKeys.has(syncKey)) {
    return;
  }

  syncedAttributionKeys.add(syncKey);

  try {
    await supabase.from("user_acquisition_attribution").upsert(
      {
        campaign: attribution.campaign ?? null,
        city: attribution.city ?? city ?? null,
        content: attribution.content ?? null,
        landing_path: attribution.landingPath ?? null,
        medium: attribution.medium ?? null,
        partner: attribution.partner ?? null,
        platform: "mobile",
        referrer_domain: null,
        source: attribution.source,
        term: attribution.term ?? null,
        user_id: userId,
      },
      { ignoreDuplicates: true, onConflict: "user_id" },
    );

    if (city && !attribution.city) {
      await supabase
        .from("user_acquisition_attribution")
        .update({ city })
        .eq("user_id", userId)
        .is("city", null);
    }
  } catch (error) {
    syncedAttributionKeys.delete(syncKey);
    console.error("[kolo:mobile-acquisition]", error);
  }
}

async function getOrCreateStoredId(key: string, prefix: string) {
  const existingValue = await AsyncStorage.getItem(key);

  if (existingValue) {
    return existingValue;
  }

  const nextValue = `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
  await AsyncStorage.setItem(key, nextValue);

  return nextValue;
}

function removeUndefinedValues(values: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  );
}
