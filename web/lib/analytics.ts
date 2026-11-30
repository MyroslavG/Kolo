"use client";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getAcquisitionMetadata,
  getAttributionCity,
  getWebAcquisitionAttribution,
  type AcquisitionAttribution,
} from "@/lib/acquisition";
import {
  ANALYTICS_ALL_CATEGORY,
  ANALYTICS_ALL_LOCATION,
  normalizeAnalyticsCategorySlug,
  normalizeAnalyticsCity,
} from "@/lib/analytics-normalization";
import { isKoloAnalyticsEventType } from "@/lib/analytics-taxonomy";
import type {
  AnalyticsContactType,
  AnalyticsEventType,
  Database,
  Json,
} from "@/lib/supabase/database.types";

type AnalyticsEventInsert =
  Database["public"]["Tables"]["analytics_events"]["Insert"];

type TrackAnalyticsEventInput = Omit<
  AnalyticsEventInsert,
  "anonymous_id" | "metadata" | "platform" | "session_id" | "user_id"
> & {
  metadata?: Record<string, Json | undefined>;
};

const anonymousIdKey = "kolo-anonymous-id";
const sessionIdKey = "kolo-analytics-session-id";
const syncedAttributionKeys = new Set<string>();

export type ContactAnalyticsTarget = {
  businessId?: string;
  businessName?: string;
  businessSlug?: string;
  contactType: AnalyticsContactType;
  contentItemId?: string;
  contentType?: AnalyticsEventInsert["content_type"];
  surface?: string;
};

export async function trackAnalyticsEvent(input: TrackAnalyticsEventInput) {
  if (!isSupabaseConfigured() || typeof window === "undefined") {
    return;
  }

  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const attribution = getWebAcquisitionAttribution();
    const attributionCity = getAttributionCity(input.city);
    const metadata = removeUndefinedValues({
      ...getAcquisitionMetadata(attribution, attributionCity),
      ...input.metadata,
    });
    const hasSearchContext =
      input.event_type === "search" ||
      input.event_type === "search_zero_results" ||
      input.event_type === "search_feedback";
    const categorySlug = normalizeAnalyticsCategorySlug(
      input.category_slug,
      hasSearchContext ? ANALYTICS_ALL_CATEGORY : null,
    );
    const city = normalizeAnalyticsCity(
      input.city,
      hasSearchContext ? ANALYTICS_ALL_LOCATION : null,
    );

    const { error } = await supabase.from("analytics_events").insert({
      ...input,
      anonymous_id: getOrCreateStoredId(anonymousIdKey, "anon"),
      category_slug: categorySlug,
      city,
      metadata,
      platform: "web",
      session_id: getOrCreateStoredId(sessionIdKey, "session"),
      user_id: session?.user.id ?? null,
    });

    if (error) {
      console.error("[kolo:web-analytics] Unable to record event", {
        error,
        eventType: input.event_type,
      });
    }

    if (session?.user.id) {
      void syncUserAttribution({
        attribution,
        city: attributionCity,
        supabase,
        userId: session.user.id,
      });
    }
  } catch (error) {
    console.error("[kolo:web-analytics]", error);
  }
}

async function syncUserAttribution({
  attribution,
  city,
  supabase,
  userId,
}: {
  attribution: AcquisitionAttribution;
  city?: string;
  supabase: ReturnType<typeof createClient>;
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
        platform: "web",
        referrer_domain: attribution.referrerDomain ?? null,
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
    console.error("[kolo:web-acquisition]", error);
  }
}

export function trackContactClick(target: ContactAnalyticsTarget) {
  return trackAnalyticsEvent({
    business_id: target.businessId,
    business_name: target.businessName,
    business_slug: target.businessSlug,
    contact_type: target.contactType,
    content_item_id: target.contentItemId,
    content_type: target.contentType,
    event_type: "contact_click",
    metadata: {
      surface: target.surface ?? "web_contact",
    },
  });
}

export function isAnalyticsEventType(value: string): value is AnalyticsEventType {
  return isKoloAnalyticsEventType(value);
}

function getOrCreateStoredId(key: string, prefix: string) {
  const existingValue = window.localStorage.getItem(key);

  if (existingValue) {
    return existingValue;
  }

  const nextValue = `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
  window.localStorage.setItem(key, nextValue);

  return nextValue;
}

function removeUndefinedValues(values: Record<string, Json | undefined>) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  ) as Record<string, Json>;
}
