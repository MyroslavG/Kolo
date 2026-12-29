"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  createContext,
  startTransition,
  useCallback,
  useContext,
  useOptimistic,
  type ComponentProps,
  type ReactNode,
} from "react";
import { LoaderCircle } from "lucide-react";

import type { Locale } from "@/lib/i18n";

const messages = {
  uk: {
    business: "Відкриваємо профіль…",
    search: "Шукаємо…",
    discover: "Завантажуємо добірку…",
    feed: "Завантажуємо стрічку…",
    events: "Завантажуємо події…",
    dashboard: "Відкриваємо кабінет…",
    messages: "Завантажуємо повідомлення…",
    page: "Відкриваємо сторінку…",
  },
  en: {
    business: "Opening business profile…",
    search: "Searching…",
    discover: "Loading recommendations…",
    feed: "Loading feed…",
    events: "Loading events…",
    dashboard: "Opening dashboard…",
    messages: "Loading messages…",
    page: "Opening page…",
  },
};

type Destination = keyof typeof messages.en;
const LocaleContext = createContext<Locale>("uk");

export function useNavigationLocale() {
  return useContext(LocaleContext);
}

type Pending = { destination: Destination; name?: string };
type NavigationOptions = { replace?: boolean; scroll?: boolean; destination?: Destination };
type Navigate = (href: string, name?: string, options?: NavigationOptions) => void;
const NavigateContext = createContext<Navigate | null>(null);

function destinationFor(href: string): Destination {
  const [path, query] = href.split("?");
  if (path.startsWith("/business/")) return "business";
  if (path === "/search") return query ? "search" : "discover";
  if (path === "/feed") return "feed";
  if (path === "/events") return "events";
  if (path === "/messages") return "messages";
  if (path === "/dashboard") return "dashboard";
  return "page";
}

export function NavigationFeedback({ children, locale }: { children: ReactNode; locale: Locale }) {
  const router = useRouter();
  // The layout outlives drawers and search dialogs that close as soon as a link is chosen.
  // Optimistic state clears with the router transition, including cancelled navigations.
  const [pending, show] = useOptimistic<Pending | null>(null);
  const navigate = useCallback<Navigate>((href, name, options) => {
    startTransition(() => {
      const destination = options?.destination ?? destinationFor(href);
      const query = destination === "search" ? new URL(href, window.location.href).searchParams.get("q")?.trim() : "";
      show({ destination, name: query || name });
      const scroll = options?.scroll;
      if (options?.replace) router.replace(href, { scroll });
      else router.push(href, { scroll });
    });
  }, [router, show]);

  return (
    <NavigateContext.Provider value={navigate}>
      <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
      <div
        data-navigation-feedback=""
        role="status"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 top-[calc(var(--header-height)+0.75rem)] z-[100] flex justify-center px-4"
      >
        {pending ? (
          <div className="flex min-w-0 max-w-full items-center gap-3 rounded-3xl border border-white/15 bg-[#211529] px-4 py-3 text-white shadow-[0_8px_30px_#21152936] sm:max-w-md">
            <LoaderCircle aria-hidden className="size-5 shrink-0 text-[#ffd54d] motion-safe:animate-spin" />
            <div className="min-w-0 text-sm leading-5">
              <span className="block font-semibold">{messages[locale][pending.destination]}</span>
              {pending.name ? <strong className="block truncate text-[#ffd54d]">{pending.name}</strong> : null}
            </div>
          </div>
        ) : null}
      </div>
    </NavigateContext.Provider>
  );
}

export function useNavigate() {
  const navigate = useContext(NavigateContext);
  if (!navigate) throw new Error("useNavigate requires NavigationFeedback");
  return navigate;
}

function PendingSearchQuery() {
  const query = useSearchParams()?.get("q")?.trim();
  return query ? <span className="block truncate text-[#ffd54d]">{query}</span> : null;
}

export function LoadingMessage({ destination }: { destination: Destination }) {
  const locale = useContext(LocaleContext);
  return (
    <div role="status" className="flex min-w-0 items-center gap-3 text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#ffd54d] text-[#211529]">
        <LoaderCircle className="size-6 motion-safe:animate-spin" aria-hidden />
      </span>
      <span className="min-w-0">
        {messages[locale][destination]}
        {destination === "search" && <Suspense fallback={null}><PendingSearchQuery /></Suspense>}
      </span>
    </div>
  );
}

type NavigationLinkProps = ComponentProps<typeof Link> & { loadingName?: string; loadingType?: Destination };

export function NavigationLink({ loadingName, loadingType, ...props }: NavigationLinkProps) {
  const navigate = useContext(NavigateContext);
  const { href, scroll, replace } = props;

  // Next only fires onNavigate for a client-side visit, so opening a new tab,
  // downloading a file or following an external link keeps the normal behavior.
  if (!navigate || typeof href !== "string" || !href.startsWith("/") || href.startsWith("//") ||
      href.includes("#") || props.onNavigate || props.as) {
    return <Link {...props} />;
  }
  return (
    <Link
      {...props}
      onNavigate={(event) => {
        event.preventDefault();
        navigate(href, loadingName, { scroll, replace, destination: loadingType });
      }}
    />
  );
}
