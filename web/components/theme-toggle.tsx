"use client";

import { useId } from "react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { copy, type Locale } from "@/lib/i18n";

type ThemeToggleProps = {
  locale: Locale;
};

export function ThemeToggle({ locale }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const maskId = useId();
  const isDark = resolvedTheme === "dark";
  const label = copy[locale].theme.toggle;

  return (
    <Button
      aria-label={label}
      size="icon"
      variant="ghost"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      title={label}
    >
      <svg aria-hidden className="theme-symbol size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" stroke="none" />
          <circle className="theme-shadow" cx="25" cy="-1" r="8" fill="black" stroke="black" />
        </mask>
        <circle className="theme-disc" cx="12" cy="12" r="4" mask={"url(#" + maskId + ")"} />
        <path className="theme-rays" d="M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.93 4.93l1.41 1.41 M17.66 17.66l1.41 1.41 M4.93 19.07l1.41-1.41 M17.66 6.34l1.41-1.41" />
      </svg>
    </Button>
  );
}
