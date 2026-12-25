import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowRight, Search, ShieldCheck, Store } from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import { BusinessRegistrationForm } from "@/components/business-registration-form";
import { OwnerHelp } from "@/components/owner-help";
import { Button } from "@/components/ui/button";
import { categories, cities } from "@/lib/data";
import { getRequestLocale } from "@/lib/locale";
import {
  localizeCategories,
  localizeCities,
} from "@/lib/i18n";
import { getCurrentUser } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Register a business",
  description:
    "Submit a business to Kolo for manual verification and approval.",
};

export default async function RegisterBusinessPage() {
  const locale = await getRequestLocale();
  const uk = locale === "uk";
  const user = await getCurrentUser();

  return (
    <section className="container max-w-6xl py-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-extrabold leading-tight tracking-[-0.045em] sm:text-5xl">
          {uk ? "Додати бізнес" : "Add a business"}
        </h1>
        {user ? <Link href="/dashboard?view=business" className="inline-flex items-center gap-2 py-2 text-sm font-bold hover:underline">
          {uk ? "Мої бізнеси" : "My businesses"} <ArrowRight className="size-4" />
        </Link> : null}
      </div>
      {!isSupabaseConfigured() ? (
        <p role="alert">{uk ? "Реєстрація тимчасово недоступна." : "Registration is temporarily unavailable."}</p>
      ) : user ? (
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <aside className="min-w-0 lg:col-start-2 lg:row-start-1 lg:sticky lg:top-28">
            <OwnerHelp locale={locale} />
            <div className="mt-4 hidden rounded-3xl bg-[#f1ebf6] p-5 text-[#211529] dark:bg-[#33243f] dark:text-white lg:block">
              <ShieldCheck className="size-7" />
              <h2 className="mt-4 text-xl font-extrabold tracking-tight">{uk ? "Перед публікацією" : "Before publication"}</h2>
              <p className="mt-2 text-sm leading-6 opacity-80">{uk ? "Ви побачите попередній перегляд і зможете внести зміни. Після надсилання команда Kolo перевірить дані. Статус заявки буде в розділі «Мої бізнеси»." : "Preview your listing and make any edits before submitting. The Kolo team will review it. Track its status under My businesses."}</p>
            </div>
          </aside>
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <BusinessRegistrationForm categories={localizeCategories(categories, locale)} cities={localizeCities(cities, locale)} locale={locale} />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col items-start rounded-[1.75rem] bg-[#211529] p-6 text-white sm:p-9">
            <span className="grid size-14 place-items-center rounded-2xl bg-[#ffd54d] text-[#211529]"><Store className="size-7" /></span>
            <h2 className="mt-7 text-3xl font-extrabold leading-tight tracking-[-0.035em]">{uk ? "Створити профіль" : "Create a profile"}</h2>
            <p className="mb-7 mt-3 max-w-md leading-6 text-white/80">
              {uk ? "Увійдіть через Google, додайте опис і контакти та перегляньте профіль перед надсиланням. Команда Kolo перевірить його перед публікацією." : "Sign in with Google, add your details and preview your profile. The Kolo team reviews each listing before it goes live."}
            </p>
            <form action={signInWithGoogle} className="mt-auto w-full">
              <input type="hidden" name="next" value="/register" />
              <Button variant="brand" className="min-h-12 w-full whitespace-normal bg-[#ffd54d] text-base text-[#211529] hover:bg-[#ffe384] hover:text-[#211529]" type="submit">
                {uk ? "Увійти через Google" : "Continue with Google"} <ArrowRight />
              </Button>
            </form>
          </div>
          <div className="flex flex-col items-start rounded-[1.75rem] bg-[#f1ebf6] p-6 text-[#211529] dark:bg-[#33243f] dark:text-white sm:p-9">
            <span className="grid size-14 place-items-center rounded-2xl bg-white text-[#211529]"><ShieldCheck className="size-7" /></span>
            <h2 className="mt-7 text-3xl font-extrabold leading-tight tracking-[-0.035em]">{uk ? "Бізнес уже в Kolo?" : "Already on Kolo?"}</h2>
            <p className="mb-7 mt-3 max-w-md leading-6 opacity-80">
              {uk ? "Відкрийте приватне запрошення від Kolo, щоб отримати доступ до профілю. Якщо запрошення немає, знайдіть бізнес і надішліть посилання на нього в підтримку." : "Open your private invitation from Kolo to claim your profile. Need an invitation? Find your listing and send its link to support."}
            </p>
            <div className="mt-auto flex w-full flex-wrap items-center gap-x-5 gap-y-3">
              <Button variant="brand" className="min-h-12 rounded-full px-5" asChild>
                <Link href="/search?openSearch=1"><Search />{uk ? "Знайти бізнес" : "Find my business"}</Link>
              </Button>
              <Link href="/support" className="py-2 text-sm font-bold hover:underline">{uk ? "Підтримка" : "Contact support"}</Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
