"use client";

import { startTransition, useOptimistic } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { copy, localeCookieName, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type LanguageToggleProps = {
  locale: Locale;
};

export function LanguageToggle({ locale }: LanguageToggleProps) {
  const router = useRouter();
  const [active, select] = useOptimistic(locale);
  const labels = copy[locale].language;

  function setLocale(nextLocale: Locale) {
    if (nextLocale === active) return;
    document.cookie = `${localeCookieName}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    startTransition(() => {
      select(nextLocale);
      router.refresh();
    });
  }

  return (
    <div
      data-language={active}
      aria-label={labels.label}
      className="kolo-language relative isolate grid grid-cols-2 rounded-full border bg-background/60 p-0.5"
      role="group"
    >
      <span aria-hidden className="absolute inset-y-0.5 left-0.5 -z-10 w-[calc(50%-0.125rem)] rounded-full bg-primary shadow-sm" />
      {(["uk", "en"] as const).map((item) => (
        <Button
          key={item}
          aria-pressed={active === item}
          className={cn(
            "h-8 rounded-full px-2 text-xs",
            active === item
              ? "bg-transparent text-primary-foreground hover:bg-transparent hover:text-primary-foreground shadow-none"
              : "bg-transparent shadow-none hover:bg-hover-blue hover:text-hover-blue-foreground",
          )}
          onClick={() => setLocale(item)}
          type="button"
          variant="ghost"
        >
          {labels[item]}
        </Button>
      ))}
    </div>
  );
}
