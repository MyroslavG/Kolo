"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { copy, type Locale } from "@/lib/i18n";
import { nearbyCityLabel } from "@/lib/location";
import type { City } from "@/lib/types";

type SearchLocationAutoFilterProps = {
  categories?: string;
  cities: City[];
  enabled: boolean;
  locale: Locale;
  localOnly?: boolean;
  preferLocalOnly?: boolean;
  query?: string;
  radius?: string;
};

const sessionKey = "kolo:auto-location-search";

export function SearchLocationAutoFilter({
  categories,
  cities,
  enabled,
  locale,
  localOnly = false,
  preferLocalOnly = false,
  query,
  radius,
}: SearchLocationAutoFilterProps) {
  const router = useRouter();
  const request = useRef<Promise<GeolocationPosition> | null>(null);

  useEffect(() => {
    if (!enabled) {
      request.current = null;
      return;
    }

    const fallbackParams = getBaseParams({
      categories,
      localOnly,
      query,
      radius,
    });
    fallbackParams.set("locationReady", "1");
    const fallbackPath = `/search?${fallbackParams.toString()}`;

    if (!navigator.geolocation) {
      router.replace(fallbackPath);
      return;
    }

    // Reuse the in-flight request across effect reruns. Session storage only
    // suppresses prompts for later searches, not the result of this request.
    if (!request.current) {
      if (window.sessionStorage.getItem(sessionKey) === "1") {
        router.replace(fallbackPath);
        return;
      }
      window.sessionStorage.setItem(sessionKey, "1");
      request.current = new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          maximumAge: 300000,
          timeout: 8000,
        });
      });
    }

    let active = true;
    request.current.then(
      (position) => {
        if (!active) return;
        const nearestCity = nearbyCityLabel(cities, {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        const params = getBaseParams({
          categories,
          localOnly: localOnly || preferLocalOnly,
          query,
          radius,
        });

        const city = cities.find(option => option.name === nearestCity);
        if (city && !radius) {
          params.set("city", city.slug);
        } else {
          params.set("near", nearestCity || copy[locale].search.currentLocation);
          params.set("lat", position.coords.latitude.toFixed(6));
          params.set("lng", position.coords.longitude.toFixed(6));
        }

        router.replace(`/search?${params.toString()}`);
      },
      () => {
        if (active) router.replace(fallbackPath);
      },
    );

    return () => {
      active = false;
    };
  }, [
    categories,
    cities,
    enabled,
    localOnly,
    locale,
    preferLocalOnly,
    query,
    radius,
    router,
  ]);

  return null;
}

function getBaseParams({
  categories,
  localOnly,
  query,
  radius,
}: {
  categories?: string;
  localOnly: boolean;
  query?: string;
  radius?: string;
}) {
  const params = new URLSearchParams();

  if (query?.trim()) {
    params.set("q", query.trim());
  }

  if (categories) {
    params.set("category", categories);
  }

  if (radius) {
    params.set("radius", radius);
  }

  if (localOnly) {
    params.set("localOnly", "1");
  }

  return params;
}
