"use client";

import { NavigationLink as Link } from "@/components/navigation-feedback";
import { HeaderSignIn } from "@/components/header-sign-in";
import { useState } from "react";
import { KoloLogo } from "@/components/kolo-logo";
import {
  ArrowLeft,
  ChevronRight,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  Grid3X3,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Newspaper,
  RadioTower,
  Search,
  SearchCheck,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

import { signOut } from "@/app/auth/actions";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { copy, type Locale } from "@/lib/i18n";

type MobileNavProps = {
  isAdmin: boolean;
  isSignedIn: boolean;
  locale: Locale;
  supabaseConfigured: boolean;
};

export function MobileNav({
  isAdmin,
  isSignedIn,
  locale,
  supabaseConfigured,
}: MobileNavProps) {
  const labels = copy[locale].header;
  const common = copy[locale].common;

  const [adminOpen, setAdminOpen] = useState(false);
  const adminItems = [
    { href: "/admin/registrations", icon: ShieldCheck, label: labels.admin },
    { href: "/admin/users", icon: UsersRound, label: labels.adminUsers },
    { href: "/admin/notifications", icon: Bell, label: labels.adminNotifications },
    { href: "/admin/analytics", icon: BarChart3, label: labels.adminAnalytics },
    { href: "/admin/search-quality", icon: SearchCheck, label: labels.adminSearchQuality },
    { href: "/admin/media", icon: RadioTower, label: labels.adminMedia },
    { href: "/admin/coverage", icon: Grid3X3, label: labels.adminCoverage },
    { href: "/admin/prospects", icon: ClipboardList, label: labels.adminProspects },
  ];

  const navItems = [
    {
      href: "/search",
      icon: Search,
      label: common.search,
    },
    {
      href: "/feed",
      icon: Newspaper,
      label: labels.feed,
    },
    {
      href: "/events",
      icon: CalendarDays,
      label: locale === "uk" ? "Події" : "Events",
    },
    {
      href: "/register",
      icon: BriefcaseBusiness,
      label: labels.listBusiness,
    },
    {
      href: "/dashboard",
      icon: LayoutDashboard,
      label: labels.dashboard,
    },
  ];

  if (isSignedIn) {
    navItems.splice(2, 0, {
      href: "/messages",
      icon: MessageCircle,
      label: labels.messages,
    });
  }

  return (
    <Dialog onOpenChange={() => setAdminOpen(false)}>
      <DialogTrigger asChild>
        <Button
          aria-label={labels.menu}
          className="rounded-full"
          size="icon"
          variant="ghost"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="left-auto right-[max(0.5rem,env(safe-area-inset-right))] top-[calc(var(--safe-top)+0.5rem)] z-[90] flex max-h-[calc(100dvh-var(--safe-top)-env(safe-area-inset-bottom)-1rem)] [@media(max-height:460px)]:gap-1.5 [@media(max-height:460px)]:py-2 w-[min(24rem,calc(100vw-1rem))] max-w-none translate-x-0 translate-y-0 flex-col gap-3 overflow-y-auto overscroll-contain rounded-[1.75rem] border-0 bg-[#fbf9fc] p-4 text-[#211529] shadow-2xl data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right dark:bg-[#211529] dark:text-white [&>button:last-child]:right-3 [&>button:last-child]:top-3 [&>button:last-child]:grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-foreground/5">
        <DialogTitle className="sr-only">{labels.ariaNav}</DialogTitle>
        <DialogDescription className="sr-only">{labels.mobileMenuDescription}</DialogDescription>
        <div className="flex shrink-0 items-center gap-2 pr-10">
          <DialogClose asChild>
            <Link href="/" className="mr-auto rounded-full" aria-label={labels.ariaHome}>
              <KoloLogo />
            </Link>
          </DialogClose>
          <LanguageToggle locale={locale} />
          <ThemeToggle locale={locale} />
        </div>
        <nav aria-label={labels.ariaNav} className="flex shrink-0 flex-col gap-0.5 [@media(max-height:460px)]:[&_a]:min-h-9 [@media(max-height:460px)]:[&_a]:py-1 [@media(max-height:460px)]:[&_a]:text-sm">
          {isAdmin && adminOpen ? (
            <button
              type="button"
              className="flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-bold text-muted-foreground hover:bg-foreground/5"
              onClick={() => setAdminOpen(false)}
            >
              <ArrowLeft className="h-4 w-4" />
              {locale === "uk" ? "Назад" : "Back"}
            </button>
          ) : null}
          {(isAdmin && adminOpen ? adminItems : navItems).map(({ href, label, icon: Icon }) => (
            <DialogClose asChild key={href}>
              <Link
                className="group flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2 text-base font-bold tracking-tight transition hover:bg-[#ffd54d] hover:text-[#211529] focus-visible:bg-[#ffd54d] focus-visible:text-[#211529]"
                href={href}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden />
                {label}
                <ChevronRight className="ml-auto h-4 w-4 shrink-0 opacity-45" aria-hidden />
              </Link>
            </DialogClose>
          ))}
          {isAdmin && !adminOpen ? (
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-base font-bold hover:bg-foreground/5"
            >
              <ShieldCheck className="h-5 w-5" />
              {labels.admin}
              <ChevronRight className="ml-auto h-4 w-4 opacity-45" />
            </button>
          ) : null}
        </nav>
        <div className="shrink-0">
          {!supabaseConfigured ? (
            <Button asChild className="w-full" variant="outline">
              <Link href="/register">{labels.setupSupabase}</Link>
            </Button>
          ) : isSignedIn ? (
            <form action={signOut}>
              <Button className="h-11 w-full rounded-full" type="submit" variant="secondary">
                <LogOut className="h-4 w-4" />
                {labels.signOut}
              </Button>
            </form>
          ) : (
            <HeaderSignIn locale={locale} label={labels.signIn} drawer />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
