import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowUpRight, KeyRound } from "lucide-react";

import { supportEmail } from "@/lib/support-contact";
import type { Locale } from "@/lib/i18n";

export function OwnerHelp({ locale, slug }: { locale: Locale; slug?: string }) {
  const uk = locale === "uk";
  const site = process.env.NEXT_PUBLIC_SHARE_URL ?? "https://koloapp.ca";
  const listing = slug ? `${site.replace(/\/+$/, "")}/business/${encodeURIComponent(slug)}` : "";
  const subject = uk ? "Запит на доступ до бізнесу в Kolo" : "Kolo business access request";
  const body = uk
    ? `Хочу отримати доступ до профілю ${listing}\n\nМоє ім’я: \nЯк підтвердити право власності: `
    : `I’d like to claim ${listing}\n\nMy name: \nHow to verify my ownership: `;
  const contact = listing
    ? `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : "/support";

  return (
    <details className="group rounded-2xl bg-muted/60 px-4 py-3 text-sm mt-4 first:mt-0">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
        <KeyRound className="size-4 shrink-0" />
        {slug
          ? (uk ? "Це ваш бізнес?" : "Is this your business?")
          : (uk ? "Бізнес уже є в Kolo?" : "Already listed on Kolo?")}
        <span className="ml-auto text-xl leading-none group-open:hidden" aria-hidden>+</span>
        <span className="ml-auto hidden text-xl leading-none group-open:block" aria-hidden>−</span>
      </summary>
      <p className="mt-3 leading-6 text-muted-foreground">
        {uk ? "Відкрийте приватне запрошення від Kolo й увійдіть через Google. Якщо запрошення немає, надішліть підтримці посилання на профіль і вкажіть, як підтвердити, що ви власник." : "Open your private Kolo invitation and sign in with Google. If you need an invitation, send support the listing link and explain how we can verify ownership."}
      </p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-3 font-bold">
        {!slug ? <Link href="/search?openSearch=1" className="hover:underline">{uk ? "Знайти бізнес" : "Find my listing"}</Link> : null}
        <Link href={contact} className="inline-flex items-center gap-1 hover:underline">
          {slug ? (uk ? "Запросити доступ" : "Request access") : (uk ? "Зв’язатися з підтримкою" : "Contact support")}<ArrowUpRight className="size-4" />
        </Link>
      </div>
    </details>
  );
}
