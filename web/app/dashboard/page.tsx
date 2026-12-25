import { NavigationLink as Link } from "@/components/navigation-feedback";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Bookmark,
  CalendarDays,
  MessageCircle,
  BellRing,
  Plus,
  Sparkles,
  UserRound,
} from "lucide-react";

import { SignInPanel } from "@/components/sign-in-panel";
import { authReturnPath } from "@/lib/auth-return";
import { BusinessCard } from "@/components/business-card";
import { DashboardBusinessEditor } from "@/components/dashboard-business-editor";
import { DashboardProfileEditor } from "@/components/dashboard-profile-editor";
import { SavedSearchesSection } from "@/components/saved-searches-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { categories, cities } from "@/lib/data";
import { getSavedDirectoryBusinesses } from "@/lib/directory-data";
import { localizeBusinesses, localizeCategories, localizeCities } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import type { Database } from "@/lib/supabase/database.types";
import { getCurrentUser } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Business } from "@/lib/types";
import type { Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Kolo account",
  description: "Manage your Kolo profile, saved places, searches and businesses.",
};

type Registration =
  Database["public"]["Tables"]["business_registrations"]["Row"];
type BusinessRow = Database["public"]["Tables"]["businesses"]["Row"];
type BusinessContentRow =
  Database["public"]["Tables"]["business_content_items"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type SavedSearch = Database["public"]["Tables"]["saved_searches"]["Row"];
type KoloPointsEntry = Pick<
  Database["public"]["Tables"]["kolo_points_ledger"]["Row"],
  "created_at" | "id" | "points" | "reason"
>;
type OwnerBusinessPerformance =
  Database["public"]["Functions"]["get_owner_business_performance"]["Returns"][number];
type OwnerMonthlySummary =
  Database["public"]["Functions"]["get_kolo_owner_monthly_summary"]["Returns"][number];

type OwnerProfile = {
  avatarUrl: string;
  contactEmail: string;
  googleEmail: string;
  name: string;
};

const text = {
  uk: {
    title: "Мої бізнеси",
    empty: "Додайте бізнес, щоб керувати профілем у Kolo.",
    greeting: "Вітаємо",
    ownerLabel: "Мій профіль",
    total: "Бізнесів",
    totalShort: "Усього",
    approved: "Опубліковано",
    approvedShort: "Публічні",
    pending: "На перевірці",
    pendingShort: "Перевірка",
    fallbackName: "Учасник Kolo",
    savedTitle: "Збережені бізнеси",
    savedIntro: "Профілі, які ви зберегли, щоб швидко знайти контакти.",
    savedEmpty: "Збережіть бізнес, натиснувши закладку на його картці.",
    koloPointsTitle: "Kolo Points",
    koloPointsIntro:
      "Ви отримуєте 10 Kolo Points, коли людина позначає вашу рекомендацію корисною.",
    koloPointsBalance: "Ваш баланс",
    koloPointsRecent: "Останні нарахування",
    koloPointsEmpty:
      "Коли хтось позначить вашу рекомендацію корисною, тут з’являться ваші перші Kolo Points.",
    helpfulRecommendation: "Корисна рекомендація",
  },
  en: {
    title: "My businesses",
    empty: "Add a business to manage its profile on Kolo.",
    greeting: "Welcome",
    ownerLabel: "My profile",
    total: "Businesses",
    totalShort: "Total",
    approved: "Published",
    approvedShort: "Public",
    pending: "Pending",
    pendingShort: "Pending",
    fallbackName: "Kolo member",
    savedTitle: "Saved businesses",
    savedIntro: "Return to the profiles and contact details you saved.",
    savedEmpty: "Select the bookmark on a business card to save it here.",
    koloPointsTitle: "Kolo Points",
    koloPointsIntro:
      "Earn 10 Kolo Points whenever someone marks your recommendation as helpful.",
    koloPointsBalance: "Your balance",
    koloPointsRecent: "Recent awards",
    koloPointsEmpty:
      "When someone marks your recommendation as helpful, your first Kolo Points will appear here.",
    helpfulRecommendation: "Helpful recommendation",
  },
} satisfies Record<Locale, Record<string, string>>;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string; view?: string }>;
}) {
  const params = await searchParams;
  const requestedView = params?.view;
  const personalView =
    requestedView === "saved" || requestedView === "searches" || requestedView === "points";
  const defaultView = !personalView && requestedView !== "business";
  const locale = await getRequestLocale();
  const labels = text[locale];
  const configured = isSupabaseConfigured();
  const user = configured ? await getCurrentUser() : null;
  const localizedCategories = localizeCategories(categories, locale);
  const localizedCities = localizeCities(cities, locale);
  let registrations: Registration[] = [];
  let publishedBusinessesByRegistrationId = new Map<string, BusinessRow>();
  let verifiedOwnedBusinessesByRegistrationId = new Map<string, BusinessRow>();
  let performanceByRegistrationId = new Map<
    string,
    OwnerBusinessPerformance
  >();
  const monthlyByRegistrationId = new Map<string, OwnerMonthlySummary>();
  const contentItemsByRegistrationId = new Map<string, BusinessContentRow[]>();
  let profile: ProfileRow | null = null;
  let savedBusinesses: Business[] = [];
  let savedSearches: SavedSearch[] = [];
  let koloPointsEntries: KoloPointsEntry[] = [];
  let koloPointsTotal = 0;
  let errorMessage = "";

  if (configured && user) {
    const supabase = await createClient();
    const [
      { data: profileData },
      { data, error },
      savedDirectoryBusinesses,
      savedSearchResult,
      pointsResult,
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("business_registrations")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false }),
      requestedView === "saved" || defaultView ? getSavedDirectoryBusinesses(user.id) : [],
      requestedView === "searches"
        ? supabase
            .from("saved_searches")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
        : null,
      requestedView === "points"
        ? supabase
            .from("kolo_points_ledger")
            .select("id, points, reason, created_at", { count: "exact" })
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(5)
        : null,
    ]);

    profile = profileData ?? null;
    registrations = data ?? [];
    savedBusinesses = savedDirectoryBusinesses;
    savedSearches = savedSearchResult?.data ?? [];
    koloPointsEntries = pointsResult?.data ?? [];
    koloPointsTotal = (pointsResult?.count ?? 0) * 10;
    errorMessage = error?.message ?? "";

    if (registrations.length > 0 && !personalView) {
      const { data: businesses } = await supabase
        .from("businesses")
        .select("*")
        .in(
          "registration_id",
          registrations.map((registration) => registration.id),
        );

      publishedBusinessesByRegistrationId = new Map(
        (businesses ?? [])
          .filter((business) => business.registration_id)
          .map((business) => [business.registration_id as string, business]),
      );

      const { data: verifiedOwnedBusinesses } = await supabase
        .from("businesses")
        .select("*")
        .eq("owner_id", user.id)
        .eq("status", "published")
        .not("verified_at", "is", null)
        .in(
          "registration_id",
          registrations.map((registration) => registration.id),
        );

      verifiedOwnedBusinessesByRegistrationId = new Map(
        (verifiedOwnedBusinesses ?? [])
          .filter((business) => business.registration_id)
          .map((business) => [business.registration_id as string, business]),
      );

      const performanceRows = await Promise.all(
        (verifiedOwnedBusinesses ?? [])
          .filter((business) => business.registration_id)
          .map(async (business) => {
            const [performance, monthly] = await Promise.all([
              supabase.rpc("get_owner_business_performance", {
                period_days: 30,
                target_business_id: business.id,
              }),
              supabase.rpc("get_kolo_owner_monthly_summary", { target_business_id: business.id }),
            ]);
            if (business.registration_id && monthly.data?.[0]) {
              monthlyByRegistrationId.set(business.registration_id, monthly.data[0]);
            }

            return [
              business.registration_id as string,
              performance.data?.[0] ?? null,
            ] as const;
          }),
      );

      performanceByRegistrationId = new Map(
        performanceRows.filter(
          (
            row,
          ): row is [string, OwnerBusinessPerformance] => row[1] !== null,
        ),
      );

      const { data: contentItems } = await supabase
        .from("business_content_items")
        .select("*")
        .in(
          "registration_id",
          registrations.map((registration) => registration.id),
        )
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false });

      for (const item of contentItems ?? []) {
        const items = contentItemsByRegistrationId.get(item.registration_id) ?? [];
        items.push(item);
        contentItemsByRegistrationId.set(item.registration_id, items);
      }
    }
  }

  const uk = locale === "uk";
  const view = personalView
    ? requestedView
    : requestedView === "business" || registrations.length > 0
      ? "business"
      : "saved";

  if (!user || !configured) {
    const fallback = requestedView === view ? "/dashboard?view=" + view : "/dashboard";
    return (
      <SignInPanel
        locale={locale}
        next={authReturnPath(params?.next, fallback)}
        error={configured ? undefined : "setup"}
      />
    );
  }

  const owner = getOwnerProfile(user, profile, labels.fallbackName);
  const links = [
    { icon: Bookmark, title: uk ? "Збережені бізнеси" : "Saved businesses", href: "/dashboard?view=saved", key: "saved" },
    { icon: BellRing, title: uk ? "Мої пошуки" : "Saved searches", href: "/dashboard?view=searches", key: "searches" },
    { icon: CalendarDays, title: uk ? "Збережені події" : "Saved events", href: "/events?saved=1", key: "events" },
    { icon: MessageCircle, title: uk ? "Повідомлення" : "Messages", href: "/messages", key: "messages" },
    { icon: Sparkles, title: "Kolo Points", href: "/dashboard?view=points", key: "points" },
    { icon: BriefcaseBusiness, title: labels.title, href: "/dashboard?view=business", key: "business" },
  ];

  return (
    <section className="container grid min-w-0 grid-cols-1 gap-5 pb-14 pt-4 sm:pt-6">
      <DashboardHero labels={labels} locale={locale} owner={owner} />
      <nav aria-label={uk ? "Мій кабінет" : "My account"} className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {links.map(({ icon: Icon, title, href, key }) => (
          <Link
            key={key}
            href={href}
            prefetch={false}
            aria-current={view === key ? "page" : undefined}
            className="flex min-h-14 min-w-0 items-center gap-2 rounded-2xl border border-foreground/10 bg-card px-2 text-[0.8125rem] sm:px-3 sm:text-sm font-bold leading-tight transition hover:bg-muted aria-[current=page]:border-transparent aria-[current=page]:bg-[#ffd54d] aria-[current=page]:text-[#211529] sm:justify-center"
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="min-w-0 [overflow-wrap:anywhere]">{title}</span>
          </Link>
        ))}
      </nav>

      {view === "business" ? (
        <section className="grid min-w-0 grid-cols-1 gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[clamp(1.5rem,4vw,1.875rem)] font-extrabold tracking-tight">{labels.title}</h2>
            <Button variant="brand" className="rounded-full" asChild>
              <Link href="/register"><Plus aria-hidden />{uk ? "Додати бізнес" : "List a business"}</Link>
            </Button>
          </div>
          {errorMessage ? (
            <EmptyState icon={<ClipboardList />} title={errorMessage} />
          ) : registrations.length ? (
            <>
              <BusinessStats registrations={registrations} labels={labels} />
              <div className="grid min-w-0 grid-cols-1 gap-6">
                {registrations.map((registration) => (
                  <DashboardBusinessEditor
                    key={registration.id}
                    registration={registration}
                    publishedBusiness={publishedBusinessesByRegistrationId.get(
                      registration.id,
                    )}
                    verifiedBusiness={verifiedOwnedBusinessesByRegistrationId.get(
                      registration.id,
                    )}
                    performance={performanceByRegistrationId.get(registration.id)}
                    monthlySummary={monthlyByRegistrationId.get(registration.id)}
                    contentItems={contentItemsByRegistrationId.get(registration.id) ?? []}
                    categories={localizedCategories}
                    cities={localizedCities}
                    locale={locale}
                  />
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={<ClipboardList />} title={labels.empty} />
          )}
        </section>
      ) : view === "points" ? (
        <KoloPointsSection
          entries={koloPointsEntries}
          labels={labels}
          locale={locale}
          total={koloPointsTotal}
        />
      ) : view === "searches" ? (
        <SavedSearchesSection
          categories={categories}
          locale={locale}
          searches={savedSearches}
        />
      ) : (
        <SavedBusinessesSection
          businesses={localizeBusinesses(savedBusinesses, locale)}
          labels={labels}
          locale={locale}
        />
      )}
    </section>
  );
}

function KoloPointsSection({
  entries,
  labels,
  locale,
  total,
}: {
  entries: KoloPointsEntry[];
  labels: Record<string, string>;
  locale: Locale;
  total: number;
}) {
  return (
    <section className="grid min-w-0 grid-cols-1 gap-4">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="text-3xl font-extrabold tracking-[-0.04em]">
            {labels.koloPointsTitle}
          </h2>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {labels.koloPointsIntro}
        </p>
      </div>
      <Card className="rounded-3xl border-0 bg-[#f1ebf6] shadow-none dark:bg-[#33243f]">
        <CardContent className="grid gap-5 p-5 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] md:items-center md:p-6">
          <div>
            <p className="text-sm font-bold text-muted-foreground">
              {labels.koloPointsBalance}
            </p>
            <p className="mt-1 text-5xl font-extrabold tracking-tight text-foreground">
              {total}
            </p>
          </div>
          <div className="grid gap-2">
            <p className="text-sm font-black">{labels.koloPointsRecent}</p>
            {entries.length ? (
              entries.map((entry) => (
                <div
                  className="flex items-center justify-between gap-3 flex-wrap rounded-2xl bg-card px-4 py-3 text-sm"
                  key={entry.id}
                >
                  <span className="font-bold">{labels.helpfulRecommendation}</span>
                  <span className="shrink-0 text-xs font-black text-primary">
                    +{entry.points} · {formatPointsDate(entry.created_at, locale)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                {labels.koloPointsEmpty}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function formatPointsDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "uk" ? "uk-CA" : "en-CA", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function SavedBusinessesSection({
  businesses,
  labels,
  locale,
}: {
  businesses: Business[];
  labels: Record<string, string>;
  locale: Locale;
}) {
  return (
    <section className="grid min-w-0 grid-cols-1 gap-4">
      <div>
        <h2 className="text-3xl font-extrabold tracking-[-0.04em]">
          {labels.savedTitle}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {labels.savedIntro}
        </p>
      </div>
      {businesses.length > 0 ? (
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {businesses.map((business) => (
            <BusinessCard
              business={business}
              canViewContacts
              key={business.slug}
              locale={locale}
            />
          ))}
        </div>
      ) : (
        <Card className="rounded-3xl border-foreground/10 bg-card">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6 text-sm font-semibold text-muted-foreground">
            {labels.savedEmpty}
            <Button asChild variant="brand">
              <Link href="/search">{locale === "uk" ? "Знайти бізнес" : "Find a business"}</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </section>
  );
}

function getOwnerProfile(
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  profile: ProfileRow | null,
  fallbackName: string,
): OwnerProfile {
  const metadataName = user.user_metadata.full_name;
  const metadataAvatarUrl = user.user_metadata.avatar_url;
  const profileName = profile?.full_name;
  const profileAvatarUrl = profile?.avatar_url;
  const googleEmail = user.email ?? "";
  const contactEmail = profile?.contact_email ?? profile?.email ?? googleEmail;

  return {
    avatarUrl:
      typeof profileAvatarUrl === "string" && profileAvatarUrl.trim()
        ? profileAvatarUrl
        : typeof metadataAvatarUrl === "string"
          ? metadataAvatarUrl
          : "",
    contactEmail,
    googleEmail,
    name:
      typeof profileName === "string" && profileName.trim()
        ? profileName
        : typeof metadataName === "string" && metadataName.trim()
          ? metadataName
          : googleEmail || fallbackName,
  };
}

function DashboardHero({
  labels,
  locale,
  owner,
}: {
  labels: Record<string, string>;
  locale: Locale;
  owner: OwnerProfile;
}) {
  return (
    <header className="flex min-w-0 flex-col gap-5 rounded-[1.75rem] bg-[#211529] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex min-w-0 items-center gap-4">
        <UserAvatar owner={owner} />
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#ffd54d]">{labels.ownerLabel}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-[-0.04em] [overflow-wrap:anywhere] md:text-4xl">
            {owner.name}
          </h1>
          <p className="mt-1 text-sm text-white/75 [overflow-wrap:anywhere]">
            {owner.contactEmail || owner.googleEmail}
          </p>
        </div>
      </div>
      <DashboardProfileEditor
        avatarUrl={owner.avatarUrl}
        contactEmail={owner.contactEmail}
        googleEmail={owner.googleEmail}
        locale={locale}
        name={owner.name}
      />
    </header>
  );
}

function BusinessStats({
  labels,
  registrations,
}: {
  labels: Record<string, string>;
  registrations: Registration[];
}) {
  const approvedCount = registrations.filter(
    (registration) => registration.status === "approved",
  ).length;
  const pendingCount = registrations.filter(
    (registration) => registration.status === "pending",
  ).length;

  return (
    <div className="grid min-w-0 grid-cols-3 gap-2 sm:gap-4">
      <StatCard
        icon={<BriefcaseBusiness />}
        label={labels.total}
        shortLabel={labels.totalShort}
        value={registrations.length}
      />
      <StatCard
        icon={<CheckCircle2 />}
        label={labels.approved}
        shortLabel={labels.approvedShort}
        value={approvedCount}
      />
      <StatCard
        icon={<Clock3 />}
        label={labels.pending}
        shortLabel={labels.pendingShort}
        value={pendingCount}
      />
    </div>
  );
}

function UserAvatar({ owner }: { owner: OwnerProfile }) {
  const initials = owner.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <span
      className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[#ffd54d] bg-cover bg-center text-lg font-extrabold text-[#211529] sm:size-20 sm:text-2xl"
      style={
        owner.avatarUrl
          ? { backgroundImage: `url(${JSON.stringify(owner.avatarUrl)})` }
          : undefined
      }
    >
      {owner.avatarUrl ? null : initials || <UserRound className="h-7 w-7" />}
    </span>
  );
}

function StatCard({
  icon,
  label,
  shortLabel,
  value,
}: {
  icon: ReactNode;
  label: string;
  shortLabel: string;
  value: number;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-2xl bg-[#f1ebf6] p-3 text-[#211529] dark:bg-[#33243f] dark:text-white sm:gap-4 sm:p-5">
      <div className="hidden size-10 shrink-0 place-items-center rounded-full bg-[#ffd54d] text-[#211529] sm:grid [&_svg]:size-5">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-3xl font-extrabold tracking-tight leading-none">{value}</p>
        <p className="mt-1 text-xs font-semibold leading-4 text-current/75 [overflow-wrap:anywhere]">
          <span className="sm:hidden">{shortLabel}</span>
          <span className="hidden sm:inline">{label}</span>
        </p>
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
}: {
  icon: ReactNode;
  title: string;
}) {
  return (
    <div className="grid min-h-52 place-items-center rounded-3xl border border-foreground/10 bg-card p-6 text-center [overflow-wrap:anywhere]">
      <div>
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-[#ffd54d] text-[#211529] [&_svg]:h-6 [&_svg]:w-6">
          {icon}
        </div>
        <p className="text-lg font-bold">{title}</p>
      </div>
    </div>
  );
}
