import type { GroundedAnswer, MobileDirectoryAnswer } from "../../shared/mobile-search";
import type { Locale } from "./types";

// Override only the API origin for local development. Public profile links still use koloapp.ca.
export const searchOrigin = (process.env.EXPO_PUBLIC_SEARCH_ORIGIN || process.env.EXPO_PUBLIC_WEB_URL || "https://koloapp.ca").replace(/\/+$/, "");

export type SearchInput = {
  query: string; city: string; category?: string; point?: { lat: number; lng: number }; localOnly: boolean; locale: Locale;
};

async function request(input: SearchInput, source: "directory" | "google", signal: AbortSignal) {
  const response = await fetch(searchOrigin + "/api/mobile/search", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, source }), signal,
  });
  if (!response.ok) throw new Error("Directory search unavailable");
  return response.json();
}

export async function fetchGoogleSearch(input: SearchInput, signal: AbortSignal): Promise<GroundedAnswer> {
  return request(input, "google", signal);
}

export async function fetchSmartSearch(input: SearchInput, signal: AbortSignal): Promise<MobileDirectoryAnswer> {
  const data = await request(input, "directory", signal) as MobileDirectoryAnswer;
  if (!["results", "location", "clarify"].includes(data?.status) ||
      !Array.isArray(data.matches) || !Array.isArray(data.suggestions)) throw new Error("Invalid directory response");
  return data;
}
