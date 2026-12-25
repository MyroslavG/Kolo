import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock3,
  Coffee,
  Mail,
  ShieldCheck,
  Smartphone,
  Store,
  Sparkles,
} from "lucide-react";

import { InfoPageHeader } from "@/components/info-page-header";
import { supportEmail } from "@/lib/support-contact";
import { getRequestLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Support",
  description:
    "Support Kolo, partner with the platform, or get help with accounts and business profiles.",
};

const partnerSupportUrl =
  process.env.NEXT_PUBLIC_BUY_ME_A_COFFEE_URL ??
  "https://buymeacoffee.com/koloapp";

const text = {
  uk: {
    badge: "Підтримка Kolo",
    title: "Підтримайте розвиток Kolo",
    intro:
      "Ваш внесок допомагає Kolo перевіряти профілі українських бізнесів у Канаді, оплачувати хостинг і розвивати пошук.",
    coffeeLabel: "Підтримати Kolo",
    coffeeNote: "Buy Me a Coffee відкриється в новій вкладці.",
    impactTitle: "На що йдуть внески",
    impactItems: [
      {
        icon: "tech",
        title: "Інфраструктура",
        text: "Хостинг, база даних, карти, аналітика та стабільна робота сайту й мобільного застосунку.",
      },
      {
        icon: "business",
        title: "Якість каталогу",
        text: "Модерація, перевірка бізнесів, чисті категорії та точні профілі.",
      },
      {
        icon: "growth",
        title: "Нові функції",
        text: "Пошук, профілі бізнесів, товари, події, послуги й кращі інструменти для власників.",
      },
    ],
    helpTitle: "Потрібна допомога?",
    helpText:
      "Напишіть нам, якщо не вдається увійти, потрібно оновити контакти бізнесу, отримати доступ до профілю чи видалити акаунт.",
    emailLabel: "Написати в підтримку",
    response: "Зазвичай відповідаємо протягом 1–2 робочих днів.",
    includeTitle: "Що вказати в повідомленні",
    includeItems: [
      "Ваше ім'я та email, з яким ви входите в Kolo.",
      "Назву бізнесу, якщо питання стосується бізнес-профілю.",
      "Короткий опис проблеми та скриншот, якщо він допоможе.",
    ],
    privacy: "Політика конфіденційності",
    home: "На головну",
  },
  en: {
    badge: "Kolo Support",
    title: "Help Kolo grow",
    intro:
      "Your contribution helps Kolo verify Ukrainian businesses across Canada, cover hosting costs and improve search.",
    coffeeLabel: "Support Kolo",
    coffeeNote: "Buy Me a Coffee opens in a new tab.",
    impactTitle: "What your contribution funds",
    impactItems: [
      {
        icon: "tech",
        title: "Infrastructure",
        text: "Hosting, database, maps, analytics, and reliable web and mobile app operations.",
      },
      {
        icon: "business",
        title: "Directory quality",
        text: "Moderation, business verification, clean categories, and accurate profiles.",
      },
      {
        icon: "growth",
        title: "New features",
        text: "Search, business profiles, products, events, services, and better tools for owners.",
      },
    ],
    helpTitle: "Need help?",
    helpText:
      "Email us if you need help signing in, claiming a business profile, updating contact details or deleting your account.",
    emailLabel: "Email support",
    response: "We usually respond within 1–2 business days.",
    includeTitle: "What to include",
    includeItems: [
      "Your name and the email you use to sign in to Kolo.",
      "The business name, if your question is about a business profile.",
      "A short description of the issue and a screenshot if helpful.",
    ],
    privacy: "Privacy Policy",
    home: "Back to home",
  },
} as const;

export default async function SupportPage() {
  const locale = await getRequestLocale();
  const labels = text[locale];

  const icons = { tech: Smartphone, business: Store, growth: Sparkles };

  return (
    <div className="container pb-12 pt-4 sm:pt-6 lg:pb-20">
      <section id="contact" className="scroll-mt-24" aria-label={labels.badge}>
        <InfoPageHeader title={labels.helpTitle} intro={labels.helpText}>
          <a
            className="mt-6 inline-flex min-h-12 sm:min-h-14 max-w-full items-center justify-center gap-2 rounded-full bg-[#211529] px-3 py-3 text-[clamp(0.8125rem,3.9vw,1rem)] font-extrabold text-white transition hover:bg-[#442b54] focus-visible:outline-offset-4 sm:gap-3 sm:px-6 sm:text-lg dark:bg-[#ffd54d] dark:text-[#211529] dark:hover:bg-[#ffe280]"
            href={`mailto:${supportEmail}?subject=Kolo%20Support`}
            aria-label={`${labels.emailLabel} · ${supportEmail}`}
          >
            <Mail className="size-4 shrink-0 max-[350px]:hidden sm:size-5" aria-hidden />
            <span className="min-w-0 [overflow-wrap:anywhere]">{supportEmail}</span>
            <ArrowUpRight className="hidden size-5 shrink-0 sm:block" aria-hidden />
          </a>
          <p className="mt-3 flex items-start gap-2 text-sm font-medium leading-5 text-[#604f69] dark:text-white/75">
            <Clock3 aria-hidden className="mt-0.5 size-4 shrink-0" />
            {labels.response}
          </p>
        </InfoPageHeader>
      </section>

      <div className="mt-8 grid min-w-0 items-start gap-8 lg:mt-12 lg:grid-cols-2 lg:gap-14">
        <section className="min-w-0 px-1 sm:px-3">
          <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-4xl">
            {labels.includeTitle}
          </h2>
          <ul className="mt-4 divide-y divide-foreground/10">
            {labels.includeItems.map((item) => (
              <li key={item} className="flex items-start gap-4 py-4 leading-6">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#ffd54d] text-[#211529]">
                  <Check aria-hidden className="size-4 stroke-[3]" />
                </span>
                <span className="min-w-0 pt-0.5">{item}</span>
              </li>
            ))}
          </ul>
          <Link href="/privacy" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold underline-offset-4 hover:underline">
            <ShieldCheck aria-hidden className="size-5 shrink-0" />
            {labels.privacy} <ArrowUpRight aria-hidden className="size-4 shrink-0" />
          </Link>
        </section>
        <section className="min-w-0 rounded-[1.75rem] bg-[#211529] p-6 text-white sm:p-8 dark:border dark:border-white/10">
          <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-4xl">
            {labels.title}
          </h2>
          <p className="mt-3 text-base leading-6 text-white/80">{labels.intro}</p>
          <a
            className="mt-6 inline-flex min-h-12 max-w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#ffe384] to-[#ffd54d] px-5 py-3 text-center text-base font-extrabold text-[#211529] shadow-sm transition hover:brightness-105"
            href={partnerSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-describedby="coffee-note"
          >
            <Coffee className="size-5 shrink-0" aria-hidden />
            {labels.coffeeLabel}
            <ArrowUpRight className="size-4 shrink-0" aria-hidden />
          </a>
          <p id="coffee-note" className="mt-2 text-xs font-medium leading-5 text-white/70">{labels.coffeeNote}</p>
        </section>
      </div>

      <section className="mt-10 border-t border-foreground/10 px-1 pt-8 sm:px-3 lg:mt-14">
        <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-4xl">
          {labels.impactTitle}
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3 md:gap-9">
          {labels.impactItems.map((item) => {
            const Icon = icons[item.icon];
            return (
              <div key={item.title} className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f1ebf6] text-[#211529] dark:bg-[#33243f] dark:text-white">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <Link href="/" className="mt-10 inline-flex min-h-11 items-center gap-2 font-bold hover:underline">
        <ArrowLeft className="size-4" />{labels.home}
      </Link>
    </div>
  );
}
