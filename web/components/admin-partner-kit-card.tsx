"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, Link2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Locale } from "@/lib/i18n";

type PartnerKitCardProps = {
  businessName: string;
  category: string;
  city: string;
  locale: Locale;
  partnerCode: string;
  qrUrl: string;
  referralUrl: string;
};

export function AdminPartnerKitCard({
  businessName,
  category,
  city,
  locale,
  partnerCode,
  qrUrl,
  referralUrl,
}: PartnerKitCardProps) {
  const labels =
    locale === "uk"
      ? {
          copyLink: "Копіювати посилання",
          copyPost: "Копіювати допис",
          copied: "Скопійовано",
          downloadQr: "Завантажити QR",
          referralLink: "Персональне посилання",
          shareText: "Текст для допису",
        }
      : {
          copyLink: "Copy link",
          copyPost: "Copy post",
          copied: "Copied",
          downloadQr: "Download QR",
          referralLink: "Unique referral link",
          shareText: "Post copy",
        };
  const [copied, setCopied] = useState<"link" | "post" | null>(null);
  const shareText =
    locale === "uk"
      ? `Підтримуємо українські бізнеси в Оттаві. Знайдіть послуги, магазини й спеціалістів у Kolo: ${referralUrl}`
      : `Find Ukrainian businesses, services, and specialists in Ottawa on Kolo: ${referralUrl}`;

  async function copy(value: string, kind: "link" | "post") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  }

  return (
    <Card>
      <CardContent className="grid gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_172px] sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{city}</Badge>
            <Badge variant="outline">{category}</Badge>
          </div>
          <h2 className="mt-3 text-2xl font-black">{businessName}</h2>

          <div className="mt-5 rounded-md border bg-muted/30 p-3">
            <p className="text-xs font-bold uppercase tracking-normal text-muted-foreground">
              {labels.referralLink}
            </p>
            <code className="mt-2 block break-all text-xs leading-5 text-foreground">
              {referralUrl}
            </code>
            <code className="mt-3 block text-xs font-bold text-muted-foreground">
              partner={partnerCode}
            </code>
          </div>

          <div className="mt-3 rounded-md border bg-muted/30 p-3">
            <p className="text-xs font-bold uppercase tracking-normal text-muted-foreground">
              {labels.shareText}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{shareText}</p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => copy(referralUrl, "link")} size="sm" type="button">
              {copied === "link" ? <Check /> : <Link2 />}
              {copied === "link" ? labels.copied : labels.copyLink}
            </Button>
            <Button
              onClick={() => copy(shareText, "post")}
              size="sm"
              type="button"
              variant="outline"
            >
              {copied === "post" ? <Check /> : <Copy />}
              {copied === "post" ? labels.copied : labels.copyPost}
            </Button>
          </div>
        </div>

        <div className="grid justify-items-center gap-3 rounded-md border bg-background p-3">
          <Image
            alt={`${businessName} Kolo referral QR code`}
            className="h-36 w-36"
            height={144}
            src={qrUrl}
            unoptimized
            width={144}
          />
          <Button asChild className="w-full" size="sm" variant="outline">
            <a download={`${partnerCode}-qr.svg`} href={qrUrl}>
              <Download />
              {labels.downloadQr}
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
