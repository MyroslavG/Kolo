export type AcquisitionAttribution = {
  campaign?: string;
  city?: string;
  content?: string;
  landingPath?: string;
  medium?: string;
  partner?: string;
  referrerDomain?: string;
  source: string;
  term?: string;
};

const attributionStorageKey = "kolo-acquisition-attribution-v1";
const maxValueLength = 120;

export function getWebAcquisitionAttribution(): AcquisitionAttribution {
  const stored = readStoredAttribution();

  if (stored) {
    return stored;
  }

  const searchParams = new URLSearchParams(window.location.search);
  const referrerDomain = getReferrerDomain(document.referrer);
  const attribution: AcquisitionAttribution = {
    campaign: normalizeValue(searchParams.get("utm_campaign")),
    city: normalizeValue(searchParams.get("kolo_city"), false),
    content: normalizeValue(searchParams.get("utm_content")),
    landingPath: window.location.pathname,
    medium: normalizeValue(searchParams.get("utm_medium")),
    partner: normalizeValue(
      searchParams.get("partner") ?? searchParams.get("kolo_partner"),
    ),
    referrerDomain,
    source:
      normalizeValue(searchParams.get("utm_source")) ??
      (referrerDomain ? "referral" : "direct"),
    term: normalizeValue(searchParams.get("utm_term")),
  };

  try {
    window.localStorage.setItem(attributionStorageKey, JSON.stringify(attribution));
  } catch {
    // Analytics should still work if storage is unavailable.
  }

  return attribution;
}

export function getAcquisitionMetadata(
  attribution: AcquisitionAttribution,
  city?: string | null,
) {
  return {
    acquisitionCampaign: attribution.campaign,
    acquisitionCity: attribution.city ?? getAttributionCity(city),
    acquisitionContent: attribution.content,
    acquisitionLandingPath: attribution.landingPath,
    acquisitionMedium: attribution.medium,
    acquisitionPartner: attribution.partner,
    acquisitionReferrerDomain: attribution.referrerDomain,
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

function readStoredAttribution() {
  try {
    const rawValue = window.localStorage.getItem(attributionStorageKey);

    if (!rawValue) {
      return null;
    }

    const value = JSON.parse(rawValue) as Partial<AcquisitionAttribution>;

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
      referrerDomain: normalizeValue(value.referrerDomain),
      source: normalizeValue(value.source) ?? "direct",
      term: normalizeValue(value.term),
    } satisfies AcquisitionAttribution;
  } catch {
    return null;
  }
}

function getReferrerDomain(referrer: string) {
  if (!referrer) {
    return undefined;
  }

  try {
    const domain = new URL(referrer).hostname.toLowerCase();

    return domain === window.location.hostname.toLowerCase()
      ? undefined
      : normalizeValue(domain);
  } catch {
    return undefined;
  }
}

function normalizePath(value?: string) {
  if (!value || !value.startsWith("/")) {
    return undefined;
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
