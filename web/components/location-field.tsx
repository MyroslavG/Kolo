"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { LocationPermissionHelp } from "./location-permission-help";
import type { Locale } from "@/lib/i18n";
import { usePickerPosition } from "./use-picker-position";
import { createPortal } from "react-dom";
import { LocateFixed, Loader2, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type Coordinates,
  getNearestCity,
  nearbyCityLabel,
  getLocationSuggestions,
  manualLocationSuggestions,
  resolveCityFromLocationInput,
} from "@/lib/location";
import type { City } from "@/lib/types";

type LocationFieldLabels = {
  label: string;
  placeholder: string;
  useCurrent: string;
  locating: string;
  unavailable: string;
  denied: string;
  currentLocation: string;
  closestCity: (city: string) => string;
  citySuggestion: string;
  nearbySuggestion: (city: string, distance: number) => string;
};

type LocationFieldProps = {
  locale: Locale;
  cities: City[];
  value: string;
  onValueChange: (value: string) => void;
  onCitySlugChange: (slug: string) => void;
  onCoordinatesChange?: (coordinates: Coordinates | undefined) => void;
  inline?: boolean;
  autoDetect?: boolean;
  labels: LocationFieldLabels;
};

const fieldShellClass =
  "group grid h-16 min-w-0 grid-cols-[1.125rem_minmax(0,1fr)_2rem] grid-rows-[auto_auto] items-center gap-x-3 rounded-2xl border border-foreground/10 bg-muted/50 px-3 py-3 transition hover:border-[#705282]/50 focus-within:border-primary/55 focus-within:bg-background focus-within:ring-4 focus-within:ring-primary/10";

const fieldLabelClass =
  "col-start-2 row-start-1 truncate text-xs font-semibold leading-none text-muted-foreground transition group-focus-within:text-primary";

const fieldIconClass =
  "pointer-events-none col-start-1 row-span-2 row-start-1 h-4 w-4 self-center text-primary/70 transition group-focus-within:text-primary";

const fieldControlClass =
  "col-start-2 row-start-2 h-6 min-w-0 border-0 bg-transparent p-0 text-sm font-bold leading-6 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/75";

export function LocationField({
  locale,
  cities,
  value,
  onValueChange,
  onCitySlugChange,
  onCoordinatesChange,
  inline = false,
  autoDetect = false,
  labels,
}: LocationFieldProps) {
  const inputId = useId();
  const suggestionId = `${inputId}-suggestions`;
  const containerRef = useRef<HTMLDivElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const hasAutoDetected = useRef(false);
  const [hasMounted, setHasMounted] = useState(false);
  const [status, setStatus] = useState("");
  const [geoError, setGeoError] = useState<"permission" | "unavailable" | "position" | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const suggestions = useMemo(
    () => getLocationSuggestions(cities, value, 6),
    [cities, value],
  );

  function updateLocation(nextValue: string) {
    setGeoError(null);
    onValueChange(nextValue);
    onCoordinatesChange?.(undefined);

    const resolution = resolveCityFromLocationInput(cities, nextValue);

    if (resolution) {
      onCitySlugChange(resolution.city.slug);
      setStatus(
        resolution.kind === "nearby"
          ? labels.closestCity(resolution.city.name)
          : "",
      );
      return;
    }

    onCitySlugChange("");
    setStatus("");
  }

  function selectSuggestion(suggestion: (typeof suggestions)[number]) {
    setGeoError(null);
    onValueChange(suggestion.label);
    onCitySlugChange(suggestion.city.slug);
    onCoordinatesChange?.(suggestion.coordinates);
    setStatus(
      suggestion.kind === "nearby"
        ? labels.closestCity(suggestion.city.name)
        : "",
    );
    setIsFocused(false);
  }

  usePickerPosition(containerRef, suggestionsRef, hasMounted && isFocused && suggestions.length > 0);

  const detectCurrentLocation = useCallback(() => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setStatus("");
      setGeoError("unavailable");
      return;
    }

    setIsLocating(true);
    setStatus(labels.locating);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        const label = nearbyCityLabel(cities, coordinates);
        const nearestCity = cities.find(city => city.name === label) ?? getNearestCity(cities, coordinates);

        if (nearestCity) {
          onCitySlugChange(nearestCity.slug);
          onValueChange(label || labels.currentLocation);
          onCoordinatesChange?.(coordinates);
          setStatus(labels.closestCity(nearestCity.name));
        }

        setIsLocating(false);
      },
      (error) => {
        setStatus("");
        setGeoError(error.code === 1 ? "permission" : "position");
        setIsLocating(false);
      },
      {
        enableHighAccuracy: false,
        maximumAge: 300000,
        timeout: 8000,
      },
    );
  }, [cities, labels, onCitySlugChange, onCoordinatesChange, onValueChange]);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      const target = event.target as Node;

      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        suggestionsRef.current &&
        !suggestionsRef.current.contains(target)
      ) {
        setIsFocused(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
    };
  }, []);

  useEffect(() => {
    if (hasAutoDetected.current || !autoDetect || value.trim()) {
      return;
    }

    hasAutoDetected.current = true;
    detectCurrentLocation();
  }, [autoDetect, detectCurrentLocation, value]);

  const suggestionsList =
    isFocused && suggestions.length > 0 ? (
      <div
        ref={suggestionsRef}
        className={
          inline
            ? "fixed z-50 overflow-y-auto overscroll-contain rounded-2xl border border-foreground/10 bg-card p-1.5 text-card-foreground shadow-2xl"
            : "fixed z-[9999] overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-lift"
        }
      >
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.id}
            type="button"
            onClick={() => selectSuggestion(suggestion)}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm transition hover:bg-muted"
          >
            <span>
              <span className="block font-bold">{suggestion.label}</span>
              <span className="block text-xs text-muted-foreground">
                {suggestion.kind === "city"
                  ? labels.citySuggestion
                  : labels.nearbySuggestion(
                      suggestion.city.name,
                      suggestion.distanceInKm,
                    )}
              </span>
            </span>
            {suggestion.kind !== "city" ? (
              <span className="max-w-[45%] truncate rounded-full bg-muted px-2 py-1 text-xs font-semibold">
                {suggestion.city.name}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    ) : null;

  return (
    <div
      ref={containerRef}
      data-search-options={inline && suggestionsList ? "" : undefined}
      onKeyDown={(event) => {
        if (inline && isFocused && event.key === "Escape") {
          setIsFocused(false);
        }
      }}
      onBlur={(event) => {
        if (
          inline &&
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsFocused(false);
        }
      }}
      className={
        inline
          ? "grid min-w-0 grid-cols-[1.125rem_minmax(0,1fr)_2rem] items-center gap-x-3 rounded-2xl border border-foreground/10 bg-muted/50 px-3 py-2 focus-within:border-[#705282] dark:focus-within:border-[#ffd54d]"
          : `${fieldShellClass} relative ${geoError ? "!h-auto min-h-16" : ""}`
      }
    >
      <MapPin
        aria-hidden
        className={
          inline
            ? "row-start-1 row-span-2 h-5 w-5 text-[#563963] dark:text-[#ffd54d]"
            : fieldIconClass
        }
      />
      <label
        htmlFor={inputId}
        className={
          inline
            ? "col-start-2 row-start-1 text-xs font-semibold text-muted-foreground"
            : fieldLabelClass
        }
      >
        {labels.label}
      </label>
      <Input
        id={inputId}
        list={inline ? undefined : suggestionId}
        onClick={inline ? () => setIsFocused(true) : undefined}
        autoComplete={inline ? "off" : undefined}
        value={value}
        onChange={(event) => updateLocation(event.target.value)}
        onFocus={() => {
          setIsFocused(true);
        }}
        className={
          inline
            ? "col-start-2 row-start-2 h-7 min-w-0 border-0 bg-transparent p-0 text-base font-semibold tracking-tight shadow-none placeholder:font-normal focus-visible:ring-0"
            : fieldControlClass
        }
        placeholder={labels.placeholder}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={
          inline
            ? "col-start-3 row-span-2 row-start-1 h-9 w-9 rounded-full bg-card text-foreground shadow-sm hover:bg-[#ffd54d] hover:text-[#211529]"
            : "col-start-3 row-span-2 row-start-1 h-8 w-8 self-center rounded-md"
        }
        onClick={() => {
          setIsFocused(false);
          detectCurrentLocation();
        }}
        aria-label={labels.useCurrent}
        title={labels.useCurrent}
      >
        {isLocating ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LocateFixed className="h-4 w-4" />
        )}
      </Button>
      <datalist id={suggestionId}>
        {cities.map((city) => (
          <option key={city.slug} value={city.name} />
        ))}
        {manualLocationSuggestions.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>
      {hasMounted && suggestionsList
        ? inline
          ? suggestionsList
          : createPortal(suggestionsList, document.body)
        : null}
      {status ? (
        <span className="sr-only" aria-live="polite">
          {status}
        </span>
      ) : null}
      {geoError && (
        <div className="col-span-full mt-2 text-sm">
          {geoError === "permission" ? <LocationPermissionHelp locale={locale} />
            : <p role="status">{geoError === "unavailable" ? labels.unavailable : labels.denied}</p>}
        </div>
      )}
    </div>
  );
}
