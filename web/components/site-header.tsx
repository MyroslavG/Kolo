import { NavigationLink as Link } from "@/components/navigation-feedback";
import { HeaderSignIn } from "@/components/header-sign-in";

import { KoloLogo } from "@/components/kolo-logo";

import { AuthMenu } from "@/components/auth-menu";
import { LanguageToggle } from "@/components/language-toggle";
import { MobileNav } from "@/components/mobile-nav";
import { SearchLauncher } from "@/components/search-launcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { UpdateNotifications } from "@/components/update-notifications";
import { Button } from "@/components/ui/button";
import { getVisibleAnnouncements } from "@/lib/announcements";
import { getUnreadFeedActivity } from "@/lib/retention";
import { categories, cities } from "@/lib/data";
import {
  copy,
  localizeCategories,
  localizeCities,
  type Locale,
} from "@/lib/i18n";
import { getCurrentUser, isCurrentUserAdmin } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

type SiteHeaderProps = {
  locale: Locale;
};

export async function SiteHeader({ locale }: SiteHeaderProps) {
  const labels = copy[locale];
  const supabaseConfigured = isSupabaseConfigured();
  const [user, isAdmin] = supabaseConfigured
    ? await Promise.all([getCurrentUser(), isCurrentUserAdmin()])
    : [null, false];
  const isSignedIn = Boolean(user);
  const [announcements, feedActivity] = user
    ? await Promise.all([getVisibleAnnouncements(user.id), getUnreadFeedActivity(user.id)])
    : [[], []];
  const localizedCities = localizeCities(cities, locale).map((city) => ({
    ...city,
    summary: "",
  }));
  const localizedCategories = localizeCategories(categories, locale);

  return (
    <header data-site-header className="pointer-events-none sticky top-[var(--header-offset)] z-40 mt-[var(--header-offset)] flex h-14 items-end [--gutter:0.75rem] sm:[--gutter:1.25rem] pl-[max(var(--gutter),env(safe-area-inset-left))] pr-[max(var(--gutter),env(safe-area-inset-right))]">
      <div className="pointer-events-auto relative isolate mx-auto flex h-14 w-full max-w-[1110px] items-center gap-2 rounded-full border border-white/70 bg-white/80 pl-3 pr-2 text-[#211529] shadow-[0_5px_22px_#2115291a,inset_0_1px_1px_#ffffff80] before:absolute before:inset-0 before:-z-10 before:rounded-full before:backdrop-blur-2xl before:backdrop-saturate-150 sm:gap-4 sm:pl-4 dark:border-white/15 dark:bg-[#211529]/80 dark:text-white">
        <Link
          href="/"
          className="shrink-0 rounded-full [&_img]:h-9 [&_img]:w-9 sm:[&_img]:h-10 sm:[&_img]:w-10"
          aria-label={labels.header.ariaHome}
        >
          <KoloLogo priority />
        </Link>
        <div className="mr-auto min-w-0 max-w-sm flex-1">
          <div className="header-search">
            <SearchLauncher
              categories={localizedCategories}
              cities={localizedCities}
              locale={locale}
              className="border-foreground/10 bg-background/60 font-medium shadow-none"
              tone="header"
            />
          </div>
        </div>
        <nav className="hidden items-center gap-1 md:flex lg:gap-2">
          <Button asChild className="rounded-full" variant="ghost" size="sm">
            <Link href="/feed">{labels.header.feed}</Link>
          </Button>
          <Button asChild className="rounded-full" variant="ghost" size="sm">
            <Link href="/events">{locale === "uk" ? "Події" : "Events"}</Link>
          </Button>
          <Button asChild className="rounded-full" size="sm" variant="brand">
            <Link href="/register">{labels.header.listBusiness}</Link>
          </Button>
        </nav>
        {isSignedIn ? (
          <UpdateNotifications
            announcements={announcements}
            feedActivity={feedActivity}
            locale={locale}
          />
        ) : null}
        <div
          className={cn(
            "hidden items-center gap-1 [&_a]:rounded-full [&_button]:rounded-full",
            isSignedIn ? "xl:flex" : "md:flex",
          )}
        >
          {!isAdmin ? (
            <AuthMenu
              isAdmin={isAdmin}
              isSignedIn={isSignedIn}
              locale={locale}
              supabaseConfigured={supabaseConfigured}
            />
          ) : null}
          <LanguageToggle locale={locale} />
          <ThemeToggle locale={locale} />
        </div>
        {/* The drawer also holds the admin tools, which exceed the desktop bar width. */}
        {!isSignedIn && supabaseConfigured ? (
          <HeaderSignIn locale={locale} label={labels.header.signIn} mobile />
        ) : null}
        <div className={cn(!isAdmin && (isSignedIn ? "xl:hidden" : "md:hidden"))}>
          <MobileNav
            isAdmin={isAdmin}
            isSignedIn={isSignedIn}
            locale={locale}
            supabaseConfigured={supabaseConfigured}
          />
        </div>
      </div>
    </header>
  );
}
