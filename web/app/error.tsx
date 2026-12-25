"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

import { reportClientError } from "@/components/client-error-reporter";
import { NavigationLink, useNavigationLocale } from "@/components/navigation-feedback";
import { Button } from "@/components/ui/button";

export default function Error({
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
      source: "react.error_boundary",
      stack: error.stack,
    });
  }, [error]);

  const uk = useNavigationLocale() === "uk";

  return (
    <section className="container py-6 sm:py-12">
      <div role="alert" className="mx-auto max-w-2xl rounded-[1.75rem] bg-[#211529] p-6 text-white sm:p-10">
        <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-4xl">
          {uk ? "Не вдалося завантажити сторінку" : "We couldn’t load this page"}
        </h1>
        <p className="mt-3 leading-6 text-white/80">
          {uk ? "Спробуйте ще раз або поверніться на головну." : "Try again or return to the homepage."}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="button" variant="brand" className="min-h-12 rounded-full px-5" onClick={reset}>
            <RotateCcw aria-hidden />
            {uk ? "Спробувати ще раз" : "Try again"}
          </Button>
          <NavigationLink href="/" className="inline-flex min-h-11 items-center font-bold hover:underline">
            {uk ? "На головну" : "Go home"}
          </NavigationLink>
        </div>
      </div>
    </section>
  );
}
