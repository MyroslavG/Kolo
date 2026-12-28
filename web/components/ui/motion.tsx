"use client";

import { useLayoutEffect, useRef } from "react";

const easing = "cubic-bezier(.2,.75,.25,1)";

function motionAllowed() {
  return typeof Element.prototype.animate === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Capture current visual positions before a local update. A rapid second change
// therefore starts where each item is now, even while its first move is running.
export function useListMotion<T extends HTMLElement>() {
  const list = useRef<T>(null);
  const positions = useRef(new Map<Element, DOMRect>());
  const running = useRef(new WeakMap<Element, Animation>());

  function measure() {
    const saved = positions.current;
    saved.clear();
    if (!list.current || !motionAllowed()) return;
    for (const child of list.current.children) saved.set(child, child.getBoundingClientRect());
  }

  useLayoutEffect(() => {
    const saved = positions.current;
    if (!list.current || !saved.size) return;
    const items = Array.from(list.current.children);
    for (const child of items) running.current.get(child)?.cancel();
    const bounds = items.map((child) => child.getBoundingClientRect());
    items.forEach((child, i) => {
      const before = saved.get(child);
      const x = before ? before.left - bounds[i].left : 0;
      const y = before ? before.top - bounds[i].top : 0;
      if (before && !x && !y) return;
      const start = before ? { translate: x + "px " + y + "px" } : { opacity: 0, translate: "0 4px" };
      running.current.set(child, child.animate([start, { translate: "0 0", opacity: 1 }], {
        duration: before ? 190 : 130, easing,
      }));
    });
    saved.clear();
  });

  return { list, measure };
}

// Keep controls mounted so focus, field values and repeated clicks survive.
export function useDirectionalSlide<T extends HTMLElement>(value: number | string) {
  const element = useRef<T>(null);
  const direction = useRef(1);
  const previous = useRef(value);
  useLayoutEffect(() => {
    const changed = previous.current !== value;
    previous.current = value;
    const node = element.current;
    if (!changed || !node || !motionAllowed()) return;
    const sign = getComputedStyle(node).direction === "rtl" ? -1 : 1;
    const animation = node.animate([
      { translate: sign * direction.current * 18 + "px 0", opacity: 0.7 },
      { translate: "0 0", opacity: 1 },
    ], { duration: 180, easing });
    return () => animation.cancel();
  }, [value]);
  return { element, direction };
}

export function RollingCount({ value }: { value: number }) {
  const previous = useRef(value);
  const current = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = value;
    const node = current.current;
    if (!node || old === value || !motionAllowed()) return;
    const sign = value > old ? 1 : -1;
    const outgoing = node.previousElementSibling as HTMLElement;
    outgoing.textContent = String(old);
    outgoing.style.visibility = "visible";
    const timing = { duration: 170, easing, fill: "both" as const };
    const out = outgoing.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(" + -sign * 100 + "%)" }],
      timing,
    );
    const incoming = node.animate(
      [{ transform: "translateY(" + sign * 100 + "%)" }, { transform: "translateY(0)" }],
      timing,
    );
    return () => {
      outgoing.style.removeProperty("visibility");
      out.cancel();
      incoming.cancel();
    };
  }, [value]);

  return (
    <span className="relative inline-block overflow-hidden align-bottom tabular-nums">
      <span aria-hidden className="absolute inset-0 invisible" />
      <span ref={current} className="block">{value}</span>
    </span>
  );
}
