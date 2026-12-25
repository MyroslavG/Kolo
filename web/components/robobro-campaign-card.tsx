"use client";

import Image from "next/image";
import { ArrowUpRight, Heart, Pin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { trackAnalyticsEvent } from "@/lib/analytics";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { robobroCampaign, robobroCopy } from "../../shared/robobro";

export function RoboBroCampaignCard({
  locale,
  placement,
}: {
  locale: Locale;
  placement: "home" | "feed";
}) {
  if (!robobroCampaign.enabled) return null;

  const labels = robobroCopy[locale];
  const isPost = placement === "feed";

  function trackDonationClick() {
    void trackAnalyticsEvent({
      event_type: "contact_click",
      contact_type: "link",
      metadata: {
        campaign: robobroCampaign.id,
        action: "donate",
        surface: `${placement}_campaign`,
        destination: robobroCampaign.url,
      },
    });
  }

  return (
    <article
      aria-labelledby={`robobro-${placement}-title`}
      className="overflow-hidden rounded-[1.75rem] bg-[#f1ebf6] text-[#211529] dark:bg-[#33243f] dark:text-white"
      id={`robobro-${placement}`}
    >
      {isPost ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-current/10 px-5 py-3 text-xs font-bold text-current/75">
          <span className="inline-flex items-center gap-1.5 text-current">
            <Pin aria-hidden="true" className="h-3.5 w-3.5" />
            {labels.pinned}
          </span>
          <span>Kolo · {labels.badge}</span>
        </div>
      ) : null}
      <div className={isPost ? "grid grid-cols-[5.5rem_minmax(0,1fr)] items-center sm:grid-cols-[2fr_3fr] lg:grid-cols-1" : "grid items-center sm:grid-cols-[2fr_3fr]"}>
        <div className={isPost ? "relative grid h-24 place-items-center sm:h-48 lg:h-40" : "relative grid h-48 place-items-center sm:h-full sm:min-h-64 md:min-h-72"}>
          <div aria-hidden className={cn("absolute h-[82%] max-h-64 aspect-square rounded-full bg-[#ffd54d]", !isPost && "sm:h-auto sm:w-[78%] sm:max-w-64")} />
          <Image
            alt={labels.imageAlt}
            className={cn("object-contain drop-shadow-[0_10px_6px_#21152922] sm:p-6", isPost ? "p-1.5" : "p-4")}
            fill
            sizes="(min-width: 1280px) 480px, (min-width: 640px) 40vw, 100vw"
            src="/robobro.png"
          />
        </div>
        <div className={isPost ? "flex min-w-0 flex-col items-start py-4 pr-4 sm:p-5 lg:pt-0" : "flex min-w-0 flex-col items-start px-5 pb-6 pt-1 sm:py-8 sm:pr-8 md:py-10"}>
          {!isPost ? (
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#563963] dark:text-[#ffd54d]">
              <Heart aria-hidden="true" className="h-4 w-4 fill-current" />
              {labels.badge}
            </span>
          ) : null}
          <h2
            className={cn("text-balance text-2xl font-extrabold leading-tight tracking-[-0.04em]", isPost ? "text-xl sm:text-2xl" : "mt-2 text-[clamp(1.65rem,3.5vw,3rem)]")}
            id={`robobro-${placement}-title`}
          >
            {labels.title}
          </h2>
          <p className={cn("max-w-lg text-current/75", isPost ? "mt-1.5 text-sm leading-5" : "mt-3 text-sm leading-6 md:text-base")}>
            {labels.summary}
          </p>
          <div className={cn("flex w-full flex-wrap items-center gap-x-4 gap-y-2", isPost ? "mt-3" : "mt-5")}>
            <Button asChild variant="ghost" className={cn("h-12 w-full rounded-full bg-gradient-to-b from-[#ffe384] to-[#ffd54d] px-6 text-base font-extrabold text-[#211529] shadow-[inset_0_1px_2px_#ffffffaa,0_3px_7px_#21152916] hover:text-[#211529] hover:brightness-105 sm:w-auto", isPost && "h-10 w-auto px-4 text-sm")}>
              <a
                aria-label={labels.donateLabel}
                href={robobroCampaign.url}
                onClick={trackDonationClick}
                rel="noopener noreferrer"
                target="_blank"
              >
                {labels.donate}
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </a>
            </Button>
            <p className={cn("w-full text-xs leading-5 text-current/75 sm:w-auto sm:text-left", !isPost && "text-center")}>
              {labels.destination}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
