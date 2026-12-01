import { isSupabaseConfigured, supabase } from "./supabase";

const POINTS_PER_HELPFUL_RECOMMENDATION = 10;

export type MobileKoloPointsActivity = {
  createdAt: string;
  id: string;
  points: number;
  reason: string;
};

export type MobileKoloPoints = {
  activities: MobileKoloPointsActivity[];
  total: number;
};

export const emptyMobileKoloPoints: MobileKoloPoints = {
  activities: [],
  total: 0,
};

export async function fetchMobileKoloPoints(userId: string) {
  if (!isSupabaseConfigured) {
    return emptyMobileKoloPoints;
  }

  const { count, data, error } = await supabase
    .from("kolo_points_ledger")
    .select("id, points, reason, created_at", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);

  if (error) {
    throw error;
  }

  return {
    activities: ((data ?? []) as Array<{
      created_at: string;
      id: string;
      points: number;
      reason: string;
    }>).map((entry) => ({
      createdAt: entry.created_at,
      id: entry.id,
      points: entry.points,
      reason: entry.reason,
    })),
    total: (count ?? 0) * POINTS_PER_HELPFUL_RECOMMENDATION,
  } satisfies MobileKoloPoints;
}
