import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";

import { ArrowDown, ArrowLeft, ArrowUpRight, CalendarDays, ChevronDown } from "lucide-react";

import { InfoPageHeader } from "@/components/info-page-header";
import { getRequestLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Kolo handles account, business, and contact information.",
};

const text = {
  uk: {
    contents: "На цій сторінці",
    help: "Маєте запитання про свої дані?",
    contact: "Зв’язатися з підтримкою",
    title: "Політика конфіденційності",
    updated: "Оновлено 29 грудня 2026 року",
    intro:
      "Kolo допомагає людям знаходити українські бізнеси в Канаді. Ми збираємо лише ті дані, які потрібні для роботи каталогу, керування бізнес-профілями та захисту доступу власників.",
    sections: [
      {
        id: "collection",
        title: "Які дані ми збираємо",
        items: [
          "Коли ви залишаєте відгук, ми зберігаємо вашу оцінку та коментар, якщо ви його додали. Відгук пов’язаний із вашим акаунтом і профілем бізнесу. Модератор перевіряє відгук перед публікацією. Ви можете видалити його у профілі бізнесу.",
          "Дані акаунта, які ви надаєте через Google Sign-In або Sign in with Apple, зокрема ім'я, email і фото профілю, якщо вони доступні.",
          "Інформацію про бізнес, яку власник або адміністратор додає до профілю: назву, опис, категорію, місто, адресу, телефон, сайт, Instagram, логотип, послуги та події.",
          "Контактний email власника, якщо він відрізняється від email акаунта для входу.",
          "Дані, які ви вводите у пошук, наприклад місто, категорію або запит.",
          "Приблизну локацію лише тоді, коли ви самі дозволяєте браузеру або застосунку її використати для пошуку поруч.",
        ],
      },
      {
        id: "use",
        title: "Як ми використовуємо дані",
        items: [
          "Щоб показувати бізнеси, послуги та події людям, які шукають українські бізнеси в Канаді.",
          "Щоб власники могли редагувати свої профілі після входу в акаунт.",
          "Щоб адміністратор міг перевіряти нові бізнеси та допомагати з онбордингом власників.",
          "Для підбору бізнесів сайт може надсилати до Google Gemini текст запиту після автоматичного вилучення контактних даних і короткі уривки з публічних профілів.",
          "Щоб покращувати якість пошуку, інтерфейсу та діагностику помилок.",
        ],
      },
      {
        id: "public",
        title: "Публічна інформація",
        items: [
          "Опубліковані бізнес-профілі можуть містити назву бізнесу, опис, категорію, місто, адресу, сайт, Instagram, телефон, логотип, послуги та події.",
          "Контактну інформацію бізнесу можуть бачити лише користувачі, які увійшли в акаунт.",
          "Особистий email акаунта власника не призначений для публічного показу як контакт бізнесу.",
        ],
      },
      {
        id: "providers",
        title: "Сервіси, які ми використовуємо",
        items: [
          "Supabase використовується для авторизації, бази даних і зберігання зображень.",
          "Google і Apple використовуються для входу через Google Sign-In та Sign in with Apple.",
          "Хостинг-провайдер може обробляти технічні логи для безпеки, діагностики та роботи сайту.",
        ],
      },
      {
        id: "choices",
        title: "Ваш вибір",
        items: [
          "Kolo може створювати профілі з відкритих відомостей про бізнес. Позначка «Без підтвердження власника» означає, що власник ще не керує профілем. Україномовне обслуговування не свідчить про походження власників.",
          "Без входу в акаунт можна надіслати запит на доступ, запропонувати зміни або попросити видалити такий профіль. Email і текст запиту доступні лише адміністраторам Kolo для перевірки й відповіді. Ми видаляємо ці дані з черги після закриття запиту.",
          "Власник бізнесу може редагувати профіль, контактний email, логотип, послуги та події у кабінеті.",
          "Ви можете не надавати геолокацію і вводити місто вручну.",
          "Щоб попросити видалити або виправити дані, зверніться до адміністратора Kolo через контакт, вказаний у сторінці застосунку або на сайті.",
        ],
      },
    ],
    back: "Повернутися на головну",
  },
  en: {
    contents: "On this page",
    help: "Questions about your data?",
    contact: "Contact support",
    title: "Privacy Policy",
    updated: "Updated December 29, 2026",
    intro:
      "Kolo helps people find Ukrainian businesses in Canada. We collect only the information needed to run the directory, manage business profiles, and protect owner access.",
    sections: [
      {
        id: "collection",
        title: "Information We Collect",
        items: [
          "When you review a business, we store your rating and any comment you add with your account and the business. A moderator checks the review before publication. You can delete it from the business profile.",
          "Account details provided through Google Sign-In or Sign in with Apple, including your name, email address, and profile photo when available.",
          "Business information added by an owner or admin, including name, description, category, city, address, phone, website, Instagram, logo, services, products, and events.",
          "Owner contact email when it is different from the sign-in account email.",
          "Search inputs such as city, category, and search terms.",
          "Approximate location only when you allow the browser or app to use it for nearby search.",
        ],
      },
      {
        id: "use",
        title: "How We Use Information",
        items: [
          "To show businesses, services, products, and events to people looking for Ukrainian businesses in Canada.",
          "To let owners edit their profiles after signing in.",
          "To let an admin review new businesses and help onboard owners.",
          "To match businesses, the website may send search text with contact details automatically filtered out and short public listing excerpts to Google Gemini.",
          "To improve search quality, user experience, and error diagnostics.",
        ],
      },
      {
        id: "public",
        title: "Public Information",
        items: [
          "Published business profiles may show the business name, description, category, city, address, website, Instagram, phone, logo, services, products, and events.",
          "Business contact details are available only to signed-in users.",
          "A business owner's personal sign-in email is not intended to be shown publicly as the business contact email.",
        ],
      },
      {
        id: "providers",
        title: "Services We Use",
        items: [
          "Supabase is used for authentication, database records, and image storage.",
          "Google and Apple are used for Google Sign-In and Sign in with Apple.",
          "The hosting provider may process technical logs for security, diagnostics, and site operation.",
        ],
      },
      {
        id: "choices",
        title: "Your Choices",
        items: [
          "Kolo may create listings from public business information. An unclaimed listing is not managed by the business owner. Offering service in Ukrainian does not imply Ukrainian ownership.",
          "You can request access, suggest corrections or request removal of an unclaimed listing without signing in. Only Kolo admins can see the email and details you submit for review and follow-up. We clear both from the queue when we close the request.",
          "Business owners can edit their profile, contact email, logo, services, products, and events in the dashboard.",
          "You can decline location access and type a city manually.",
          "To request deletion or correction of information, contact the Kolo admin through the contact listed on the app page or website.",
        ],
      },
    ],
    back: "Back to home",
  },
} as const;

export default async function PrivacyPolicyPage() {
  const locale = await getRequestLocale();
  const labels = text[locale];

  const contents = (
    <ol className="mt-3 grid">
      {labels.sections.map((section) => (
        <li key={section.id}>
          <a
            className="group flex min-h-11 items-center justify-between gap-3 border-t border-foreground/10 py-3 text-sm font-bold leading-5 transition hover:underline hover:underline-offset-4"
            href={`#${section.id}`}
          >
            {section.title}
            <ArrowDown className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-y-0.5" aria-hidden />
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <article className="container pb-12 pt-4 sm:pt-6 lg:pb-20">
      <InfoPageHeader title={labels.title} intro={labels.intro}>
        <p className="mt-5 flex items-center gap-2 text-sm font-bold text-[#604f69] dark:text-white/75">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          {labels.updated}
        </p>
      </InfoPageHeader>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:mt-12 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label={labels.contents} className="min-w-0 rounded-[1.5rem] bg-muted/65 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
          <details className="group lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-lg font-extrabold tracking-tight [&::-webkit-details-marker]:hidden">
              {labels.contents}
              <ChevronDown aria-hidden className="size-5 shrink-0 transition group-open:rotate-180" />
            </summary>
            {contents}
          </details>
          <div className="hidden lg:block">
            <h2 className="text-lg font-extrabold tracking-tight">{labels.contents}</h2>
            {contents}
          </div>
        </nav>

        <div className="min-w-0 max-w-3xl">
          {labels.sections.map((section) => (
            <section
              className="scroll-mt-24 border-b border-foreground/10 py-8 first:pt-0 sm:py-10"
              id={section.id}
              key={section.id}
            >
              <h2 className="text-balance text-[1.65rem] font-extrabold leading-tight tracking-[-0.035em] sm:text-3xl">
                {section.title}
              </h2>
              <ul className="mt-4 grid list-disc gap-3.5 pl-5 text-base leading-7 text-foreground/85 marker:text-[#815499] dark:marker:text-[#ffd54d]">
                {section.items.map((item) => (
                  <li key={item} className="pl-1.5">{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] bg-[#211529] p-5 text-white sm:p-7">
            <h2 className="text-balance text-2xl font-extrabold leading-tight tracking-tight">{labels.help}</h2>
            <Link
              className="inline-flex min-h-12 max-w-full items-center justify-center gap-2 rounded-full bg-[#ffd54d] px-5 py-3 text-center text-sm font-extrabold text-[#211529] hover:bg-[#ffe384]"
              href="/support"
            >
              {labels.contact} <ArrowUpRight className="size-4 shrink-0" aria-hidden />
            </Link>
          </div>
          <Link href="/" className="mt-6 inline-flex min-h-11 items-center gap-2 font-bold hover:underline">
            <ArrowLeft className="size-4" />{labels.back}
          </Link>
        </div>
      </div>
    </article>
  );
}
