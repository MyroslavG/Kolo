import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";

export type MobileAcquisitionAttribution = {
  campaign?: string;
  city?: string;
  content?: string;
  landingPath?: string;
  medium?: string;
  partner?: string;
  source: string;
  term?: string;
};

const attributionStorageKey = "kolo-acquisition-attribution-v1";
const maxValueLength = 120;

export async function getMobileAcquisitionAttribution() {
  const stored = await readStoredAttribution();

  if (stored) {
    return stored;
  }

  return captureMobileAttribution(await Linking.getInitialURL());
}

export async function captureMobileAttribution(url: string | null) {
  const stored = await readStoredAttribution();

  if (stored) {
    return stored;
  }

  const parsedUrl = url ? Linking.parse(url) : null;
  const attribution: MobileAcquisitionAttribution = {
    campaign: normalizeValue(getQueryValue(parsedUrl?.queryParams?.utm_campaign)),
    city: normalizeValue(getQueryValue(parsedUrl?.queryParams?.kolo_city), false),
    content: normalizeValue(getQueryValue(parsedUrl?.queryParams?.utm_content)),
    landingPath: normalizePath(parsedUrl?.path),
    medium: normalizeValue(getQueryValue(parsedUrl?.queryParams?.utm_medium)),
    partner: normalizeValue(
      getQueryValue(parsedUrl?.queryParams?.partner) ??
        getQueryValue(parsedUrl?.queryParams?.kolo_partner),
    ),
    source:
      normalizeValue(getQueryValue(parsedUrl?.queryParams?.utm_source)) ??
      "direct",
    term: normalizeValue(getQueryValue(parsedUrl?.queryParams?.utm_term)),
  };

  await AsyncStorage.setItem(attributionStorageKey, JSON.stringify(attribution));

  return attribution;
}

export function getMobileAcquisitionMetadata(
  attribution: MobileAcquisitionAttribution,
  city?: string | null,
) {
  return {
    acquisitionCampaign: attribution.campaign,
    acquisitionCity: attribution.city ?? getAttributionCity(city),
    acquisitionContent: attribution.content,
    acquisitionLandingPath: attribution.landingPath,
    acquisitionMedium: attribution.medium,
    acquisitionPartner: attribution.partner,
    acquisitionSource: attribution.source,
    acquisitionTerm: attribution.term,
  };
}

export function getAttributionCity(city?: string | null) {
  const normalized = normalizeValue(city, false);

  if (!normalized) {
    return undefined;
  }

  const comparableValue = normalized.toLowerCase();

  return comparableValue === "all" ||
    comparableValue === "all-canada" ||
    comparableValue === "all canada"
    ? undefined
    : normalized;
}

async function readStoredAttribution() {
  try {
    const rawValue = await AsyncStorage.getItem(attributionStorageKey);

    if (!rawValue) {
      return null;
    }

    const value = JSON.parse(rawValue) as Partial<MobileAcquisitionAttribution>;

    if (!value.source) {
      return null;
    }

    return {
      campaign: normalizeValue(value.campaign),
      city: normalizeValue(value.city, false),
      content: normalizeValue(value.content),
      landingPath: normalizePath(value.landingPath),
      medium: normalizeValue(value.medium),
      partner: normalizeValue(value.partner),
      source: normalizeValue(value.source) ?? "direct",
      term: normalizeValue(value.term),
    } satisfies MobileAcquisitionAttribution;
  } catch {
    return null;
  }
}

function getQueryValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizePath(value?: string | null) {
  if (!value) {
    return "app";
  }

  return value.slice(0, 500);
}

function normalizeValue(value?: string | null, lowercase = true) {
  const normalized = value?.trim().slice(0, maxValueLength);

  if (!normalized) {
    return undefined;
  }

  return lowercase ? normalized.toLowerCase() : normalized;
}
