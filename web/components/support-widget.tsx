import { Coffee } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n";

const supportUrl =
  process.env.NEXT_PUBLIC_BUY_ME_A_COFFEE_URL ??
  "https://buymeacoffee.com/koloapp";

const labels = {
  uk: "Підтримати",
  en: "Support",
} as const;

type SupportWidgetProps = {
  locale: Locale;
};

export function SupportWidget({ locale }: SupportWidgetProps) {
  return (
    <Button
      asChild
      className="group fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-40 h-14 gap-0 rounded-full border-0 bg-[#563963] px-[18px] text-base text-white shadow-[0_4px_14px_#170c2333] hover:bg-[#493054] hover:text-white motion-reduce:transition-none [&_svg]:size-5"
      variant="ghost"
    >
      <a
        aria-label={`${labels[locale]} Kolo`}
        href={supportUrl}
        rel="noreferrer"
        target="_blank"
      >
        <Coffee aria-hidden />
        <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-200 ease-out group-focus-visible:grid-cols-[1fr] motion-reduce:transition-none [@media(hover:hover)]:group-hover:grid-cols-[1fr]">
          <span className="overflow-hidden">
            <span className="block pl-2.5">{labels[locale]} Kolo</span>
          </span>
        </span>
      </a>
    </Button>
  );
}
