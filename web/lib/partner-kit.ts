export const ottawaDistributionCampaign =
  "2026-12-ottawa-distribution-pilot";
export const businessReferralCampaign = "business-referrals";

type PartnerIdentity = {
  id: string;
  name: string;
};

type BusinessReferralIdentity = PartnerIdentity & {
  city: string;
  slug: string;
};

const cyrillicTransliteration: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "h",
  ґ: "g",
  д: "d",
  е: "e",
  є: "ie",
  ж: "zh",
  з: "z",
  и: "y",
  і: "i",
  ї: "i",
  й: "i",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ь: "",
  ю: "iu",
  я: "ia",
};

function getReadableName(name: string) {
  return [...name.toLowerCase()]
    .map((character) => cyrillicTransliteration[character] ?? character)
    .join("")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 44);
}

function getReferralCode({ id, name }: PartnerIdentity, prefix: string) {
  const readableName = getReadableName(name);
  const suffix = id.split("-")[0] ?? id;

  return `${prefix}-${readableName || "business"}-${suffix}`;
}

export function getPartnerCode(identity: PartnerIdentity) {
  return getReferralCode(identity, "ottawa");
}

export function getBusinessReferralCode(identity: PartnerIdentity) {
  return getReferralCode(identity, "business");
}

export function getPartnerReferralUrl(partnerCode: string) {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://koloapp.ca"
  ).replace(/\/+$/, "");
  const url = new URL(siteUrl);

  url.pathname = "/";
  url.searchParams.set("utm_source", "partner");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", ottawaDistributionCampaign);
  url.searchParams.set("partner", partnerCode);
  url.searchParams.set("kolo_city", "Ottawa");

  return url.toString();
}

export function getPartnerQrUrl(referralUrl: string) {
  return `/admin/partner-kit/qr?url=${encodeURIComponent(referralUrl)}`;
}

export function getBusinessReferralUrl({
  city,
  id,
  name,
  slug,
}: BusinessReferralIdentity) {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://koloapp.ca"
  ).replace(/\/+$/, "");
  const url = new URL(siteUrl);

  url.pathname = `/business/${encodeURIComponent(slug)}`;
  url.searchParams.set("utm_source", "business");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", businessReferralCampaign);
  url.searchParams.set("utm_content", "business-profile");
  url.searchParams.set("partner", getBusinessReferralCode({ id, name }));
  url.searchParams.set("kolo_city", city);

  return url.toString();
}

export function getBusinessReferralQrUrl(referralUrl: string) {
  return getPartnerQrUrl(referralUrl);
}
