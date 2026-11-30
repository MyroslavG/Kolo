import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { BarChart3, ClipboardList, QrCode } from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import { AdminPartnerKitCard } from "@/components/admin-partner-kit-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCategory } from "@/lib/data";
import { localizeCategory, type Locale } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import {
  getPartnerCode,
  getPartnerQrUrl,
  getPartnerReferralUrl,
  ottawaDistributionCampaign,
} from "@/lib/partner-kit";
import { getCurrentUser, isCurrentUserAdmin } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Partner kit",
  description: "Tracked referral links and QR codes for Kolo partners.",
};

type PartnerProspect = Pick<
  Database["public"]["Tables"]["outreach_prospects"]["Row"],
  "business_name" | "category_slug" | "city" | "id"
>;

const text = {
  uk: {
    analytics: "Аналітика",
    campaign: "Кампанія",
    empty: "Партнерів для Ottawa distribution pilot поки немає.",
    intro:
      "Персональні referral-посилання, QR-коди та готовий текст для 10 бізнесів Ottawa distribution pilot.",
    kicker: "Адмін",
    noAccess: "У вас немає доступу до partner kit.",
    prospects: "Prospects",
    setup: "Supabase ще не налаштовано.",
    source: "Джерело",
    title: "Партнерський набір",
  },
  en: {
    analytics: "Analytics",
    campaign: "Campaign",
    empty: "There are no partners in the Ottawa distribution pilot yet.",
    intro:
      "Personal referral links, QR codes, and ready-to-share copy for the 10 Ottawa distribution-pilot businesses.",
    kicker: "Admin",
    noAccess: "You do not have access to the partner kit.",
    prospects: "Prospects",
    setup: "Supabase is not configured yet.",
    source: "Source",
    title: "Partner kit",
  },
} satisfies Record<Locale, Record<string, string>>;

export default async function AdminPartnerKitPage() {
  const locale = await getRequestLocale();
  const labels = text[locale];
  const [user, isAdmin] = await Promise.all([
    getCurrentUser(),
    isCurrentUserAdmin(),
  ]);
  let partners: PartnerProspect[] = [];
  let errorMessage = "";

  if (isSupabaseConfigured() && user && isAdmin) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("outreach_prospects")
      .select("id, business_name, city, category_slug")
      .eq("source", "Ottawa distribution pilot")
      .order("business_name", { ascending: true })
      .limit(50);

    partners = (data ?? []) as PartnerProspect[];
    errorMessage = error?.message ?? "";
  }

  if (!isSupabaseConfigured()) {
    return <StatusCard text={labels.setup} />;
  }

  if (!user) {
    return (
      <StatusCard text={labels.noAccess}>
        <form action={signInWithGoogle}>
          <input name="next" type="hidden" value="/admin/partner-kit" />
          <Button type="submit">{locale === "uk" ? "Увійти через Google" : "Sign in with Google"}</Button>
        </form>
      </StatusCard>
    );
  }

  if (!isAdmin) {
    return <StatusCard text={labels.noAccess} />;
  }

  return (
    <main className="container grid gap-8 py-10">
      <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <Badge className="mb-4 w-fit" variant="secondary">
            {labels.kicker}
          </Badge>
          <h1 className="text-4xl font-black tracking-normal sm:text-5xl">
            {labels.title}
          </h1>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            {labels.intro}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/prospects">
              <ClipboardList />
              {labels.prospects}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/analytics">
              <BarChart3 />
              {labels.analytics}
            </Link>
          </Button>
        </div>
      </section>

      {errorMessage ? (
        <Card className="border-destructive/30 bg-destructive/10">
          <CardContent className="p-5 text-sm font-semibold text-destructive">
            {errorMessage}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-normal text-muted-foreground">
              {labels.campaign}
            </p>
            <code className="mt-1 block text-base font-black">
              {ottawaDistributionCampaign}
            </code>
          </div>
          <Badge variant="outline">
            <QrCode /> {partners.length}
          </Badge>
        </CardContent>
      </Card>

      {partners.length ? (
        <section className="grid gap-4">
          {partners.map((partner) => {
            const partnerCode = getPartnerCode({
              id: partner.id,
              name: partner.business_name,
            });
            const referralUrl = getPartnerReferralUrl(partnerCode);
            const category = getCategory(partner.category_slug);

            return (
              <AdminPartnerKitCard
                businessName={partner.business_name}
                category={
                  category
                    ? localizeCategory(category, locale).name
                    : partner.category_slug
                }
                city={partner.city}
                key={partner.id}
                locale={locale}
                partnerCode={partnerCode}
                qrUrl={getPartnerQrUrl(referralUrl)}
                referralUrl={referralUrl}
              />
            );
          })}
        </section>
      ) : (
        <p className="rounded-md border bg-muted/30 p-5 text-sm font-semibold text-muted-foreground">
          {labels.empty}
        </p>
      )}
    </main>
  );
}

function StatusCard({
  children,
  text,
}: {
  children?: ReactNode;
  text: string;
}) {
  return (
    <main className="container py-10">
      <Card>
        <CardContent className="grid gap-4 p-6">
          <p className="text-sm font-semibold text-muted-foreground">{text}</p>
          {children}
        </CardContent>
      </Card>
    </main>
  );
}
