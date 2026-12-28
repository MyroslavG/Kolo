import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, ChevronRight, House, ShoppingBag, Sparkles, Utensils } from "lucide-react";

import {
  Dialog,
  DialogClose,
  TileDialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Locale } from "@/lib/i18n";
import type { Category } from "@/lib/types";

const topics = [
  {
    uk: "Їжа та напої",
    en: "Food & drink",
    icon: Utensils,
    slugs: ["grocery-stores", "restaurants"],
  },
  {
    uk: "Краса та здоров’я",
    en: "Beauty & health",
    icon: Sparkles,
    slugs: ["beauty", "wellness-care"],
  },
  {
    uk: "Події та подорожі",
    en: "Events & travel",
    icon: CalendarDays,
    slugs: ["events", "photographers", "travel-tours"],
  },
  {
    uk: "Дім та авто",
    en: "Home & auto",
    icon: House,
    slugs: ["construction", "repair-services", "cleaning", "moving", "auto-repair", "realtors"],
  },
  {
    uk: "Покупки й декор",
    en: "Shopping & décor",
    icon: ShoppingBag,
    slugs: ["flowers", "shops", "textile-decor"],
  },
  {
    uk: "Фахівці",
    en: "Professional services",
    icon: BriefcaseBusiness,
    slugs: ["lawyers", "mortgage-brokers", "insurance-brokers", "bookkeepers", "it-services", "advertising-services", "tutors"],
  },
];

type HomeCategoriesProps = {
  categories: Category[];
  locale: Locale;
};

export function HomeCategories({ categories, locale }: HomeCategoriesProps) {
  const uk = locale === "uk";
  return (
    <section className="container pb-10 pt-6 md:py-16">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          {uk ? "Категорії" : "Categories"}
        </h2>
        <Link className="inline-flex shrink-0 items-center gap-1 text-sm font-bold hover:underline" href="/search?locationReady=1">
          {uk ? "Усі бізнеси" : "All businesses"}
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {topics.map((topic) => {
          const items = topic.slugs.flatMap((slug) => categories.filter((category) => category.slug === slug));
          if (!items.length) return null;
          const Icon = topic.icon;

          return (
            <Dialog key={topic.en}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="group relative flex min-h-36 flex-col items-start justify-between gap-5 rounded-[1.4rem] bg-[#f1ebf6] p-4 text-left text-[#211529] transition-colors hover:bg-[#ffe58c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 sm:p-5 lg:p-6 dark:bg-[#33243f] dark:text-white dark:hover:bg-[#493457]"
                >
                  <Icon className="size-7 sm:size-8" strokeWidth={1.7} aria-hidden />
                  <span className="min-w-0 max-w-full">
                    <span className="block text-lg font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-xl lg:text-2xl">
                      {topic[locale]}
                    </span>
                    <span className="mt-2 hidden text-sm leading-snug opacity-90 lg:line-clamp-1">
                      {items.slice(0, 2).map((category) => category.name).join(" · ")}
                    </span>
                  </span>
                  <ArrowUpRight className="absolute right-4 top-4 size-5 opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:right-5 sm:top-5 lg:right-6 lg:top-6" aria-hidden />
                </button>
              </DialogTrigger>
              <TileDialogContent className="max-h-[88dvh] grid-rows-[auto_auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-[1.75rem] border-0 bg-card p-0 shadow-2xl [&>button:last-child]:grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/10 [&>button:last-child]:text-white [&>button:last-child]:opacity-100">
                <DialogTitle className="bg-[#211529] py-5 pl-5 pr-16 text-2xl font-extrabold leading-tight tracking-tight text-white">{topic[locale]}</DialogTitle>
                <DialogDescription className="px-5 pt-4 text-sm font-medium">
                  {uk ? "Що ви шукаєте?" : "What are you looking for?"}
                </DialogDescription>
                <div className="grid min-h-0 gap-1 overflow-y-auto overscroll-contain p-3">
                  {items.map((item) => (
                    <DialogClose asChild key={item.slug}>
                      <Link
                        className="group flex items-center justify-between gap-2 rounded-2xl px-3 py-3 transition hover:bg-[#f1ebf6] focus-visible:bg-muted dark:hover:bg-[#33243f]"
                        href={`/search?category=${item.slug}`}
                        loadingName={item.name}
                      >
                        <span>
                          <span className="block font-bold">{item.name}</span>
                          <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{item.description}</span>
                        </span>
                        <ChevronRight aria-hidden className="h-7 w-7 shrink-0 rounded-full bg-muted p-1.5 transition group-hover:bg-[#ffd54d] group-hover:text-[#211529]" />
                      </Link>
                    </DialogClose>
                  ))}
                  {topic.slugs.includes("events") ? (
                    <DialogClose asChild>
                      <Link href="/events" className="mt-2 flex items-center justify-between rounded-full bg-[#ffd54d] px-4 py-3 font-bold text-[#211529]">
                        {uk ? "Календар подій" : "Events calendar"}
                        <ArrowUpRight className="h-5 w-5" aria-hidden />
                      </Link>
                    </DialogClose>
                  ) : null}
                </div>
              </TileDialogContent>
            </Dialog>
          );
        })}
      </div>
    </section>
  );
}
