import { Lock } from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const labels = {
  uk: {
    action: "Увійти через Google",
    contactText:
      "Після входу ви побачите контактні дані, які додав власник.",
    contactTitle: "Як зв’язатися",
    mapText: "Увійдіть, щоб переглянути адреси на карті.",
    mapTitle: "Бізнеси на карті",
  },
  en: {
    action: "Sign in with Google",
    contactText:
      "Sign in to see the contact details shared by the owner.",
    contactTitle: "Get in touch",
    mapText: "Sign in to see business addresses on the map.",
    mapTitle: "Businesses on the map",
  },
} satisfies Record<Locale, Record<string, string>>;

type ContactAccessCardProps = {
  className?: string;
  locale: Locale;
  nextPath: string;
  tone?: "contact" | "map";
};

export function ContactAccessCard({
  className,
  locale,
  nextPath,
  tone = "contact",
}: ContactAccessCardProps) {
  const copy = labels[locale];
  const title = tone === "map" ? copy.mapTitle : copy.contactTitle;
  const text = tone === "map" ? copy.mapText : copy.contactText;

  return (
    <div
      className={cn(
        "rounded-[1.25rem] bg-[#f1ebf6] p-5 text-sm text-[#211529] dark:bg-[#33243f] dark:text-white",
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ffd54d] text-[#211529]">
          <Lock className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-xl font-extrabold leading-tight tracking-tight">{title}</h3>
          <p className="mt-1.5 leading-6 text-[#503a5b] dark:text-white/80">{text}</p>
        </div>
      </div>
      <form action={signInWithGoogle} className="mt-4">
        <input name="next" type="hidden" value={nextPath} />
        <Button className="h-11 w-full rounded-full" variant="brand" type="submit">
          {copy.action}
        </Button>
      </form>
    </div>
  );
}
