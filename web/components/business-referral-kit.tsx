"use client";

import { useState } from "react";
import { Check, Copy, Download, QrCode, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  getBusinessReferralQrUrl,
  getBusinessReferralUrl,
} from "@/lib/partner-kit";
import type { Locale } from "@/lib/i18n";

type BusinessReferralKitProps = {
  business: {
    city: string;
    id: string;
    name: string;
    slug: string;
  };
  locale: Locale;
};

type GeneratedKit = {
  message: string;
  qrUrl: string;
  referralUrl: string;
};

const text = {
  uk: {
    copyLink: "Скопіювати посилання",
    copyPost: "Скопіювати текст",
    copied: "Скопійовано",
    description: "Надішліть клієнтам посилання або додайте QR-код до візитки.",
    downloadQr: "Завантажити QR-код",
    generate: "Створити посилання та QR-код",
    generatedDescription:
      "Ваше персональне посилання готове. Надішліть його клієнтам або додайте QR-код до матеріалів.",
    share: "Поділитися",
    title: "Посилання й QR-код",
  },
  en: {
    copyLink: "Copy link",
    copyPost: "Copy post text",
    copied: "Copied",
    description: "Send customers your link or print your QR code on a business card.",
    downloadQr: "Download QR code",
    generate: "Generate link and QR code",
    generatedDescription:
      "Your personal link is ready. Send it to customers or add the QR code to your materials.",
    share: "Share",
    title: "Link and QR code",
  },
} satisfies Record<Locale, Record<string, string>>;

export function BusinessReferralKit({
  business,
  locale,
}: BusinessReferralKitProps) {
  const labels = text[locale];
  const [kit, setKit] = useState<GeneratedKit | null>(null);
  const [copied, setCopied] = useState<"link" | "message" | null>(null);

  function generateKit() {
    const referralUrl = getBusinessReferralUrl(business);
    const message =
      locale === "uk"
        ? `Ми є на Kolo — платформі українського бізнесу в Канаді. Знайдіть ${business.name} тут: ${referralUrl}`
        : `We are on Kolo, a platform for Ukrainian businesses in Canada. Find ${business.name} here: ${referralUrl}`;

    setKit({
      message,
      qrUrl: getBusinessReferralQrUrl(referralUrl),
      referralUrl,
    });
  }

  async function copy(value: string, target: "link" | "message") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(target);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  }

  async function share() {
    if (!kit) {
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          text: kit.message,
          title: business.name,
          url: kit.referralUrl,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    await copy(kit.message, "message");
  }

  return (
    <section className="min-w-0 rounded-3xl bg-[#f1ebf6] p-4 text-[#211529] dark:bg-[#33243f] dark:text-white">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#ffd54d] text-[#211529]">
          <QrCode className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold leading-tight tracking-tight">{labels.title}</h3>
          <p className="mt-1.5 text-sm leading-6 text-current/75">
            {kit ? labels.generatedDescription : labels.description}
          </p>
        </div>
      </div>

      {!kit ? (
        <Button variant="brand" className="mt-4 h-11 w-full whitespace-normal rounded-full px-2 leading-tight" onClick={generateKit} type="button">
          <QrCode className="h-4 w-4" />
          {labels.generate}
        </Button>
      ) : (
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 [&_button]:h-auto [&_button]:min-h-10 [&_button]:whitespace-normal [&_button]:rounded-full [&_a]:h-auto [&_a]:min-h-10 [&_a]:whitespace-normal [&_a]:rounded-full">
          <div className="grid min-w-0 grid-cols-1 gap-3">
            {/* The endpoint only accepts Kolo referral URLs and renders the QR locally. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={labels.title}
              className="mx-auto aspect-square w-44 max-w-full rounded-2xl border-0 bg-white p-2"
              src={kit.qrUrl}
            />
            <div className="grid min-w-0 grid-cols-1 gap-2">
              <p className="max-h-24 select-all overflow-y-auto break-all rounded-xl border bg-background px-3 py-2 text-xs leading-5 text-muted-foreground">
                {kit.referralUrl}
              </p>
              <div className="grid grid-cols-1 gap-2">
                <Button
                  onClick={() => void copy(kit.referralUrl, "link")}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {copied === "link" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied === "link" ? labels.copied : labels.copyLink}
                </Button>
                <Button
                  onClick={() => void share()}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {copied === "message" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                  {copied === "message" ? labels.copied : labels.share}
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Button
                  onClick={() => void copy(kit.message, "message")}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <Copy className="h-4 w-4" />
                  {labels.copyPost}
                </Button>
                <Button asChild size="sm" type="button" variant="ghost">
                  <a download={`${business.slug}-kolo-qr.svg`} href={kit.qrUrl}>
                    <Download className="h-4 w-4" />
                    {labels.downloadQr}
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
