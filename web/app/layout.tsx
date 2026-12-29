import { AppStoreInvite } from "@/components/app-store-invite";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";

import "@/app/globals.css";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { ClientErrorReporter } from "@/components/client-error-reporter";
import { NavigationFeedback } from "@/components/navigation-feedback";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SupportWidget } from "@/components/support-widget";
import { ThemeProvider } from "@/components/theme-provider";
import { getRequestLocale } from "@/lib/locale";
import { Analytics } from "@vercel/analytics/next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://koloapp.ca"),
  title: {
    default: "Kolo | Українські бізнеси в Канаді",
    template: "%s | Kolo",
  },
  description:
    "Знаходьте українські ресторани, юристів, рієлторів, салони, будівельників, репетиторів, автосервіси та продуктові магазини в Канаді.",
  openGraph: {
    title: "Kolo",
    description:
      "Гарний і зручний спосіб знайти українські бізнеси в Канаді.",
    url: "https://koloapp.ca",
    siteName: "Kolo",
    type: "website",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/favicon.png?v=2", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/kolo-logo.png?v=2", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getRequestLocale();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <ClientErrorReporter />
          <Suspense fallback={null}>
            <AnalyticsTracker />
          </Suspense>
          <NavigationFeedback locale={locale}>
            <div className="flex min-h-screen flex-col">
              <SiteHeader locale={locale} />
              <main className="flex-1">{children}</main>
              <div className="bg-background">
                <SiteFooter locale={locale} />
              </div>
            </div>
          </NavigationFeedback>
          <AppStoreInvite locale={locale} />
          <SupportWidget locale={locale} />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
