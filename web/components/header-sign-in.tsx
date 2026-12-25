"use client";

import { UserRound } from "lucide-react";
import { signInWithGoogle } from "@/app/auth/actions";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { CommunityDialog } from "@/components/community-dialog";
import type { Locale } from "@/lib/i18n";

type HeaderSignInProps = {
  locale: Locale;
  label: string;
  mobile?: boolean;
  drawer?: boolean;
};

function GoogleButton({ uk, drawer }: { uk: boolean; drawer: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="brand"
      disabled={pending}
      className={drawer
        ? "h-12 w-full rounded-full bg-[#ffd54d] text-[#211529] hover:bg-[#ffe384] hover:text-[#211529]"
        : "h-12 w-full rounded-full"}
    >
      {pending
        ? (uk ? "Входимо…" : "Signing in…")
        : (uk ? "Увійти через Google" : "Continue with Google")}
    </Button>
  );
}

export function HeaderSignIn({ locale, label, mobile, drawer = false }: HeaderSignInProps) {
  const uk = locale === "uk";

  async function signIn(data: FormData) {
    const { pathname, search, hash } = window.location;
    const destination = new URLSearchParams(search).get("next");
    const useDestination = pathname === "/dashboard" || pathname === "/auth/error";
    const currentPage = pathname === "/" || pathname.startsWith("/auth/")
      ? "/dashboard"
      : pathname + search + hash;

    data.set("next", (useDestination && destination) || currentPage);
    await signInWithGoogle(data);
  }

  const form = (
    <form action={signIn}>
      <GoogleButton uk={uk} drawer={drawer} />
    </form>
  );

  if (drawer) return form;

  return (
    <CommunityDialog
      title={uk ? "Увійти в Kolo" : "Sign in to Kolo"}
      description={uk
        ? "Зберігайте бізнеси й події, пишіть повідомлення та беріть участь в обговореннях."
        : "Save businesses and events, send messages and join discussions."}
      trigger={
        <Button
          size="sm"
          variant="brand"
          className={mobile ? "rounded-full px-3 md:hidden" : "h-10 rounded-full"}
        >
          <UserRound aria-hidden className="hidden sm:block" /> {label}
        </Button>
      }
    >
      {form}
    </CommunityDialog>
  );
}
