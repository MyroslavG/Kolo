import "server-only";

type NominatimPlace = {
  display_name?: string;
  lat?: string;
  lon?: string;
};

// Only a place name goes to the existing Canada geocoder, never a business request.
export async function geocodePlace(query: string) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "ca");
  url.searchParams.set("q", query);

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(3500),
      headers: {
        "Accept-Language": "en-CA,uk;q=0.9,en;q=0.8",
        "User-Agent": "Kolo/1.0",
      },
      next: {
        revalidate: 60 * 60 * 24 * 30,
      },
    });

    if (!response.ok) return null;
    const places = (await response.json()) as NominatimPlace[];
    const place = places[0];
    const latitude = Number(place?.lat);
    const longitude = Number(place?.lon);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return undefined;
    return { label: place.display_name ?? query, latitude, longitude, source: "nominatim" };
  } catch {
    return null;
  }
}
