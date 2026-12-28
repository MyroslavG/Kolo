import { isInOttawa } from "../../shared/ottawa-location";
import type { City } from "@/lib/types";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

type KnownLocation = {
  label: string;
  names: string[];
  coordinates: Coordinates;
};

export type LocationResolution = {
  city: City;
  kind: "city" | "nearby";
};

export type LocationSuggestion = {
  id: string;
  label: string;
  city: City;
  kind: "city" | "nearby";
  coordinates: Coordinates;
  distanceInKm: number;
};

export type LocationCoordinates = {
  label: string;
  city?: City;
  coordinates: Coordinates;
};

const cityNameAliases: Record<string, string[]> = {
  ottawa: ["оттава", "оттаві", "оттаве", "отава", "отаві", "отаве", "ottawi", "ottavi", "otava"],
  gatineau: ["гатіно", "гатино"],
  toronto: ["торонто"],
  montreal: ["монреаль"],
  vancouver: ["ванкувер"],
  calgary: ["калгарі", "калгари"],
  edmonton: ["едмонтон"],
  winnipeg: ["вінніпег", "виннипег"],
  saskatoon: ["саскатун"],
  halifax: ["галіфакс", "галифакс"],
  "st-johns": [
    "st johns",
    "st john s",
    "st. johns",
    "saint johns",
    "newfoundland",
    "newfoundland and labrador",
    "nl",
    "сент джонс",
    "ньюфаундленд",
  ],
  "quebec-city": ["квебек", "квебек сіті", "квебек сити"],
};

const knownLocations: KnownLocation[] = [
  {
    label: "Barrhaven",
    names: ["barrhaven", "barrhaven on"],
    coordinates: { latitude: 45.2697, longitude: -75.741 },
  },
  {
    label: "Nepean",
    names: ["nepean", "nepean on"],
    coordinates: { latitude: 45.3349, longitude: -75.7241 },
  },
  {
    label: "Kanata",
    names: ["kanata", "kanata on"],
    coordinates: { latitude: 45.3088, longitude: -75.8987 },
  },
  {
    label: "Victoria",
    names: ["victoria", "victoria bc"],
    coordinates: { latitude: 48.4284, longitude: -123.3656 },
  },
  {
    label: "Regina",
    names: ["regina", "regina sk"],
    coordinates: { latitude: 50.4452, longitude: -104.6189 },
  },
  {
    label: "Windsor",
    names: ["windsor", "windsor on"],
    coordinates: { latitude: 42.3149, longitude: -83.0364 },
  },
  {
    label: "Manotick",
    names: ["manotick", "manitouk", "manotik"],
    coordinates: { latitude: 45.2262, longitude: -75.681 },
  },
  {
    label: "Stittsville",
    names: ["stittsville"],
    coordinates: { latitude: 45.2573, longitude: -75.9153 },
  },
  {
    label: "Kingston",
    names: ["kingston"],
    coordinates: { latitude: 44.2312, longitude: -76.486 },
  },
  {
    label: "Mississauga",
    names: [
      "mississauga",
      "missisauga",
      "міссіссага",
      "місіссага",
      "миссиссага",
      "brampton",
      "брамптон",
      "oakville",
      "gta",
    ],
    coordinates: { latitude: 43.589, longitude: -79.6441 },
  },
  {
    label: "Etobicoke",
    names: ["etobicoke", "етобіко", "етобікоу", "етобікок", "етобікоку"],
    coordinates: { latitude: 43.6205, longitude: -79.5132 },
  },
  {
    label: "North York",
    names: [
      "scarborough",
      "north york",
      "markham",
      "vaughan",
      "скарборо",
      "норт йорк",
      "маркем",
    ],
    coordinates: { latitude: 43.7615, longitude: -79.4111 },
  },
  {
    label: "Hamilton",
    names: ["hamilton", "burlington"],
    coordinates: { latitude: 43.2557, longitude: -79.8711 },
  },
  {
    label: "Kitchener-Waterloo",
    names: ["kitchener", "waterloo", "cambridge"],
    coordinates: { latitude: 43.4516, longitude: -80.4925 },
  },
  {
    label: "London",
    names: ["london", "london on", "london ontario", "лондоні", "лондон"],
    coordinates: { latitude: 42.9849, longitude: -81.2453 },
  },
  {
    label: "Laval",
    names: ["laval", "longueuil", "brossard", "mtl"],
    coordinates: { latitude: 45.6066, longitude: -73.7124 },
  },
  {
    label: "Quebec City",
    names: ["quebec", "quebec city"],
    coordinates: { latitude: 46.8139, longitude: -71.208 },
  },
  {
    label: "Burnaby",
    names: ["burnaby", "surrey", "richmond"],
    coordinates: { latitude: 49.2827, longitude: -123.1207 },
  },
  {
    label: "Red Deer",
    names: ["red deer", "airdrie"],
    coordinates: { latitude: 51.0447, longitude: -114.0719 },
  },
  {
    label: "St. Albert",
    names: ["st albert", "sherwood park"],
    coordinates: { latitude: 53.5461, longitude: -113.4938 },
  },
  {
    label: "Saskatoon",
    names: ["saskatoon"],
    coordinates: { latitude: 52.1579, longitude: -106.6702 },
  },
  {
    label: "Winnipeg",
    names: ["winnipeg"],
    coordinates: { latitude: 49.8951, longitude: -97.1384 },
  },
  {
    label: "Halifax",
    names: ["dartmouth", "halifax"],
    coordinates: { latitude: 44.6488, longitude: -63.5752 },
  },
  {
    label: "St. John's",
    names: [
      "st johns",
      "st john s",
      "st. johns",
      "saint johns",
      "newfoundland",
      "newfoundland and labrador",
      "nl",
    ],
    coordinates: { latitude: 47.5615, longitude: -52.7126 },
  },
];

export const manualLocationSuggestions = [
  "Stittsville",
  "Kanata",
  "Barrhaven",
  "Nepean",
  "Manotick",
  "Kingston",
  "Mississauga",
  "Brampton",
  "North York",
  "Hamilton",
  "Kitchener",
  "London",
  "Laval",
  "Victoria",
  "Burnaby",
  "Surrey",
  "Saskatoon",
  "Regina",
  "Dartmouth",
  "St. John's",
  "Newfoundland",
  "Quebec City",
  "Winnipeg",
  "Calgary",
  "Edmonton",
  "Vancouver",
  "Halifax",
];

export function normalizeLocationInput(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function getDirectCityNames(city: City) {
  return [
    city.slug,
    city.name,
    `${city.name} ${city.province}`,
    `${city.name}, ${city.province}`,
    ...(cityNameAliases[city.slug] ?? []),
  ];
}

// Match whole city names at the edges of a directory query, never partial service names.
const cityLocatives: Record<string, string> = {
  ottawa: "оттаві",
  montreal: "монреалі",
  vancouver: "ванкувері",
  edmonton: "едмонтоні",
  winnipeg: "вінніпезі",
  saskatoon: "саскатуні",
  halifax: "галіфаксі",
  "st-johns": "сент джонсі",
  "quebec-city": "квебеку",
};

export type DirectoryLocation = { city: string } | { near: string; lat: string; lng: string };

export function splitDirectoryQuery(cities: City[], input: string): {
  query: string;
  location?: DirectoryLocation;
} {
  const query = input.trim().replace(/\s+/g, " ").replace(/[?!.]+$/u, "").trim();
  const words = query.split(" ");
  const locations = new Map<string, DirectoryLocation>();
  for (const place of knownLocations) {
    const { latitude, longitude } = place.coordinates;
    for (const name of place.names) {
      locations.set(normalizeLocationInput(name), {
        near: place.label,
        lat: latitude.toFixed(6),
        lng: longitude.toFixed(6),
      });
    }
  }
  // A directory city takes precedence over a nearby location of the same name.
  for (const city of cities) {
    for (const name of [...getDirectCityNames(city), cityLocatives[city.slug]]) {
      if (name && name.length > 2) locations.set(normalizeLocationInput(name), { city: city.slug });
    }
  }

  // Match whole place names, including an explicit location inside a sentence.
  const preposition = /^(?:in|near|around|у|в|біля|поблизу|v|u)$/iu;
  for (let n = Math.min(4, words.length); n > 0; n--) {
    for (let i = words.length - n; i >= 0; i--) {
      const before = words[i - 1] ?? "";
      const marker = preposition.test(before);
      if (i && i + n < words.length && !marker) continue;
      // Punctuation normalization must not swallow a service emoji beside the city.
      if (!normalizeLocationInput(words[i]) || !normalizeLocationInput(words[i + n - 1])) continue;
      const name = normalizeLocationInput(words.slice(i, i + n).join(" "));
      const location = locations.get(name);
      if (!location) continue;
      const left = words.slice(0, marker ? i - 1 : i).join(" ").replace(/\s*[,;:–—-]$/, "");
      if (/(?:^|\s)(?:not|except|excluding|не|крім|окрім)$/iu.test(left)) continue;
      const right = words.slice(i + n).join(" ").replace(/^[-–—,:] +/, "");
      return { query: [left, right].filter(Boolean).join(" "), location };
    }
  }
  return { query, location: undefined };
}

function matchesName(input: string, name: string) {
  const normalizedName = normalizeLocationInput(name);

  return (
    input === normalizedName ||
    (input.length >= 3 &&
      (input.includes(normalizedName) || normalizedName.includes(input)))
  );
}

// Avoid assigning a distant directory hub to somebody in an unlisted town.
export function nearbyCityLabel(cities: City[], point: Coordinates) {
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return "";
  const ottawa = cities.find(city => city.slug === "ottawa");
  if (ottawa && isInOttawa(point)) return ottawa.name;
  const city = getNearestCity(cities.filter(city => city.slug !== "ottawa"), point);
  let distance = city ? getDistanceInKm(city.coordinates, point) : Infinity;
  let label = city?.name ?? "";
  for (const area of knownLocations) {
    const km = getDistanceInKm(area.coordinates, point);
    if (km < distance) {
      distance = km;
      label = area.label;
    }
  }
  return distance <= 25 ? label : "";
}

export function isLocationPlaceholder(text: string) {
  return /^(?:my location|current location|my current location|near me|моя локація|мое местоположение|моє місцезнаходження|моє розташування|поруч зі мною|моя геолокація)$/iu.test(text.trim());
}

export function getNearestCity(cities: City[], coordinates: Coordinates) {
  return cities.reduce<City | undefined>((nearestCity, city) => {
    if (!nearestCity) {
      return city;
    }

    const nearestDistance = getDistanceInKm(
      coordinates,
      nearestCity.coordinates,
    );
    const cityDistance = getDistanceInKm(coordinates, city.coordinates);

    return cityDistance < nearestDistance ? city : nearestCity;
  }, undefined);
}

export function resolveCityFromLocationInput(
  cities: City[],
  locationInput: string,
): LocationResolution | undefined {
  const normalizedInput = normalizeLocationInput(locationInput);

  if (!normalizedInput) {
    return undefined;
  }

  const directCity = cities.find((city) =>
    getDirectCityNames(city).some((name) => matchesName(normalizedInput, name)),
  );

  if (directCity) {
    return { city: directCity, kind: "city" };
  }

  const knownLocation = knownLocations.find((location) =>
    location.names.some((name) => matchesName(normalizedInput, name)),
  );

  if (!knownLocation) {
    return undefined;
  }

  const nearestCity = getNearestCity(cities, knownLocation.coordinates);

  return nearestCity ? { city: nearestCity, kind: "nearby" } : undefined;
}

export function resolveLocationCoordinates(
  cities: City[],
  locationInput: string,
): LocationCoordinates | undefined {
  const normalizedInput = normalizeLocationInput(locationInput);

  if (!normalizedInput) {
    return undefined;
  }

  const directCity = cities.find((city) =>
    getDirectCityNames(city).some((name) => matchesName(normalizedInput, name)),
  );

  if (directCity) {
    return {
      label: directCity.name,
      city: directCity,
      coordinates: directCity.coordinates,
    };
  }

  const knownLocation = knownLocations.find((location) =>
    location.names.some((name) => matchesName(normalizedInput, name)),
  );

  if (!knownLocation) {
    return undefined;
  }

  return {
    label: knownLocation.label,
    city: getNearestCity(cities, knownLocation.coordinates),
    coordinates: knownLocation.coordinates,
  };
}

export function getLocationSuggestions(
  cities: City[],
  locationInput: string,
  limit = 6,
): LocationSuggestion[] {
  const normalizedInput = normalizeLocationInput(locationInput);
  const suggestions: LocationSuggestion[] = [];

  cities.forEach((city) => {
    const matchesInput =
      !normalizedInput ||
      getDirectCityNames(city).some((name) => matchesName(normalizedInput, name));

    if (matchesInput) {
      suggestions.push({
        id: `city-${city.slug}`,
        label: city.name,
        city,
        kind: "city",
        coordinates: city.coordinates,
        distanceInKm: 0,
      });
    }
  });

  knownLocations.forEach((location) => {
    const matchesInput =
      !normalizedInput ||
      location.names.some((name) => matchesName(normalizedInput, name)) ||
      matchesName(normalizedInput, location.label);

    if (!matchesInput) {
      return;
    }

    const nearestCity = getNearestCity(cities, location.coordinates);

    if (!nearestCity) {
      return;
    }

    suggestions.push({
      id: `nearby-${normalizeLocationInput(location.label).replace(/\s+/g, "-")}`,
      label: location.label,
      city: nearestCity,
      kind: "nearby",
      coordinates: location.coordinates,
      distanceInKm: Math.round(
        getDistanceInKm(location.coordinates, nearestCity.coordinates),
      ),
    });
  });

  return suggestions
    .sort((a, b) => {
      if (a.kind !== b.kind) {
        return a.kind === "city" ? -1 : 1;
      }

      return a.distanceInKm - b.distanceInKm;
    })
    .slice(0, limit);
}

export function getDistanceInKm(from: Coordinates, to: Coordinates) {
  const radiusInKm = 6371;
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const fromLatitude = toRadians(from.latitude);
  const toLatitude = toRadians(to.latitude);

  const haversine =
    Math.sin(latitudeDelta / 2) * Math.sin(latitudeDelta / 2) +
    Math.cos(fromLatitude) *
      Math.cos(toLatitude) *
      Math.sin(longitudeDelta / 2) *
      Math.sin(longitudeDelta / 2);

  return radiusInKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}
