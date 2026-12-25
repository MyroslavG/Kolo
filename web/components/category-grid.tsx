import { NavigationLink as Link } from "@/components/navigation-feedback";
import {
  ArrowRight,
  CalendarDays,
  Car,
  Calculator,
  Clapperboard,
  Code2,
  Flower2,
  GraduationCap,
  Hammer,
  HeartPulse,
  Home,
  Landmark,
  Megaphone,
  Plane,
  ShieldCheck,
  Sofa,
  Scale,
  Scissors,
  Sparkles,
  ShoppingBasket,
  Store,
  Truck,
  Utensils,
  Wrench,
} from "lucide-react";

import type { Category } from "@/lib/types";

const iconMap = {
  restaurants: Utensils,
  lawyers: Scale,
  realtors: Home,
  "mortgage-brokers": Landmark,
  moving: Truck,
  "insurance-brokers": ShieldCheck,
  bookkeepers: Calculator,
  beauty: Scissors,
  "wellness-care": HeartPulse,
  construction: Hammer,
  "repair-services": Wrench,
  "textile-decor": Sofa,
  cleaning: Sparkles,
  "auto-repair": Car,
  tutors: GraduationCap,
  "it-services": Code2,
  flowers: Flower2,
  events: CalendarDays,
  "travel-tours": Plane,
  photographers: Clapperboard,
  "advertising-services": Megaphone,
  "grocery-stores": ShoppingBasket,
  shops: Store,
} as const;

type CategoryGridProps = {
  categories: Category[];
  citySlug?: string;
};

export function CategoryGrid({ categories, citySlug = "ottawa" }: CategoryGridProps) {
  return (
    <div className="grid gap-x-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {categories.map((category) => {
        const Icon = iconMap[category.slug as keyof typeof iconMap] ?? Home;

        return (
          <Link
            key={category.slug}
            href={`/${citySlug}/${category.slug}`}
            loadingName={category.name}
            loadingType="search"
            className="group border-t py-5 transition hover:border-foreground"
          >
            <span className="flex items-center gap-3">
              <span className="shrink-0 text-foreground">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 text-base font-bold leading-5">
                  <span className="line-clamp-2">{category.name}</span>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                </span>
              </span>
            </span>
            <span className="mt-2 block">
              <span className="line-clamp-3 text-sm leading-5 text-muted-foreground">
                {category.description}
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
