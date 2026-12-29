import { BusinessReviews } from "@/components/business-reviews";
import type { Metadata } from "next";
import { cache } from "react";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { notFound } from "next/navigation";
import {
  ExternalLink,
  Globe2,
  Instagram,
  Languages,
  MapPin,
  Phone,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

import { UnclaimedListing } from "@/components/unclaimed-listing";
import { isUnclaimed, listingCopy } from "../../../../shared/listing-requests";
import { BusinessContentCards } from "@/components/business-content-cards";
import { BusinessLogo } from "@/components/business-logo";
import { BusinessProfileActions } from "@/components/business-profile-actions";
import { BusinessViewTracker } from "@/components/business-view-tracker";
import { ContactAccessCard } from "@/components/contact-access-card";
import { AnalyticsLink } from "@/components/analytics-link";
import { MapEmbed } from "@/components/map-embed";
import { MessageBusinessButton } from "@/components/message-business-button";
import { SaveBusinessButton } from "@/components/save-business-button";
import { ShareBusinessButton } from "@/components/share-business-button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getDirectoryBusiness } from "@/lib/directory-data";
import { copy, localizeBusiness } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/supabase/auth";
import {
  formatExternalUrl,
  formatInstagramHandle,
  formatLocationParts,
  getInstagramUrl,
} from "@/lib/utils";
import type { Business, BusinessContentItem } from "@/lib/types";

type BusinessProfilePageProps = {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<{
    reviews?: string;
    from?: string;
    matchReason?: string;
    position?: string;
    searchQuery?: string;
    score?: string;
  }>;
};

export function generateStaticParams() {
  return [];
}

// Both metadata and the page use the same request-scoped profile lookup.
const getProfile = cache(async (slug: string) => {
  const user = await getCurrentUser();
  const business = await getDirectoryBusiness(slug, user?.id);
  return { business, user };
});

export async function generateMetadata({
  params,
}: BusinessProfilePageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const labels = copy[locale].business;
  const { business } = await getProfile(slug);

  if (!business) {
    return {
      title: labels.metadataFallback,
    };
  }

  const localizedBusiness = localizeBusiness(business, locale);

  return {
    title: labels.metadataTitle(localizedBusiness.name, localizedBusiness.city),
    description: localizedBusiness.description,
    alternates: {
      canonical: `/business/${business.slug}`,
    },
    openGraph: {
      title: `${business.name} | Kolo`,
      description: localizedBusiness.description,
    },
  };
}

export default async function BusinessProfilePage({
  params,
  searchParams,
}: BusinessProfilePageProps) {
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const locale = await getRequestLocale();
  const labels = copy[locale];
  const { user, business: rawBusiness } = await getProfile(slug);

  if (!rawBusiness) {
    notFound();
  }

  const isOwner = Boolean(
    user && rawBusiness.ownerId && rawBusiness.ownerId === user.id,
  );
  const canViewContacts = Boolean(user);
  const dashboardHref = rawBusiness.registrationId
    ? `/dashboard?view=business#business-${rawBusiness.registrationId}`
    : "/dashboard";
  const business = localizeBusiness(rawBusiness, locale);
  const instagramUrl = rawBusiness.instagram
    ? getInstagramUrl(rawBusiness.instagram)
    : "";
  const websiteUrl = rawBusiness.website
    ? getWebsiteUrl(rawBusiness.website)
    : "";
  const instagramHandle = rawBusiness.instagram
    ? formatInstagramHandle(rawBusiness.instagram)
    : "";
  const locationLabel = formatLocationParts(
    business.neighborhood,
    business.city,
  );
  const addressMapUrl = business.address
    ? getGoogleMapsSearchUrl(formatLocationParts(business.address, business.city))
    : "";
  const servesAllCanadaLabel =
    locale === "uk" ? "Онлайн · по всій Канаді" : "Online · Canada-wide";
  const categoryHref = rawBusiness.citySlug
    ? `/${rawBusiness.citySlug}/${rawBusiness.categorySlug}`
    : `/search?category=${rawBusiness.categorySlug}&near=${encodeURIComponent(
        business.city,
      )}`;
  const nextPath = `/business/${rawBusiness.slug}`;
  const contentLabels = getBusinessContentLabels(locale);
  const followerCount = rawBusiness.followerCount ?? 0;
  const followerLabel = getFollowerLabel(followerCount, locale);
  const serviceItems = (business.contentItems ?? []).filter(
    (item) => item.type === "service",
  );
  const eventItems = (business.contentItems ?? []).filter(
    (item) => item.type === "event",
  );
  const productItems = (business.contentItems ?? []).filter(
    (item) => item.type === "product",
  );
  const searchMatchReason = isSearchMatchReason(resolvedSearchParams.matchReason)
    ? resolvedSearchParams.matchReason
    : "match";
  const searchPosition = Number(resolvedSearchParams.position);
  const searchScore = Number(resolvedSearchParams.score);
  const searchQuery = getSearchParamValue(resolvedSearchParams.searchQuery);
  const searchMetadata =
    resolvedSearchParams.from === "search" &&
    Number.isInteger(searchPosition) &&
    searchPosition > 0
      ? {
          homeSection: "search",
          position: searchPosition,
          recommendationReason: searchMatchReason,
          relevanceScore: Number.isFinite(searchScore) ? searchScore : 0,
          searchQuery: searchQuery.slice(0, 120),
          source: "search",
        }
      : undefined;

  return (
    <article>
      <BusinessViewTracker
        businessId={rawBusiness.id}
        businessName={rawBusiness.name}
        businessSlug={rawBusiness.slug}
        categorySlug={rawBusiness.categorySlug}
        city={rawBusiness.city}
        metadata={searchMetadata}
      />
      <section className="container pb-12 pt-4 sm:pt-6">
        <nav aria-label={labels.common.home} className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-muted-foreground [overflow-wrap:anywhere]">
          <Link href="/" className="hover:text-foreground">{labels.common.home}</Link>
          <span aria-hidden>/</span>
          <Link href={categoryHref} loadingName={business.category} className="hover:text-foreground">{business.city} · {business.category}</Link>
        </nav>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="min-w-0 rounded-[1.75rem] bg-[#f1ebf6] p-5 text-[#211529] dark:bg-[#33243f] dark:text-white sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-[1.25rem] bg-[#ffd54d] text-2xl font-black text-[#211529] sm:size-20">
                  <span aria-hidden>{business.name.slice(0, 2).toUpperCase()}</span>
                  <BusinessLogo loading="eager" className="absolute inset-0 size-full rounded-none bg-white shadow-none ring-0" logoUrl={business.logoUrl} name={business.name} />
                </div>
                <div className="hidden min-w-0 [overflow-wrap:anywhere] sm:block">
                  <Link href={categoryHref} loadingName={business.category} className="font-bold hover:underline [overflow-wrap:anywhere]">{business.category}</Link>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-medium opacity-75"><MapPin className="size-4 shrink-0" />{locationLabel}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2 [&_button]:rounded-full [&_a]:rounded-full">
                <ShareBusinessButton businessName={business.name} href={nextPath} locale={locale} />
                <SaveBusinessButton businessId={rawBusiness.id} canSave={canViewContacts} isSaved={rawBusiness.isSaved} locale={locale} slug={rawBusiness.slug} />
              </div>
            </div>
            <h1 className="mt-5 text-[clamp(2rem,4.5vw,3.75rem)] font-extrabold leading-[1.06] tracking-[-0.045em] [overflow-wrap:anywhere]">{business.name}</h1>
            <p className="mt-2 text-sm font-semibold sm:hidden"><Link href={categoryHref} loadingName={business.category}>{business.category}</Link> · {locationLabel}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold empty:hidden [&_svg]:size-4">
              {isUnclaimed(rawBusiness) ? (
                <span className="rounded-full border border-current/20 bg-white/50 px-3 py-2 dark:bg-black/20">{listingCopy[locale].badge}</span>
              ) : business.verifiedAt && rawBusiness.ownerId ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd54d] px-3 py-2 text-[#211529]"><ShieldCheck />{labels.business.verified}</span>
              ) : null}
              {business.servesAllCanada ? <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 px-3 py-2"><Globe2 />{servesAllCanadaLabel}</span> : null}
              {followerCount > 0 ? <span className="inline-flex items-center gap-1.5 px-1"><UsersRound />{followerLabel}</span> : null}
            </div>
          </div>
          <aside id="contact" className="min-w-0 scroll-mt-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-stretch">
            <div className="rounded-[1.6rem] border border-foreground/10 bg-card p-4 shadow-sm sm:p-5 lg:sticky lg:top-28 [&_svg]:shrink-0">
              {canViewContacts ? <h2 className="text-xl font-extrabold tracking-tight">{labels.common.contact}</h2> : null}
              {rawBusiness.ownerId ? <div className="mt-3 first:mt-0">
                <MessageBusinessButton
                  businessId={rawBusiness.id}
                  businessOwnerId={rawBusiness.ownerId}
                  isOwner={isOwner}
                  isSignedIn={canViewContacts}
                  locale={locale}
                  slug={rawBusiness.slug}
                />
              </div> : null}
              {canViewContacts ? (business.phone || websiteUrl || instagramUrl || business.address ? (
                <div className="mt-3 grid gap-2 text-sm font-semibold">
                  {business.phone ? (
                    <AnalyticsLink
                      analytics={{
                        businessId: rawBusiness.id,
                        businessName: business.name,
                        businessSlug: business.slug,
                        contactType: "phone",
                        surface: "business_profile_contact",
                      }}
                      href={`tel:${business.phone}`}
                      className="flex items-center gap-3 min-w-0 rounded-2xl bg-muted/60 p-3 [overflow-wrap:anywhere] transition hover:bg-[#ffd54d]/20"
                    >
                      <Phone className="h-4 w-4 text-primary" />
                      {business.phone}
                    </AnalyticsLink>
                  ) : null}
                  {business.website && websiteUrl ? (
                    <AnalyticsLink
                      analytics={{
                        businessId: rawBusiness.id,
                        businessName: business.name,
                        businessSlug: business.slug,
                        contactType: "website",
                        surface: "business_profile_contact",
                      }}
                      className="flex items-center gap-3 min-w-0 rounded-2xl bg-muted/60 p-3 [overflow-wrap:anywhere] transition hover:bg-[#ffd54d]/20"
                      href={websiteUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Globe2 className="h-4 w-4 text-primary" />
                      {formatExternalUrl(business.website)}
                      <ExternalLink className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                    </AnalyticsLink>
                  ) : null}
                  {business.instagram ? (
                    <AnalyticsLink
                      analytics={{
                        businessId: rawBusiness.id,
                        businessName: business.name,
                        businessSlug: business.slug,
                        contactType: "instagram",
                        surface: "business_profile_contact",
                      }}
                      href={instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 min-w-0 rounded-2xl bg-muted/60 p-3 [overflow-wrap:anywhere] transition hover:bg-[#ffd54d]/20"
                    >
                      <Instagram className="h-4 w-4 text-primary" />
                      {instagramHandle}
                      <ExternalLink className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                    </AnalyticsLink>
                  ) : null}
                  {business.address ? (
                    <AnalyticsLink
                      analytics={{
                        businessId: rawBusiness.id,
                        businessName: business.name,
                        businessSlug: business.slug,
                        contactType: "route",
                        surface: "business_profile_contact",
                      }}
                      className="flex items-start gap-3 min-w-0 rounded-2xl bg-muted/60 p-3 [overflow-wrap:anywhere] transition hover:bg-[#ffd54d]/20"
                      href={addressMapUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                      <span>{business.address}</span>
                      <ExternalLink className="ml-auto mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                    </AnalyticsLink>
                  ) : null}
                </div>
              ) : !rawBusiness.ownerId ? <p className="mt-3 text-sm text-muted-foreground">{locale === "uk" ? "Контактів поки немає." : "No contact details added yet."}</p> : null) : (
                <ContactAccessCard
                  className="bg-transparent px-0 pb-0 pt-4 first:pt-0 dark:bg-transparent [&>div]:flex-row [&>div]:items-start"
                  locale={locale}
                  nextPath={nextPath}
                />
              )}
              {isUnclaimed(rawBusiness) && (
                <UnclaimedListing businessId={rawBusiness.id} name={business.name} locale={locale} />
              )}
              {isOwner ? (
                <>
                  <Separator className="my-5" />
                  <BusinessProfileActions
                    dashboardHref={dashboardHref}
                    locale={locale}
                  />
                </>
              ) : null}
            </div>
          </aside>
          <div className="grid min-w-0 gap-8 [overflow-wrap:anywhere] lg:col-start-1 lg:row-start-2">
            {serviceItems.length > 0 ? (
              <BusinessContentSection
                id="services"
                business={business}
                canViewContacts={canViewContacts}
                items={serviceItems}
                labels={contentLabels}
                locale={locale}
                nextPath={nextPath}
                title={contentLabels.services}
              />
            ) : null}
            {eventItems.length > 0 ? (
              <BusinessContentSection
                id="events"
                business={business}
                canViewContacts={canViewContacts}
                items={eventItems}
                labels={contentLabels}
                locale={locale}
                nextPath={nextPath}
                title={contentLabels.events}
              />
            ) : null}
            {productItems.length > 0 ? (
              <BusinessContentSection
                id="products"
                business={business}
                canViewContacts={canViewContacts}
                items={productItems}
                labels={contentLabels}
                locale={locale}
                nextPath={nextPath}
                title={contentLabels.products}
              />
            ) : null}
            {business.longDescription ? <div id="about" className="scroll-mt-28">
              <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">{labels.business.about}</h2>
              <p className="mt-3 max-w-3xl whitespace-pre-line text-base leading-7 text-foreground/80 [overflow-wrap:anywhere]">
                {business.longDescription}
              </p>
            </div> : null}
            {business.languages.length ? <div>
              <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">
                {labels.business.languages}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {business.languages.map((language) => (
                  <Badge key={language} variant="outline" className="rounded-full bg-muted px-3 py-1.5">
                    <Languages className="mr-1.5 h-3.5 w-3.5" />
                    {language}
                  </Badge>
                ))}
              </div>
            </div> : null}
            {business.tags.length ? <div>
              <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">{labels.business.tags}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {business.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="max-w-full rounded-full px-3 py-1.5 [overflow-wrap:anywhere]">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div> : null}
            {business.address && canViewContacts ? <div id="location" className="scroll-mt-28">
              <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">{labels.business.location}</h2>
              <AnalyticsLink
                analytics={{
                  businessId: rawBusiness.id,
                  businessName: business.name,
                  businessSlug: business.slug,
                  contactType: "route",
                  surface: "business_profile_location",
                }}
                className="mt-2 inline-flex max-w-full items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-primary [overflow-wrap:anywhere]"
                href={addressMapUrl}
                rel="noreferrer"
                target="_blank"
              >
                {business.address}
                <ExternalLink className="h-3.5 w-3.5" />
              </AnalyticsLink>
              <div className="mt-4 overflow-hidden rounded-[1.5rem] border border-foreground/10 bg-card">
                <MapEmbed
                  query={rawBusiness.address}
                  title={labels.business.mapTitle(business.name)}
                  className="h-80 w-full"
                />
              </div>
            </div> : null}
          </div>
        </div>
      </section>
      <div className="container mb-10"><BusinessReviews businessId={rawBusiness.id} slug={slug} userId={user?.id} locale={locale}
        page={Math.min(10000, Math.max(1, parseInt(String(resolvedSearchParams.reviews),10)||1))}/></div>
    </article>
  );
}

function getSearchParamValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function BusinessContentSection({
  id,
  business,
  canViewContacts,
  items,
  labels,
  locale,
  nextPath,
  title,
}: {
  id: string;
  business: Pick<
    Business,
    | "address"
    | "category"
    | "city"
    | "id"
    | "instagram"
    | "logoUrl"
    | "name"
    | "phone"
    | "slug"
    | "website"
  >;
  canViewContacts: boolean;
  items: BusinessContentItem[];
  labels: ReturnType<typeof getBusinessContentLabels>;
  locale: "uk" | "en";
  nextPath: string;
  title: string;
}) {
  return (
    <section id={id} className="min-w-0 scroll-mt-28">
      <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">{title}</h2>
      <div className="mt-3">
        <BusinessContentCards
          canViewContacts={canViewContacts}
          entries={items.map((item) => ({ business, item }))}
          labels={labels}
          locale={locale}
          nextPath={nextPath}
        />
      </div>
    </section>
  );
}

function getBusinessContentLabels(locale: "uk" | "en") {
  return locale === "uk"
    ? {
        services: "Послуги",
        events: "Події",
        products: "Продукти",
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
        signIn: "Увійти",
        businessContacts: "Контакти бізнесу",
      }
    : {
        services: "Services",
        events: "Events",
        products: "Products",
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
        signIn: "Sign in",
        businessContacts: "Business contacts",
      };
}

function getGoogleMapsSearchUrl(value: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    value,
  )}`;
}

function getWebsiteUrl(value: string) {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return "";
  }

  return /^https?:\/\//i.test(trimmedValue)
    ? trimmedValue
    : `https://${trimmedValue}`;
}

function getFollowerLabel(count: number, locale: "uk" | "en") {
  const safeCount = Math.max(0, count);

  if (locale === "uk") {
    return `${safeCount} ${safeCount === 1 ? "підписник" : "підписників"}`;
  }

  return `${safeCount} ${safeCount === 1 ? "follower" : "followers"}`;
}

function isSearchMatchReason(
  value: string | undefined,
): value is "name" | "keyword" | "content" | "category" | "description" | "typo" | "match" {
  return [
    "name",
    "keyword",
    "content",
    "category",
    "description",
    "typo",
    "match",
  ].includes(value ?? "");
}
