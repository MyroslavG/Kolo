import { NextResponse } from "next/server";

import { cities } from "@/lib/data";
import { resolveLocationCoordinates } from "@/lib/location";

import { geocodePlace } from "@/lib/geocode-place";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();

  if (!query) {
    return NextResponse.json({ error: "Missing query" }, { status: 400 });
  }

  const localLocation = resolveLocationCoordinates(cities, query);

  if (localLocation) {
    return NextResponse.json({
      label: localLocation.label,
      latitude: localLocation.coordinates.latitude,
      longitude: localLocation.coordinates.longitude,
      source: "local",
    });
  }

  const result = await geocodePlace(query);
  if (result === null) {
    return NextResponse.json({ error: "Could not geocode location" }, { status: 502 });
  }
  if (!result) {
    return NextResponse.json({ error: "Location not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}
