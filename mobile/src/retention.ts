import { AppState } from "react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { isSupabaseConfigured, supabase } from "./supabase";
import type { FeedActivity, HomeUpdate, SavedEvent } from "../../shared/retention";

type PersonalUpdates = { ownerId: string; activity: FeedActivity[]; home: HomeUpdate[]; events: SavedEvent[] };
const empty = { ownerId: "", activity: [], home: [], events: [] } satisfies PersonalUpdates;

export function usePersonalUpdates(userId: string | undefined, activeTab: string) {
  const [data, setData] = useState<PersonalUpdates>(empty);
  const request = useRef(0);
  const refresh = useCallback(async () => {
    if (!userId || !isSupabaseConfigured) return;
    const requestId = ++request.current;
    const [activity, home, events] = await Promise.all([
      supabase.from("feed_activity").select("*").eq("user_id", userId).is("read_at", null)
        .order("created_at", { ascending: false }).limit(25),
      supabase.rpc("get_kolo_home_updates"),
      supabase.from("saved_events").select("*").eq("user_id", userId),
    ]);
    if (requestId !== request.current) return;
    setData((previous) => {
      const current = previous.ownerId === userId ? previous : empty;
      return {
        ownerId: userId,
        activity: (activity.data as FeedActivity[] | null) ?? current.activity,
        home: (home.data as HomeUpdate[] | null) ?? current.home,
        events: (events.data as SavedEvent[] | null) ?? current.events,
      };
    });
  }, [userId]);

  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return;
    function refreshInForeground() {
      if (AppState.currentState === "active" || AppState.currentState == null) {
        void refresh();
      }
    }
    void refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    const interval = setInterval(refreshInForeground, 60_000);
    return () => {
      request.current++;
      listener.remove();
      clearInterval(interval);
    };
  }, [userId, activeTab, refresh]);

  return {
    ...(userId && data.ownerId === userId ? data : empty),
    refresh,
  };
}

export async function markMobileFeedThreadRead(postId: string, commentIds: string[]) {
  const { error } = await supabase.rpc("mark_feed_activity_read", {
    target_post_id: postId,
    visible_comment_ids: commentIds,
  });
  if (error) throw error;
}

export async function changeMobileSavedEvent(userId: string, id: string, save: boolean) {
  const { error } = save
    ? await supabase.from("saved_events").upsert(
        { user_id: userId, content_item_id: id },
        { onConflict: "user_id,content_item_id", ignoreDuplicates: true },
      )
    : await supabase.from("saved_events").delete().eq("user_id", userId).eq("content_item_id", id);
  if (error) throw error;
}

export async function changeMobileEventReminder(userId: string, id: string, enabled: boolean) {
  const { error } = await supabase.from("saved_events")
    .update({ reminder_enabled: enabled }).eq("user_id", userId).eq("content_item_id", id)
    .select("content_item_id").single();
  if (error) throw error;
}
