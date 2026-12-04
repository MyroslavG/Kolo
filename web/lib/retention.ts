import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";
import { cities } from "@/lib/data";
import { resolveCityFromLocationInput, resolveLocationCoordinates } from "@/lib/location";

export type SavedSearch = Database["public"]["Tables"]["saved_searches"]["Row"];

export async function getUnreadFeedActivity(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("feed_activity").select("*")
    .eq("user_id", userId).is("read_at", null)
    .order("created_at", { ascending: false }).limit(25);
  return data ?? [];
}

export async function getHomeRetention(userId: string) {
  const supabase = await createClient();
  const [updates, searches] = await Promise.all([
    supabase.rpc("get_kolo_home_updates"),
    supabase.from("saved_searches").select("*").eq("user_id", userId)
      .order("updated_at", { ascending: false }).limit(5),
  ]);
  return { updates: updates.data ?? [], searches: searches.data ?? [] };
}

export async function getSavedEvents(userId?: string) {
  if (!userId || !isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("saved_events").select("*").eq("user_id", userId);
  return data ?? [];
}

export function getSavedSearchHref(search: SavedSearch) {
  const params = new URLSearchParams({ locationReady: "1" });
  if (search.query) params.set("q", search.query);
  if (search.category_slug) params.set("category", search.category_slug);
  if (search.city) {
    const match = resolveCityFromLocationInput(cities, search.city);
    if (match?.kind === "city") {
      params.set("city", match.city.slug);
    } else {
      params.set("near", search.city);
      const resolved = resolveLocationCoordinates(cities, search.city);
      if (resolved) {
        params.set("lat", String(resolved.coordinates.latitude));
        params.set("lng", String(resolved.coordinates.longitude));
      }
    }
  }
  if (search.local_only) params.set("localOnly", "1");
  return "/search?" + params;
}
