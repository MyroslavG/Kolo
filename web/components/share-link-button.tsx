"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Check, Share2 } from "lucide-react";

import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const PUBLIC_SHARE_URL = (
  process.env.NEXT_PUBLIC_SHARE_URL ?? "https://koloapp.ca"
).replace(/\/+$/, "");

type ShareLinkButtonProps = {
  className?: string;
  href: string;
  locale: Locale;
  text: string;
  title: string;
  variant?: "icon" | "full";
};

export function ShareLinkButton({
  className,
  href,
  locale,
  text,
  title,
  variant = "icon",
}: ShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);

  function confirmCopy() {
    window.clearTimeout(reset.current);
    setCopied(true);
    reset.current = window.setTimeout(() => setCopied(false), 1800);
  }
  const labels =
    locale === "uk"
      ? {
          copied: "Посилання скопійовано",
          share: "Поділитися",
        }
      : {
          copied: "Link copied",
          share: "Share",
        };
  const label = copied ? labels.copied : labels.share;

  async function handleShare(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    const shareUrl = new URL(href, PUBLIC_SHARE_URL).toString();

    try {
      if (navigator.share) {
        await navigator.share({
          text,
          title,
          url: shareUrl,
        });
        return;
      }

      await navigator.clipboard.writeText(shareUrl);
      confirmCopy();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        confirmCopy();
      }
    }
  }

  return (
    <button
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center rounded-lg border border-border bg-background/95 text-sm font-black text-foreground shadow-sm transition hover:border-primary hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        variant === "icon" ? "h-10 w-10" : "h-11 gap-2 px-4",
        copied ? "border-primary bg-primary/10 text-primary" : null,
        className,
      )}
      onClick={handleShare}
      title={label}
      type="button"
    >
      <span aria-hidden className="copy-status grid size-4 place-items-center" data-copied={copied}>
        <Share2 className="col-start-1 row-start-1 size-4" strokeWidth={2.7} />
        <Check className="col-start-1 row-start-1 size-4" strokeWidth={2.7} />
      </span>
      {variant === "full" ? <span>{label}</span> : null}
    </button>
  );
}
