import { useLayoutEffect, type RefObject } from "react";

export function usePickerPosition(
  field: RefObject<HTMLElement | null>,
  menu: RefObject<HTMLElement | null>,
  open: boolean,
) {
  useLayoutEffect(() => {
    if (!open || !field.current || !menu.current) return;

    const anchor = field.current.closest("[data-search-field]") ?? field.current;
    const popup = menu.current;
    // The translated dialog is the containing block for its fixed descendants.
    const dialog = anchor.closest('[role="dialog"]');
    const viewport = window.visualViewport;

    function position() {
      const rect = anchor.getBoundingClientRect();
      const origin = dialog?.getBoundingClientRect();
      const padding = 12;
      const gap = 6;
      const width = dialog
        ? rect.width
        : Math.min(Math.max(rect.width, 280), window.innerWidth - 2 * padding);
      const left = Math.max(padding, Math.min(rect.left, window.innerWidth - padding - width));
      const top = viewport?.offsetTop ?? 0;
      const above = rect.top - top - padding - gap;
      const below = top + (viewport?.height ?? window.innerHeight) - rect.bottom - padding - gap;
      const flip = below < 240 && above > below;

      Object.assign(popup.style, {
        width: width + "px",
        left: left - (origin?.left ?? 0) + "px",
        top: flip ? "auto" : rect.bottom + gap - (origin?.top ?? 0) + "px",
        bottom: flip ? (origin?.bottom ?? window.innerHeight) - rect.top + gap + "px" : "auto",
        maxHeight: Math.max(0, Math.min(320, flip ? above : below)) + "px",
      });
    }

    position();
    const observer = new ResizeObserver(position);
    observer.observe(anchor);
    if (dialog) observer.observe(dialog);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
      viewport?.removeEventListener("resize", position);
      viewport?.removeEventListener("scroll", position);
    };
  }, [field, menu, open]);
}
