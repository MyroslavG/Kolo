import "server-only";
import { cities, getCategory, getCity } from "@/lib/data";
import { prepareDirectoryRequest } from "@/lib/directory-request";
import { generalDiscovery } from "@/lib/local-discovery";
import { isLocationPlaceholder, nearbyCityLabel, splitDirectoryQuery } from "@/lib/location";
import type { Locale } from "@/lib/i18n";

export type DirectoryParams = {
  q?: string;
  city?: string;
  category?: string;
  near?: string;
  lat?: string;
  lng?: string;
  radius?: string;
  localOnly?: string;
  locationReady?: string;
  openSearch?: string;
};

// Browsers supply a nearest-place label, while Expo can supply "district, city".
// Collapse city-level fixes before interpreting the request or building the shortlist.
function canonicalDirectoryParams(params: DirectoryParams): DirectoryParams {
  if (params.city || params.radius || !params.lat?.trim() || !params.lng?.trim()) return params;
  const point = { latitude: Number(params.lat), longitude: Number(params.lng) };
  if (!Number.isFinite(point.latitude) || Math.abs(point.latitude) > 90 ||
      !Number.isFinite(point.longitude) || Math.abs(point.longitude) > 180) return params;

  const inferred = nearbyCityLabel(cities, point);
  const city = cities.find(item => item.name === inferred);
  if (!city) return params; // Keep independent towns and neighbourhoods anchored to their pin.
  const label = params.near?.trim();
  if (label && !isLocationPlaceholder(label)) {
    const matchesCity = label.split(",").some(part => {
      const parsed = splitDirectoryQuery(cities, part);
      return !parsed.query && parsed.location && "city" in parsed.location && parsed.location.city === city.slug;
    });
    if (!matchesCity) return params;
  }
  const normalized = { ...params, city: city.slug };
  delete normalized.near;
  delete normalized.lat;
  delete normalized.lng;
  return normalized;
}

export async function planDirectorySearch(rawParams: DirectoryParams, locale: Locale) {
  const params = canonicalDirectoryParams(rawParams);
  const input = typeof params.q === "string" ? params.q.trim().slice(0, 500) : "";
  const hasExplicitPlace = Boolean(params.city || params.near || (params.lat && params.lng));
  const request = await prepareDirectoryRequest(input, locale, hasExplicitPlace, params.city);
  const resolvedSearchParams = { ...params, ...request.location };
  const query = request.query || undefined;
  const citySlug = resolvedSearchParams.city;
  const categorySlug = resolvedSearchParams.category;
  const rawNear = resolvedSearchParams.near?.trim() ?? "";
  const latitude = Number(resolvedSearchParams.lat);
  const longitude = Number(resolvedSearchParams.lng);
  const coordinates = resolvedSearchParams.lat?.trim() && resolvedSearchParams.lng?.trim() &&
    Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? { latitude, longitude } : undefined;
  const city = citySlug ? getCity(citySlug) : undefined;
  const kind = request.kind;
  const discovery = kind && (request.intent?.visit || generalDiscovery(query ?? "", kind)) ? kind : undefined;
  const inferredCity = coordinates ? nearbyCityLabel(cities, coordinates) : "";
  const near = (isLocationPlaceholder(rawNear) ? inferredCity : rawNear || inferredCity) || undefined;
  const radiusInKm = kind ? 15 : Number(resolvedSearchParams.radius) || 75;
  const localOnly = Boolean(kind) || resolvedSearchParams.localOnly === "1";
  const category = categorySlug ? getCategory(categorySlug) : undefined;
  const needsLocation = Boolean(kind && !city && !(near && coordinates));
  const options = {
    discovery,
    intent: request.intent,
    placeLabel: near || (kind ? city?.name : undefined),
    query,
    citySlug: coordinates ? undefined : city?.slug,
    categorySlug: category?.slug,
    coordinates: coordinates ?? (kind ? city?.coordinates : undefined),
    localOnly,
    radiusInKm,
  };
  return { input, request, resolvedSearchParams, query, citySlug, categorySlug, latitude, longitude,
    coordinates, city, category, kind, discovery, near, localOnly, radiusInKm, needsLocation, options };
}
