import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { Link2Off, ShieldCheck } from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import { ClaimBusinessInviteDialog } from "@/components/claim-business-invite-dialog";
import { Button } from "@/components/ui/button";
import { getRequestLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n";

type ClaimPageProps = {
  params: Promise<{
    token: string;
  }>;
};

const text = {
  uk: {
    metadata: "Підтвердити бізнес",
    kicker: "Доступ власника",
    title: "Отримайте доступ до профілю",
    intro:
      "Перевірте назву й місто. Після підтвердження ви зможете редагувати профіль у кабінеті власника.",
    signInText:
      "Увійдіть з акаунтом Google, з якого хочете керувати бізнесом. Далі потрібно буде підтвердити доступ.",
    signIn: "Увійти через Google",
    setup: "Supabase ще не налаштовано.",
    invalidTitle: "Посилання недоступне",
    invalidText:
      "Це посилання вже використано, протерміновано або більше не активне.",
    expires: "Дійсне до",
  },
  en: {
    metadata: "Claim business",
    kicker: "Owner access",
    title: "Claim your profile",
    intro:
      "Check the business name and city. Once you confirm, you can edit this profile in your dashboard.",
    signInText:
      "Sign in with the Google account you’ll use to manage this business. You’ll confirm access in the next step.",
    signIn: "Sign in with Google",
    setup: "Supabase is not configured yet.",
    invalidTitle: "Link unavailable",
    invalidText:
      "This link has already been used, expired, or is no longer active.",
    expires: "Valid until",
  },
} satisfies Record<Locale, Record<string, string>>;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();

  return {
    title: text[locale].metadata,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function ClaimBusinessPage({ params }: ClaimPageProps) {
  const { token } = await params;
  const locale = await getRequestLocale();
  const labels = text[locale];
  const user = await getCurrentUser();
  const invite = isSupabaseConfigured()
    ? await getClaimInvite(token)
    : { data: null, error: labels.setup };

  const uk = locale === "uk";
  const business = invite.data;

  return (
    <section className="container grid min-h-[65vh] place-items-center py-8 sm:py-14">
      <div className="w-full min-w-0 max-w-xl overflow-hidden rounded-[1.75rem] border border-foreground/10 bg-card shadow-sm">
        <div className="bg-[#211529] p-6 text-white sm:p-8">
          <div className="flex items-center gap-3 text-sm font-bold text-[#ffd54d]">
            {business ? <ShieldCheck /> : <Link2Off />}{labels.kicker}
          </div>
          <h1 className="mt-5 text-3xl sm:text-4xl font-extrabold leading-tight tracking-[-0.04em]">{business ? labels.title : labels.invalidTitle}</h1>
          <p className="mt-3 leading-6 text-white/80">{business ? labels.intro : isSupabaseConfigured() ? labels.invalidText : labels.setup}</p>
        </div>
        <div className="grid gap-5 p-5 sm:p-8">
          {business ? (
            <>
              <div className="rounded-2xl bg-[#f1ebf6] p-4 [overflow-wrap:anywhere] text-[#211529] dark:bg-[#33243f] dark:text-white">
                <h2 className="text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere]">{business.business_name}</h2>
                <p className="mt-1 text-sm font-semibold">{business.city}</p>
                <p className="mt-3 text-sm">{labels.expires} {new Date(business.expires_at).toLocaleDateString(uk ? "uk-UA" : "en-CA", { dateStyle: "long" })}</p>
              </div>
              {user ? (
                <ClaimBusinessInviteDialog businessName={business.business_name} city={business.city} locale={locale} token={token} email={user.email} />
              ) : (
                <form action={signInWithGoogle} className="grid gap-4">
                  <p className="text-sm leading-6 text-muted-foreground">{labels.signInText}</p>
                  <input type="hidden" name="next" value={`/claim/${encodeURIComponent(token)}`} />
                  <Button variant="brand" className="min-h-12 w-full" type="submit">{labels.signIn}</Button>
                </form>
              )}
            </>
          ) : (
            <p className="leading-6">{uk ? "Щоб отримати нове запрошення, надішліть підтримці назву бізнесу та місто." : "For a new invitation, send support your business name and city."}</p>
          )}
          <Link href="/support" className="w-fit text-sm font-bold underline underline-offset-4">{uk ? "Зв’язатися з підтримкою" : "Contact support"}</Link>
        </div>
      </div>
    </section>
  );
}

async function getClaimInvite(token: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("get_business_claim_invite", {
      invite_token: token,
    })
    .maybeSingle();

  return {
    data,
    error: error?.message ?? null,
  };
}
