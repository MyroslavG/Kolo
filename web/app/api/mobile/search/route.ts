import { searchGoogle } from "@/lib/google-directory";
import { redact } from "@/lib/directory-ai";
import { outingDates } from "@/lib/local-discovery";
import { cities, getCategory } from "@/lib/data";
import { searchDirectory } from "@/lib/directory-data";
import { planDirectorySearch, type DirectoryParams } from "@/lib/directory-plan";
import { geocodePlace } from "@/lib/geocode-place";
import { isInOttawa } from "../../../../../shared/ottawa-location";
import { isLocationPlaceholder, splitDirectoryQuery } from "@/lib/location";
import type { Business } from "@/lib/types";
import type { DirectoryHit, MobileDirectoryAnswer } from "../../../../../shared/mobile-search";

function publicHit(business: Business): DirectoryHit {
  return { businessId: business.id, reason: business.searchMatch?.reason ?? "match",
    score: business.searchMatch?.score ?? 0, evidence: business.searchMatch?.evidence };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (typeof body?.query !== "string" || !body.query.trim() || body.query.length > 500 ||
      typeof body.city !== "string" || body.city.length > 80 ||
      !["uk", "en"].includes(body.locale) || typeof body.localOnly !== "boolean" ||
      (body.category && (typeof body.category !== "string" || !getCategory(body.category)))) {
    return Response.json({ error: "Invalid search" }, { status: 400 });
  }

  const point = body.point;
  if (point !== undefined && (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng) ||
      Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180)) {
    return Response.json({ error: "Invalid location" }, { status: 400 });
  }
  const params: DirectoryParams = { q: body.query.trim(), category: body.category || undefined,
    localOnly: body.localOnly ? "1" : undefined, locationReady: "1" };
  // A place named in the question takes priority over a device's default city.
  if ((body.city.trim() || point) && !splitDirectoryQuery(cities, params.q!).location) {
    const city = body.city.trim();
    const parsed = splitDirectoryQuery(cities, city);
    if (point && isInOttawa({ latitude: point.lat, longitude: point.lng })) params.city = "ottawa";
    else if (point) Object.assign(params, { near: city, lat: String(point.lat), lng: String(point.lng) });
    else if (parsed.location && !parsed.query) Object.assign(params, parsed.location);
    else {
      const place = await geocodePlace(city);
      if (place) Object.assign(params, { lat: String(place.latitude), lng: String(place.longitude) });
      params.near = city;
    }
  }
  const plan = await planDirectorySearch(params, body.locale);
  if (body.source === "google") {
    const place = redact(plan.city?.name || plan.near || "").slice(0, 80);
    if (!place || isLocationPlaceholder(place) || !/^[\p{L}\p{M} .’',-]+$/u.test(place)) {
      return Response.json({ status: "error" }, { status: 400 });
    }
    const dates = plan.discovery && (plan.request.intent?.visit?.dates ??
      outingDates(plan.query || "", plan.citySlug || cities.find(city => city.name === place)?.slug || "", Date.now()));
    const result = await searchGoogle(redact(plan.query || "").slice(0, 120), place, body.locale, plan.kind, dates);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  }
  const answer: MobileDirectoryAnswer = { status: "results", matches: [], suggestions: [],
    subject: plan.query ?? "", place: plan.city?.name || plan.near || "" };
  if (plan.needsLocation) answer.status = "location";
  else if (plan.request.needsClarification) answer.status = "clarify";
  else {
    const result = await searchDirectory(plan.options);
    answer.matches = result.businesses.map(publicHit);
    answer.suggestions = result.suggestions.map(publicHit);
    if (!answer.matches.length && process.env.GEMINI_API_KEY?.trim() && process.env.KOLO_SEARCH_AI !== "off") {
      answer.canSearchGoogle = true;
    }
  }
  return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
}
