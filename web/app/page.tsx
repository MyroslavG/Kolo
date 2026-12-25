import localFont from "next/font/local";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowUpRight } from "lucide-react";

import { BusinessContentCards } from "@/components/business-content-cards";
import { BusinessSpotlight } from "@/components/business-spotlight";
import { HomeCategories } from "@/components/home-categories";
import { OfficialKoloEventCard } from "@/components/official-kolo-event-card";
import { RoboBroCampaignCard } from "@/components/robobro-campaign-card";
import { SearchLauncher } from "@/components/search-launcher";

import { categories, cities } from "@/lib/data";
import { rankBusinesses } from "@/lib/business-ranking";
import { getDirectoryBusinesses, getHomepagePhotos } from "@/lib/directory-data";
import { copy, localizeCategories, localizeCities } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import { isKoloSummerPartyVisible } from "@/lib/official-events";
import { getCurrentUser } from "@/lib/supabase/auth";
import type { Business } from "@/lib/types";
import { HomeRetention } from "@/components/home-retention";

const onest = localFont({
  src: "../public/onest.ttf",
  weight: "100 900",
  display: "swap",
});

export default async function HomePage() {
  const locale = await getRequestLocale();
  const user = await getCurrentUser();
  const canViewContacts = Boolean(user);
  const contentLabels = getHomeContentLabels(locale);
  const localizedCities = localizeCities(cities, locale).map((city) => ({
    ...city,
    summary: "",
  }));
  const localizedCategories = localizeCategories(categories, locale);
  const [directoryBusinesses, photos] = await Promise.all([
    getDirectoryBusinesses(undefined, { contentItemsLimit: 12 }),
    getHomepagePhotos(),
  ]);
  const photoByRegistration = new Map(
    photos.map(({ registrationId, src }) => [registrationId, src]),
  );
  const slides = rankBusinesses(directoryBusinesses).flatMap((business) => {
    if (!business.registrationId || !business.slug) return [];
    const src = photoByRegistration.get(business.registrationId);
    if (!src) return [];
    const city = localizedCities.find((entry) => entry.slug === business.citySlug);
    return [{
      name: business.name,
      slug: business.slug,
      city: city?.name || business.city,
      src,
      category: business.categorySlug,
    }];
  });
  const featuredContentItems = getFeaturedContentItems(directoryBusinesses, 6);
  const hasOfficialEvent = isKoloSummerPartyVisible();

  return (
    <div className={onest.className}>
      <section className="relative -mt-16 isolate flex min-h-[100svh] items-center overflow-hidden bg-[#211529] text-white">
        <BusinessSpotlight slides={slides} locale={locale}>
          <SearchLauncher
            cities={localizedCities}
            categories={localizedCategories}
            locale={locale}
            className="max-sm:gap-2 max-sm:pl-3"
            placeholder={copy[locale].home.searchPrompt}
            tone="hero"
          />
        </BusinessSpotlight>
      </section>

      {user ? (
        <div className="container pt-8 empty:hidden">
          <HomeRetention userId={user.id} locale={locale} />
        </div>
      ) : null}

      {hasOfficialEvent ? (
        <section className="container py-10 md:py-12">
          <OfficialKoloEventCard locale={locale} />
        </section>
      ) : null}

      <HomeCategories
        categories={localizedCategories}
        locale={locale}
        photos={slides.map(({ category, src }) => ({ category, src }))}
      />

      {featuredContentItems.length > 0 ? (
        <section className="container pb-12 md:pb-16">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {contentLabels.title}
            </h2>
            <Link className="flex shrink-0 items-center gap-1 text-sm font-bold hover:underline" href="/feed">
              {copy[locale].header.feed}
              <ArrowUpRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
          <BusinessContentCards
            layout="rail"
            canViewContacts={canViewContacts}
            entries={featuredContentItems}
            labels={contentLabels}
            locale={locale}
            nextPath="/"
            showBusinessName
          />
        </section>
      ) : null}
      <section className="container pb-12 md:pb-16">
        <RoboBroCampaignCard locale={locale} placement="home" />
      </section>

    </div>
  );
}

function getFeaturedContentItems(businesses: Business[], limit: number) {
  return businesses
    .flatMap((business) =>
      (business.contentItems ?? []).map((item) => ({ business, item })),
    )
    .sort((firstItem, secondItem) => {
      const firstTime = new Date(firstItem.item.createdAt ?? 0).getTime();
      const secondTime = new Date(secondItem.item.createdAt ?? 0).getTime();

      return secondTime - firstTime;
    })
    .slice(0, limit);
}

function getHomeContentLabels(locale: "uk" | "en") {
  return locale === "uk"
    ? {
        title: "Нове на Kolo",
        contactSignInText:
          "Контакти, локацію та посилання видно лише після входу.",
        contactSignInTitle: "Увійдіть, щоб побачити контакти",
        service: "Послуга",
        event: "Подія",
        product: "Продукт",
        available: "В наявності",
        outOfStock: "Немає в наявності",
        free: "Безкоштовно",
        link: "Посилання",
        online: "Онлайн",
        businessContacts: "Контакти бізнесу",
        signIn: "Увійти",
      }
    : {
        title: "New on Kolo",
        contactSignInText:
          "Contacts, location, and external links are visible after sign-in.",
        contactSignInTitle: "Sign in to view contacts",
        service: "Service",
        event: "Event",
        product: "Product",
        available: "Available",
        outOfStock: "Out of stock",
        free: "Free",
        link: "Link",
        online: "Online",
        businessContacts: "Business contacts",
        signIn: "Sign in",
      };
}
