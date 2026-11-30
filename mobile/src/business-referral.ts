import type { Locale } from "./types";

const PUBLIC_WEB_URL = (
  process.env.EXPO_PUBLIC_WEB_URL ?? "https://koloapp.ca"
).replace(/\/+$/, "");

export const businessReferralCampaign = "business-referrals";

type BusinessReferralIdentity = {
  city: string;
  id: string;
  name: string;
  slug: string;
};

export type BusinessReferralKit = {
  message: string;
  referralUrl: string;
};

const cyrillicTransliteration: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie",
  ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "i", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "iu", я: "ia",
};

function getBusinessReferralCode({ id, name }: BusinessReferralIdentity) {
  const readableName = [...name.toLowerCase()]
    .map((character) => cyrillicTransliteration[character] ?? character)
    .join("")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 44);
  const suffix = id.split("-")[0] ?? id;

  return `business-${readableName || "business"}-${suffix}`;
}

export function createBusinessReferralKit(
  business: BusinessReferralIdentity,
  locale: Locale,
): BusinessReferralKit {
  const query = [
    ["utm_source", "business"],
    ["utm_medium", "referral"],
    ["utm_campaign", businessReferralCampaign],
    ["utm_content", "business-profile"],
    ["partner", getBusinessReferralCode(business)],
    ["kolo_city", business.city],
  ]
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");
  const referralUrl = `${PUBLIC_WEB_URL}/business/${encodeURIComponent(
    business.slug,
  )}?${query}`;
  const message =
    locale === "uk"
      ? `Ми є на Kolo — платформі українського бізнесу в Канаді. Знайдіть ${business.name} тут: ${referralUrl}`
      : `We are on Kolo, a platform for Ukrainian businesses in Canada. Find ${business.name} here: ${referralUrl}`;

  return {
    message,
    referralUrl,
  };
}
