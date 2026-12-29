"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { koloAppStore } from "@/lib/app-store";

const key = "kolo.install.ios.after";
export function AppStoreInvite({ locale }: { locale: "uk" | "en" }) {
  const path = usePathname(),
    [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    const ios =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (
      !ios ||
      !(path === "/" || path === "/feed" || path.startsWith("/business/")) ||
      window.matchMedia("(display-mode: standalone)").matches
    )
      return;
    try {
      if (Number(localStorage.getItem(key)) > Date.now()) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      if (
        document.visibilityState !== "visible" ||
        document.querySelector('[role="dialog"]') ||
        document.activeElement?.matches("input,textarea")
      )
        return;
      setVisible(true);
      try {
        localStorage.setItem(key, String(Date.now() + 14 * 86400000));
      } catch {}
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [path]);
  if (!visible) return null;
  const uk = locale === "uk";
  return (
    <aside
      aria-label="Kolo App"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-3xl border border-white/20 bg-[#24192c] p-3 text-white shadow-xl"
    >
      <span
        aria-hidden
        className="size-12 shrink-0 rounded-2xl bg-[#ffd54d] p-2"
      >
        <span className="block size-full bg-[#211529] [mask:url('/kolo.svg')_center/contain_no-repeat]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">
          {uk ? "Kolo у вашій кишені" : "Take Kolo with you"}
        </p>
        <a
          className="inline-flex min-h-10 items-center font-semibold text-[#ffd54d] underline"
          href={koloAppStore}
          onClick={() => setVisible(false)}
        >
          {uk ? "Завантажити в App Store" : "Download on the App Store"}
        </a>
      </div>
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="grid size-11 shrink-0 place-items-center"
        aria-label={uk ? "Закрити" : "Dismiss"}
      >
        <X size={19} />
      </button>
    </aside>
  );
}
