import { ArrowRight, LockKeyhole } from "lucide-react";
import { signInWithGoogle } from "@/app/auth/actions";
import { KoloLogo } from "@/components/kolo-logo";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n";

export function SignInPanel({
  locale,
  next,
  error,
}: {
  locale: Locale;
  next: string;
  error?: "setup" | "failed";
}) {
  const uk = locale === "uk";
  const path = next.split("?")[0];
  const prompt = path === "/messages"
    ? (uk ? "Увійдіть, щоб відкрити розмову та відповісти на повідомлення." : "Sign in to open your conversation and reply.")
    : path.startsWith("/business/")
      ? (uk ? "Після входу ви повернетеся до профілю бізнесу, де зможете переглянути контакти й написати власнику." : "You’ll return to the business profile to view contact details or message the owner.")
      : path === "/feed"
        ? (uk ? "Після входу ви повернетеся до стрічки, щоб додати допис або відповісти." : "After sign-in, return to the feed to post or reply.")
        : path === "/events"
          ? (uk ? "Увійдіть, щоб зберегти подію у своєму кабінеті." : "Sign in to save an event to your account.")
          : (uk ? "Зберігайте бізнеси й події, стежте за пошуками та читайте повідомлення." : "Save businesses and events, follow searches and read your messages.");
  const unavailable = error === "setup";

  return (
    <section className="container grid min-h-[62dvh] place-items-center py-8 sm:py-14">
      <div className="w-full min-w-0 max-w-lg overflow-hidden rounded-[1.75rem] border border-foreground/10 bg-card shadow-xl">
        <div className="bg-[#211529] p-6 text-white sm:p-9">
          <div className="inline-grid size-16 place-items-center rounded-full bg-[#ffd54d] [&_img]:brightness-100 [&_img]:invert-0">
            <KoloLogo />
          </div>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-[-0.045em] sm:text-5xl">
            {error ? (uk ? "Не вдалося увійти" : "Sign-in failed") : (uk ? "Увійти в Kolo" : "Sign in to Kolo")}
          </h1>
          <p className="mt-3 max-w-sm leading-6 text-white/80">
            {unavailable
              ? (uk ? "Вхід тимчасово недоступний. Спробуйте пізніше." : "Sign-in is temporarily unavailable. Please try again later.")
              : error
                ? (uk ? "Спробуйте ще раз, щоб повернутися до потрібної сторінки." : "Try again to return to the page you were viewing.")
                : prompt}
          </p>
        </div>
        <div className="grid gap-4 p-5 sm:p-7">
          {!unavailable ? (
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={next} />
              <Button type="submit" variant="brand" className="h-14 w-full rounded-full bg-gradient-to-b from-[#ffe384] to-[#ffd54d] px-3 text-base font-extrabold text-[#211529] hover:text-[#211529] hover:brightness-105">
                {uk ? "Увійти через Google" : "Continue with Google"} <ArrowRight aria-hidden />
              </Button>
            </form>
          ) : null}
          <p className="flex items-start gap-2 text-sm leading-5 text-muted-foreground">
            <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden />
            {uk ? "Kolo не отримує ваш пароль Google." : "Your Google password stays with Google."}
          </p>
        </div>
      </div>
    </section>
  );
}
