import { ArrowRight, Search } from "lucide-react";
import { NavigationLink as Link } from "@/components/navigation-feedback";

import { Button } from "@/components/ui/button";
import { copy } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";

export default async function NotFound() {
  const locale = await getRequestLocale();
  const labels = copy[locale].notFound;

  return (
    <section className="container py-6 sm:py-12">
      <div className="mx-auto max-w-2xl rounded-[1.75rem] bg-[#f1ebf6] p-6 text-[#211529] dark:bg-[#33243f] dark:text-white sm:p-10">
        <span className="grid size-12 place-items-center rounded-full bg-[#ffd54d] text-[#211529]">
          <Search aria-hidden />
        </span>
        <h1 className="mt-5 text-balance text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-4xl">
          {labels.title}
        </h1>
        <p className="mt-3 max-w-md leading-6 opacity-80">{labels.text}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button asChild variant="brand" className="min-h-12 rounded-full px-5">
            <Link href="/search?openSearch=1">
              {locale === "uk" ? "Знайти бізнес" : "Find a business"} <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Link href="/" className="inline-flex min-h-11 items-center font-bold hover:underline">{labels.cta}</Link>
        </div>
      </div>
    </section>
  );
}
