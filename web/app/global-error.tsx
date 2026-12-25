"use client";

import { useEffect, useSyncExternalStore } from "react";

import { reportClientError } from "@/components/client-error-reporter";

import { defaultLocale, localeCookieName, normalizeLocale } from "@/lib/i18n";

function getLocale() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith(`${localeCookieName}=`));
  return normalizeLocale(cookie?.split("=")[1]);
}

function subscribe() {
  return () => {};
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError({
      digest: error.digest,
      message: error.message,
      path: window.location.href,
      source: "react.global_error_boundary",
      stack: error.stack,
    });
  }, [error]);

  const locale = useSyncExternalStore(subscribe, getLocale, () => defaultLocale);
  const uk = locale === "uk";

  // This boundary replaces the root layout, including its styles and providers.
  return (
    <html lang={locale}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <main style={{ display: "grid", minHeight: "100dvh", placeItems: "center" }}>
          <section role="alert" style={{ margin: 16, maxWidth: 520, padding: "32px", borderRadius: 28, background: "#211529", color: "white" }}>
            <h1 style={{ marginTop: 0, letterSpacing: "-0.04em", lineHeight: 1.15 }}>
              {uk ? "Не вдалося відкрити Kolo" : "We couldn’t open Kolo"}
            </h1>
            <button
              type="button"
              onClick={reset}
              style={{ background: "#ffd54d", border: 0, borderRadius: 32, color: "#211529", cursor: "pointer", font: "inherit", fontWeight: 700, padding: "14px 20px" }}
            >
              {uk ? "Спробувати ще раз" : "Try again"}
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
