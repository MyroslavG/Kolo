import { SignInPanel } from "@/components/sign-in-panel";
import { authReturnPath } from "@/lib/auth-return";
import { getRequestLocale } from "@/lib/locale";

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; next?: string }>;
}) {
  const { message, next } = await searchParams;
  const locale = await getRequestLocale();
  return (
    <SignInPanel
      locale={locale}
      next={authReturnPath(next, "/dashboard")}
      error={message === "supabase-not-configured" ? "setup" : "failed"}
    />
  );
}
