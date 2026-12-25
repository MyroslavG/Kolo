"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePickerPosition } from "./use-picker-position";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";

type CategoryComboboxProps = {
  inline?: boolean;
  categories: Category[];
  value: string;
  onValueChange: (value: string) => void;
  allLabel?: string;
  ariaLabel: string;
  searchPlaceholder: string;
  emptyLabel: string;
  className?: string;
  triggerClassName?: string;
};

type CategoryOption = Pick<Category, "slug" | "name" | "description">;

export function CategoryCombobox({
  inline = false,
  categories,
  value,
  onValueChange,
  allLabel,
  ariaLabel,
  searchPlaceholder,
  emptyLabel,
  className,
  triggerClassName,
}: CategoryComboboxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);
  const [query, setQuery] = useState("");
  const options = useMemo<CategoryOption[]>(() => {
    const baseOptions = allLabel
      ? [{ slug: "all", name: allLabel, description: "" }]
      : [];

    return [...baseOptions, ...categories];
  }, [allLabel, categories]);
  const selectedOption =
    options.find((option) => option.slug === value) ?? options[0];
  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return options;
    }

    return options.filter((option) =>
      [option.name, option.description, option.slug]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [options, query]);

  usePickerPosition(containerRef, dropdownRef, hasMounted && isOpen);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      const target = event.target as Node;

      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
    };
  }, []);

  function selectCategory(slug: string) {
    if (inline) triggerRef.current?.focus({ preventScroll: true });
    onValueChange(slug);
    setIsOpen(false);
    setQuery("");
  }

  const dropdown = (
    <div
      ref={dropdownRef}
      className={
        inline
          ? "fixed z-50 flex min-w-0 flex-col overflow-hidden rounded-2xl border border-foreground/10 bg-card p-1.5 text-card-foreground shadow-2xl"
          : "fixed z-[9999] flex flex-col overflow-hidden rounded-lg border bg-popover p-2 text-popover-foreground shadow-lift"
      }
    >
      <div className="grid h-10 shrink-0 grid-cols-[1rem_minmax(0,1fr)] items-center gap-2 rounded-md border bg-background px-3">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          autoFocus
          aria-label={searchPlaceholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (inline && filteredOptions.length) {
                selectCategory(filteredOptions[0].slug);
              }
            }

            if (!inline && event.key === "Escape") {
              setIsOpen(false);
            }
          }}
          placeholder={searchPlaceholder}
          className="h-full min-w-0 bg-transparent text-base font-medium outline-none placeholder:text-muted-foreground/75 sm:text-sm"
        />
      </div>

      <div
        role="listbox"
        className={
          inline
            ? "mt-1 min-h-0 overflow-y-auto overscroll-contain"
            : "mt-2 min-h-0 max-h-72 overflow-y-auto"
        }
      >
        {filteredOptions.length > 0 ? (
          filteredOptions.map((option) => {
            const isSelected = option.slug === value;

            return (
              <button
                key={option.slug}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => selectCategory(option.slug)}
                className={cn(
                  "flex w-full items-start rounded-lg py-2 text-left text-sm transition",
                  inline
                    ? "gap-2 px-2 hover:bg-muted aria-selected:bg-[#ffd54d]/20"
                    : "gap-3 px-3 hover:bg-hover-blue hover:text-hover-blue-foreground",
                )}
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                  {isSelected ? <Check className="h-4 w-4" /> : null}
                </span>
                <span className="min-w-0">
                  <span className="block break-words font-semibold">
                    {option.name}
                  </span>
                  {!inline && option.description ? (
                    <span className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {option.description}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })
        ) : (
          <p className="px-3 py-4 text-center text-sm font-semibold text-muted-foreground">
            {emptyLabel}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      data-search-options={inline && isOpen ? "" : undefined}
      onKeyDown={(event) => {
        if (inline && isOpen && event.key === "Escape") {
          event.preventDefault();
          setIsOpen(false);
          triggerRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (
          inline &&
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsOpen(false);
        }
      }}
      className={cn("relative min-w-0", isOpen && "z-[160]", className)}
    >
      <button
        type="button"
        ref={triggerRef}
        aria-label={
          inline ? `${ariaLabel}: ${selectedOption?.name ?? ""}` : ariaLabel
        }
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={cn(
          "flex w-full min-w-0 items-center justify-between gap-2 rounded-sm text-left text-sm font-bold outline-none transition hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/25",
          triggerClassName,
        )}
        onClick={() => {
          setIsOpen((current) => !current);
          setQuery("");
        }}
      >
        <span className="truncate">{selectedOption?.name}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && hasMounted
        ? inline
          ? dropdown
          : createPortal(dropdown, document.body)
        : null}
    </div>
  );
}
