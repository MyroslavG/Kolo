import { koloAppStore } from "@/lib/app-store";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ChevronDown } from "lucide-react";

import { categories, cities } from "@/lib/data";
import { copy, localizeCategories, localizeCities, type Locale } from "@/lib/i18n";

type SiteFooterProps = {
  locale: Locale;
};

export function SiteFooter({ locale }: SiteFooterProps) {
  const labels = copy[locale].footer;
  const localizedCities = localizeCities(cities, locale);
  const localizedCategories = localizeCategories(categories, locale);
  const privacyLabel = locale === "uk" ? "Політика конфіденційності" : "Privacy Policy";
  const supportLabel = locale === "uk" ? "Підтримка" : "Support";

  const directories = [
    {
      title: labels.cities,
      links: localizedCities.map((city) => ({
        name: city.name,
        href: `/${city.slug}/restaurants`,
      })),
    },
    {
      title: labels.categories,
      links: localizedCategories.map((category) => ({
        name: category.name,
        href: `/search?category=${category.slug}`,
      })),
    },
  ];

  return (
    <footer className="rounded-t-[2rem] bg-[#211529] text-white sm:rounded-t-[3rem]">
      <div className="container pt-8 pb-24 sm:pt-12 sm:pb-9">
        <div className="grid gap-6 md:grid-cols-[2fr_3fr] md:gap-16">
          <div>
            <Link href="/" aria-label="Kolo" className="inline-flex">
              <span
                aria-hidden
                className="h-16 w-16 bg-[#ffd54d] [mask:url('/kolo.svg')_center/contain_no-repeat]"
              />
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-white/75">
              {labels.text}
            </p>
          </div>
          <div>
            {directories.map(({ title, links }) => (
              <details key={title} className="group border-b border-white/15">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-xl font-bold tracking-tight hover:text-[#ffd54d] [&::-webkit-details-marker]:hidden">
                  {title}
                  <ChevronDown aria-hidden className="size-5 text-[#ffd54d] transition-transform group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 pb-5 text-sm text-white/80 lg:grid-cols-3">
                  {links.map(({ href, name }) => (
                    <Link key={href} href={href} loadingType="search" loadingName={name} className="py-1.5 hover:text-[#ffd54d]">
                      {name}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-white/80 sm:pr-48 md:mt-10">
          <span className="order-last w-full text-white/60 md:order-first md:mr-auto md:w-auto">
            © {new Date().getFullYear()} Kolo
          </span>
          <Link className="hover:text-[#ffd54d]" href="/events">
            {locale === "uk" ? "Події" : "Events"}
          </Link>
          <a href={koloAppStore} className="font-bold hover:text-[#ffd54d]">{locale === "uk" ? "Завантажити в App Store" : "Download on the App Store"}</a>
          <Link className="hover:text-[#ffd54d]" href="/support">{supportLabel}</Link>
          <Link className="hover:text-[#ffd54d]" href="/privacy">{privacyLabel}</Link>
        </div>
      </div>
    </footer>
  );
}
