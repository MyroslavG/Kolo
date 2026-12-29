import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ExternalLink, Globe2, Lock, MapPin, Phone, UsersRound } from "lucide-react";

import { BusinessLogo } from "@/components/business-logo";
import { SaveBusinessButton } from "@/components/save-business-button";
import { ShareBusinessButton } from "@/components/share-business-button";
import type { Business } from "@/lib/types";
import { formatExternalUrl, formatLocationParts } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Locale } from "@/lib/i18n";
import { isUnclaimed, listingCopy } from "../../shared/listing-requests";

type BusinessCardProps = {
  business: Business;
  canViewContacts: boolean;
  priority?: boolean;
  locale: Locale;
  searchTracking?: {
    position: number;
    query: string;
  };
};

export function BusinessCard({
  business,
  canViewContacts,
  locale,
  priority = false,
  searchTracking,
}: BusinessCardProps) {
  const hasContactPreview = Boolean(business.phone || business.website);
  const distanceLabel =
    typeof business.distanceInKm === "number"
      ? `${business.distanceInKm} km`
      : "";
  const locationLabel = formatLocationParts(
    business.neighborhood,
    business.city,
  );
  const servesAllCanadaLabel =
    locale === "uk" ? "Онлайн · по всій Канаді" : "Online · Canada-wide";
  const contactLockedLabel =
    locale === "uk"
      ? "Увійдіть, щоб побачити контакти"
      : "Sign in to view contact details";
  const followerCount = business.followerCount ?? 0;
  const followerLabel = getFollowerLabel(followerCount, locale);
  const evidence = business.searchMatch?.evidence;
  const descriptionPreview = truncateText(business.description, 150);
  const businessHref = searchTracking
    ? `/business/${business.slug}?${new URLSearchParams({
        from: "search",
        matchReason: business.searchMatch?.reason ?? "match",
        position: String(searchTracking.position),
        searchQuery: searchTracking.query.slice(0, 120),
        score: String(business.searchMatch?.score ?? 0),
      }).toString()}`
    : `/business/${business.slug}`;

  return (
    <Card className="group relative flex min-w-0 flex-col overflow-hidden active:border-[#ffd54d] motion-safe:active:scale-[0.99] rounded-[1.5rem] border-foreground/10 bg-card shadow-sm transition hover:border-[#705282]/40 hover:shadow-[0_8px_24px_#21152910]">
      <Link
        href={businessHref}
        loadingName={business.name}
        className="absolute inset-0 z-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label={business.name}
      />
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1 [&_a]:rounded-full [&_button]:rounded-full">
        <ShareBusinessButton
          businessName={business.name}
          href={`/business/${business.slug}`}
          locale={locale}
        />
        <SaveBusinessButton
          businessId={business.id}
          canSave={canViewContacts}
          isSaved={business.isSaved}
          locale={locale}
          slug={business.slug}
        />
      </div>
      <CardContent className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex min-h-10 items-center gap-2 pr-[5.25rem]">
          <BusinessLogo
            className="h-10 w-10 rounded-xl bg-white ring-0"
            loading={priority ? "eager" : "lazy"}
            logoUrl={business.logoUrl}
            name={business.name}
          />
          <Badge variant="outline" className="min-w-0 rounded-full border-0 bg-[#f1ebf6] py-1 text-[#563963] dark:bg-[#432d51] dark:text-[#ffe384]">
            <span className="truncate">{business.category}</span>
          </Badge>
        </div>
        <div>
          <div className="flex items-start justify-between gap-3">
            <span className="line-clamp-2 min-w-0 text-[1.4rem] font-extrabold leading-tight tracking-[-0.035em] [overflow-wrap:anywhere] transition group-hover:text-[#624373] dark:group-hover:text-[#ffd54d]">
              {business.name}
            </span>
            {distanceLabel ? (
              <span className="shrink-0 rounded-full bg-[#ffd54d]/25 px-2 py-1 text-xs font-bold">
                {distanceLabel}
              </span>
            ) : null}
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            {isUnclaimed(business) && <span className="text-xs font-semibold">{listingCopy[locale].badge}</span>}
            {followerCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <UsersRound className="h-3.5 w-3.5" />
                {followerLabel}
              </span>
            ) : null}
            {business.servesAllCanada ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Globe2 className="h-3.5 w-3.5" />
                {servesAllCanadaLabel}
              </span>
            ) : null}
            {locationLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {locationLabel}
              </span>
            ) : null}
          </p>
          {evidence ? (
            <p className="mt-3 text-sm leading-6 [overflow-wrap:anywhere]">
              <span className="font-bold">{locale === "uk" ? "З профілю" : "From the listing"}</span> «{evidence}»
            </p>
          ) : (
            <p
              className="mt-3 line-clamp-2 text-sm leading-6 [overflow-wrap:anywhere] text-muted-foreground"
              title={business.description}
            >
              {descriptionPreview}
            </p>
          )}
        </div>
        {hasContactPreview && canViewContacts ? (
          <div className="grid mt-auto gap-2 border-t border-foreground/10 pt-3 text-sm text-muted-foreground">
            {business.phone ? (
              <span className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                {business.phone}
              </span>
            ) : null}
            {business.website ? (
              <span className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
                <ExternalLink className="h-4 w-4 text-primary" />
                {formatExternalUrl(business.website)}
              </span>
            ) : null}
          </div>
        ) : null}
        {hasContactPreview && !canViewContacts ? (
          <div className="flex items-center mt-auto gap-2 border-t border-foreground/10 pt-3 text-sm font-bold text-muted-foreground">
            <Lock className="h-4 w-4 text-primary" />
            {contactLockedLabel}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function truncateText(text: string, maxLength: number) {
  const trimmedText = text.trim();

  if (trimmedText.length <= maxLength) {
    return trimmedText;
  }

  return `${trimmedText.slice(0, maxLength).trimEnd()}...`;
}

function getFollowerLabel(count: number, locale: Locale) {
  const safeCount = Math.max(0, count);

  if (locale === "uk") {
    return `${safeCount} ${safeCount === 1 ? "підписник" : "підписників"}`;
  }

  return `${safeCount} ${safeCount === 1 ? "follower" : "followers"}`;
}
