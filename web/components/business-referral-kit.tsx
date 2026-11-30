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
    description:
      "Створіть персональне посилання та QR-код, щоб ділитися профілем бізнесу в Kolo. Переходи з нього будуть позначені як рекомендація вашого бізнесу.",
    downloadQr: "Завантажити QR-код",
    generate: "Створити посилання та QR-код",
    generatedDescription:
      "Ваше персональне посилання готове. Надішліть його клієнтам або додайте QR-код до матеріалів.",
    share: "Поділитися",
    title: "Поділіться своїм профілем у Kolo",
  },
  en: {
    copyLink: "Copy link",
    copyPost: "Copy post text",
    copied: "Copied",
    description:
      "Create a personal link and QR code for your Kolo profile. Visits from it will be attributed to your business referral.",
    downloadQr: "Download QR code",
    generate: "Generate link and QR code",
    generatedDescription:
      "Your personal link is ready. Send it to customers or add the QR code to your materials.",
    share: "Share",
    title: "Share your Kolo profile",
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
    <section className="rounded-lg border border-primary/20 bg-primary/5 p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
          <QrCode className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-black">{labels.title}</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {kit ? labels.generatedDescription : labels.description}
          </p>
        </div>
      </div>

      {!kit ? (
        <Button className="mt-4 w-full" onClick={generateKit} type="button">
          <QrCode className="h-4 w-4" />
          {labels.generate}
        </Button>
      ) : (
        <div className="mt-4 grid gap-4">
          <div className="grid gap-3 sm:grid-cols-[132px_1fr] sm:items-center">
            {/* The endpoint only accepts Kolo referral URLs and renders the QR locally. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={labels.title}
              className="mx-auto h-32 w-32 rounded-md border bg-white p-2"
              src={kit.qrUrl}
            />
            <div className="grid gap-2">
              <p className="break-all rounded-md border bg-background px-3 py-2 text-xs leading-5 text-muted-foreground">
                {kit.referralUrl}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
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
              <div className="grid gap-2 sm:grid-cols-2">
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
