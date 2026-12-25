import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowUpRight, ChevronRight, Scale } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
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
    slugs: ["grocery-stores", "restaurants"],
  },
  {
    uk: "Краса та здоров’я",
    en: "Beauty & health",
    slugs: ["beauty", "wellness-care"],
  },
  {
    uk: "Події та подорожі",
    en: "Events & travel",
    slugs: ["events", "photographers", "travel-tours"],
  },
  {
    uk: "Дім та авто",
    en: "Home & auto",
    slugs: ["construction", "repair-services", "cleaning", "moving", "auto-repair", "realtors"],
  },
  {
    uk: "Покупки й декор",
    en: "Shopping & décor",
    slugs: ["flowers", "shops", "textile-decor"],
  },
  {
    uk: "Фахівці",
    en: "Professional services",
    slugs: ["lawyers", "mortgage-brokers", "insurance-brokers", "bookkeepers", "it-services", "advertising-services", "tutors"],
  },
];

type HomeCategoriesProps = {
  categories: Category[];
  locale: Locale;
  photos: { category: string; src: string }[];
};

export function HomeCategories({ categories, locale, photos }: HomeCategoriesProps) {
  const uk = locale === "uk";
  return (
    <section className="container py-10 md:py-16">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          {uk ? "Що шукаєте?" : "What do you need?"}
        </h2>
        <Link className="inline-flex items-center gap-1 text-sm font-bold hover:underline" href="/search">
          {uk ? "Усі бізнеси" : "All businesses"}
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {topics.map((topic) => {
          const items = topic.slugs.flatMap((slug) => categories.filter((category) => category.slug === slug));
          if (!items.length) return null;
          const cover = topic.slugs.map((slug) => photos.find(({ category }) => category === slug)?.src).find(Boolean);

          return (
            <Dialog key={topic.en}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="group relative isolate flex aspect-[5/6] items-end justify-between overflow-hidden rounded-[1.4rem] bg-[#ffd54d] p-3.5 text-left text-[#211529] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 sm:aspect-[3/2] sm:p-5 lg:aspect-[8/5] lg:p-6"
                >
                  {cover ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt=""
                        className="absolute inset-0 -z-20 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105"
                        loading="lazy"
                        src={cover}
                      />
                      <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#140a1f]/95 via-[#211529]/35 to-transparent" />
                    </>
                  ) : (
                    <Scale className="absolute right-2 top-3 -z-10 h-1/2 w-2/3 -rotate-12 opacity-25" strokeWidth={1.3} aria-hidden />
                  )}
                  <span className={cover ? "text-white" : "text-[#211529]"}>
                    <span className="block text-lg font-extrabold leading-tight tracking-tight sm:text-2xl lg:text-[1.7rem]">
                      {topic[locale]}
                    </span>
                    <span className="mt-2 hidden text-sm leading-snug opacity-90 lg:line-clamp-1">
                      {items.slice(0, 2).map((category) => category.name).join(" · ")}
                    </span>
                  </span>
                  <ArrowUpRight className="absolute right-3 top-3 h-8 w-8 rounded-full bg-white/90 p-1.5 text-[#211529] transition group-hover:bg-[#ffd54d] sm:right-4 sm:top-4 sm:h-10 sm:w-10 sm:p-2.5" aria-hidden />
                </button>
              </DialogTrigger>
              <DialogContent className="max-h-[88dvh] grid-rows-[auto_auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-[1.75rem] border-0 bg-card p-0 shadow-2xl [&>button:last-child]:grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/10 [&>button:last-child]:text-white [&>button:last-child]:opacity-100">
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
              </DialogContent>
            </Dialog>
          );
        })}
      </div>
    </section>
  );
}
