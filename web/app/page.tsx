import localFont from "next/font/local";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowUpRight } from "lucide-react";

import { BusinessContentCards } from "@/components/business-content-cards";
import { HomeSearch } from "@/components/home-search";
import { HomeCategories } from "@/components/home-categories";
import { OfficialKoloEventCard } from "@/components/official-kolo-event-card";
import { RoboBroCampaignCard } from "@/components/robobro-campaign-card";

import { categories, cities } from "@/lib/data";
import { getDirectoryBusinesses } from "@/lib/directory-data";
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
  const home = copy[locale].home;
  const localizedCategories = localizeCategories(categories, locale);
  const directoryBusinesses = await getDirectoryBusinesses(undefined, { contentItemsLimit: 12 });
  const featuredContentItems = getFeaturedContentItems(directoryBusinesses, 6);
  const hasOfficialEvent = isKoloSummerPartyVisible();

  return (
    <div className={onest.className}>
      <section className="relative mt-[calc(0px-var(--header-height))] isolate overflow-hidden bg-[color:var(--hero-fill,#211529)] text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_95%,#543262,transparent_70%)]" />
        <div className="directory-hero container grid place-items-center pb-[calc(4rem+10dvh)] pt-24 text-center">
          <div className="w-full min-w-0 max-w-4xl">
            <h1 className="text-balance text-[clamp(2rem,min(12vw,11dvh),6.5rem)] font-extrabold leading-[1.03] tracking-[-0.05em]">
              {home.directoryTitle}{" "}
              <span className="block text-[#ffd54d]">{home.directoryLocation}</span>
            </h1>
            <p className="mx-auto mt-8 max-w-xl text-balance sm:mt-10 text-base font-medium leading-relaxed text-white/85 sm:text-xl">
              {home.directorySubtitle}
            </p>
            <HomeSearch locale={locale} cities={localizeCities(cities, locale)} />
          </div>
        </div>
      </section>

      <div className="home-content">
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

        <HomeCategories categories={localizedCategories} locale={locale} />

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
