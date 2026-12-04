import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Clock3,
  LockKeyhole,
  Sparkles,
  UserRound,
} from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import { BusinessCard } from "@/components/business-card";
import { DashboardBusinessEditor } from "@/components/dashboard-business-editor";
import { DashboardProfileEditor } from "@/components/dashboard-profile-editor";
import { SavedSearchesSection } from "@/components/saved-searches-section";
import { Badge } from "@/components/ui/badge";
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
  title: "Dashboard",
  description: "Track Kolo business registration submissions.",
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
    kicker: "Кабінет",
    title: "Ваші бізнеси",
    intro: "Редагуйте інформацію про бізнеси, які ви надіслали на перевірку.",
    signInTitle: "Увійдіть, щоб побачити заявки",
    signIn: "Увійти через Google",
    setup: "Supabase ще не налаштовано.",
    empty: "Поки немає заявок.",
    greeting: "Вітаємо",
    ownerLabel: "Профіль власника",
    total: "Бізнесів",
    totalShort: "Усього",
    approved: "Опубліковано",
    approvedShort: "Публічні",
    pending: "На перевірці",
    pendingShort: "Перевірка",
    fallbackName: "Власник бізнесу",
    savedTitle: "Підписки",
    savedIntro: "Бізнеси, за якими ви стежите, щоб швидко повернутися до них.",
    savedEmpty: "Поки що немає бізнесів, за якими ви стежите.",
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
    kicker: "Dashboard",
    title: "Your businesses",
    intro: "Edit details for businesses you have submitted for review.",
    signInTitle: "Sign in to see submissions",
    signIn: "Sign in with Google",
    setup: "Supabase is not configured yet.",
    empty: "No submissions yet.",
    greeting: "Welcome",
    ownerLabel: "Owner profile",
    total: "Businesses",
    totalShort: "Total",
    approved: "Published",
    approvedShort: "Public",
    pending: "Pending",
    pendingShort: "Pending",
    fallbackName: "Business owner",
    savedTitle: "Following",
    savedIntro: "Businesses you follow so you can return to them quickly.",
    savedEmpty: "You are not following any businesses yet.",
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

export default async function DashboardPage() {
  const locale = await getRequestLocale();
  const labels = text[locale];
  const user = await getCurrentUser();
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

  if (isSupabaseConfigured() && user) {
    const supabase = await createClient();
    const [
      { data: profileData },
      { data, error },
      savedDirectoryBusinesses,
      { data: savedSearchRows },
      { count: koloPointsCount, data: koloPointsRows },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("business_registrations")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false }),
      getSavedDirectoryBusinesses(user.id),
      supabase
        .from("saved_searches")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("kolo_points_ledger")
        .select("id, points, reason, created_at", { count: "exact" })
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    profile = profileData ?? null;
    registrations = data ?? [];
    savedBusinesses = savedDirectoryBusinesses;
    savedSearches = savedSearchRows ?? [];
    koloPointsEntries = koloPointsRows ?? [];
    koloPointsTotal = (koloPointsCount ?? 0) * 10;
    errorMessage = error?.message ?? "";

    if (registrations.length > 0) {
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

  const ownerProfile = user
    ? getOwnerProfile(user, profile, labels.fallbackName)
    : null;

  return (
    <section className="container py-10 md:py-14">
      {ownerProfile ? (
        <DashboardHero
          labels={labels}
          locale={locale}
          owner={ownerProfile}
          registrations={registrations}
        />
      ) : (
        <div className="mb-8 max-w-3xl">
          <Badge variant="accent">{labels.kicker}</Badge>
          <h1 className="mt-4 text-4xl font-black tracking-normal md:text-5xl">
            {labels.title}
          </h1>
          <p className="mt-3 text-muted-foreground">{labels.intro}</p>
        </div>
      )}

      {!isSupabaseConfigured() ? (
        <EmptyState icon={<ClipboardList />} title={labels.setup} />
      ) : !user ? (
        <Card className="border-white/70 bg-card/95 dark:border-white/10">
          <CardContent className="grid gap-5 p-8 text-center">
            <LockKeyhole className="mx-auto h-12 w-12 text-primary" />
            <h2 className="text-2xl font-black">{labels.signInTitle}</h2>
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value="/dashboard" />
              <Button type="submit" size="lg">
                {labels.signIn}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : errorMessage ? (
        <EmptyState icon={<ClipboardList />} title={errorMessage} />
      ) : (
        <div className="grid gap-8">
          <KoloPointsSection
            entries={koloPointsEntries}
            labels={labels}
            locale={locale}
            total={koloPointsTotal}
          />
          {registrations.length === 0 ? (
            <EmptyState icon={<ClipboardList />} title={labels.empty} />
          ) : (
            <div className="grid gap-4">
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
          )}
          <SavedBusinessesSection
            businesses={localizeBusinesses(savedBusinesses, locale)}
            labels={labels}
            locale={locale}
          />
          <SavedSearchesSection
            categories={categories}
            locale={locale}
            searches={savedSearches}
          />
        </div>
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
    <section className="grid gap-4">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="text-2xl font-black tracking-normal">
            {labels.koloPointsTitle}
          </h2>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {labels.koloPointsIntro}
        </p>
      </div>
      <Card className="border-primary/20 bg-primary/[0.045] shadow-sm">
        <CardContent className="grid gap-5 p-5 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] md:items-center md:p-6">
          <div>
            <p className="text-sm font-bold text-muted-foreground">
              {labels.koloPointsBalance}
            </p>
            <p className="mt-1 text-5xl font-black tracking-tight text-primary">
              {total}
            </p>
          </div>
          <div className="grid gap-2">
            <p className="text-sm font-black">{labels.koloPointsRecent}</p>
            {entries.length ? (
              entries.map((entry) => (
                <div
                  className="flex items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 text-sm"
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
    <section className="grid gap-4">
      <div>
        <h2 className="text-2xl font-black tracking-normal">
          {labels.savedTitle}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {labels.savedIntro}
        </p>
      </div>
      {businesses.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
        <Card className="border-dashed bg-card/70">
          <CardContent className="p-6 text-sm font-semibold text-muted-foreground">
            {labels.savedEmpty}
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
  registrations,
}: {
  labels: Record<string, string>;
  locale: Locale;
  owner: OwnerProfile;
  registrations: Registration[];
}) {
  const approvedCount = registrations.filter(
    (registration) => registration.status === "approved",
  ).length;
  const pendingCount = registrations.filter(
    (registration) => registration.status === "pending",
  ).length;
  const contactEmailLabel =
    locale === "uk" ? "Контактний email" : "Contact email";

  return (
    <div className="mb-8 overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="relative bg-[linear-gradient(135deg,hsl(var(--primary)/0.12),hsl(var(--accent)/0.16)_45%,hsl(var(--background)))] p-5 md:p-7">
        <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0,transparent_39px,hsl(var(--foreground)/0.045)_40px),linear-gradient(0deg,transparent_0,transparent_39px,hsl(var(--foreground)/0.045)_40px)] bg-[size:40px_40px]" />
        <div className="relative grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="flex items-start gap-4">
            <UserAvatar owner={owner} />
            <div>
              <Badge variant="accent">{labels.ownerLabel}</Badge>
              <h1 className="mt-3 text-4xl font-black tracking-normal md:text-5xl">
                {labels.greeting}, {owner.name}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {contactEmailLabel}:
                </span>{" "}
                {owner.contactEmail || owner.googleEmail}
              </p>
              <p className="mt-3 max-w-2xl text-muted-foreground">
                {labels.intro}
              </p>
              <div className="mt-4">
                <DashboardProfileEditor
                  avatarUrl={owner.avatarUrl}
                  contactEmail={owner.contactEmail}
                  googleEmail={owner.googleEmail}
                  locale={locale}
                  name={owner.name}
                />
              </div>
            </div>
          </div>
          <div className="grid gap-2 sm:min-w-96 sm:grid-cols-3">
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
        </div>
      </div>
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
      className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary/10 bg-cover bg-center text-lg font-black text-primary ring-1 ring-primary/15"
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
    <div className="grid grid-cols-[auto_1fr] items-center gap-3 rounded-lg border bg-background/80 p-3 shadow-sm sm:block">
      <div className="grid h-8 w-8 place-items-center rounded-md bg-primary/10 text-primary [&_svg]:h-4 [&_svg]:w-4 sm:mb-2">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-black leading-none">{value}</p>
        <p className="mt-1 text-[11px] font-bold uppercase leading-4 text-muted-foreground">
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
    <div className="grid min-h-64 place-items-center rounded-lg border bg-card p-8 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-md bg-primary/10 text-primary [&_svg]:h-6 [&_svg]:w-6">
          {icon}
        </div>
        <p className="text-lg font-bold">{title}</p>
      </div>
    </div>
  );
}
