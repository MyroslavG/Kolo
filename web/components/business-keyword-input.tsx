"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Undo2, X } from "lucide-react";

import { RollingCount, useListMotion } from "@/components/ui/motion";

import {
  BUSINESS_KEYWORD_MAX_COUNT,
  BUSINESS_KEYWORD_MIN_COUNT,
  formatBusinessKeywords,
  parseBusinessKeywords,
} from "@/lib/business-keywords";

type BusinessKeywordInputProps = {
  addLabel: string;
  locale: "uk" | "en";
  defaultValue?: string | null;
  helper: string;
  id: string;
  name: string;
  placeholder: string;
};

export function BusinessKeywordInput({
  addLabel,
  locale,
  defaultValue,
  helper,
  id,
  name,
  placeholder,
}: BusinessKeywordInputProps) {
  const [ordered, setOrdered] = useState(() =>
    parseBusinessKeywords(defaultValue),
  );
  const { list, measure } = useListMotion<HTMLDivElement>();
  const [removed, setRemoved] = useState<string[]>([]);
  const keywords = ordered.filter((keyword) => !removed.includes(keyword));
  const [draft, setDraft] = useState("");
  const submittedValue = formatBusinessKeywords([...keywords, ...parseBusinessKeywords(draft)]);

  function addDraft() {
    if (!draft.trim()) return;
    const nextKeywords = [
      ...keywords,
      ...parseBusinessKeywords(draft).filter(
        (keyword) => !keywords.includes(keyword),
      ),
    ].slice(0, BUSINESS_KEYWORD_MAX_COUNT);

    measure();
    // Keep pending removals in their original positions, even if another
    // keyword is removed or added before the six seconds are up.
    setOrdered([...ordered, ...nextKeywords.filter((word) => !ordered.includes(word))]);
    setRemoved((pending) => pending.filter((word) => !nextKeywords.includes(word)));
    setDraft("");
  }

  function removeKeyword(keyword: string) {
    measure();
    setRemoved((pending) => [...pending, keyword]);
  }

  function finishRemoval(keyword: string, restore: boolean) {
    measure();
    if (!restore) setOrdered((all) => all.filter((item) => item !== keyword));
    setRemoved((pending) => pending.filter((item) => item !== keyword));
  }

  function handleDraftKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== ",") {
      return;
    }

    event.preventDefault();
    addDraft();
  }

  return (
    <div className="grid gap-2">
      <input name={name} type="hidden" value={submittedValue} />
      <div className="min-h-11 rounded-xl border border-input bg-background/85 px-3 py-2 shadow-sm transition focus-within:border-primary/45 focus-within:ring-2 focus-within:ring-ring/25">
        <div ref={list} className="flex flex-wrap gap-2">
          {keywords.map((keyword) => (
            <span
              className="inline-flex max-w-full items-center gap-1.5 rounded-full [overflow-wrap:anywhere] border bg-muted px-3 py-1 text-xs font-bold text-foreground"
              key={keyword}
            >
              {keyword}
              <button
                aria-label={(locale === "uk" ? "Вилучити " : "Remove ") + keyword}
                className="rounded-full text-muted-foreground transition hover:text-foreground"
                onClick={() => removeKeyword(keyword)}
                type="button"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          <input
            className="min-h-7 min-w-0 basis-40 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            id={id}
            onBlur={addDraft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleDraftKeyDown}
            placeholder={
              keywords.length >= BUSINESS_KEYWORD_MAX_COUNT ? "" : placeholder
            }
            value={draft}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
        <span>{BUSINESS_KEYWORD_MIN_COUNT}–{BUSINESS_KEYWORD_MAX_COUNT} · {helper}</span>
        <span>
          <RollingCount value={parseBusinessKeywords(submittedValue).length} />/
          {BUSINESS_KEYWORD_MAX_COUNT}
        </span>
      </div>
      <div aria-live="polite" className="flex flex-wrap gap-2 empty:hidden">
        {removed.map((word) => (
          <UndoKeyword
            key={word}
            word={word}
            locale={locale}
            canRestore={parseBusinessKeywords(submittedValue).length < BUSINESS_KEYWORD_MAX_COUNT}
            finish={finishRemoval}
          />
        ))}
      </div>
      {draft.trim() ? (
        <button
          className="w-fit rounded-md border bg-background px-3 py-1.5 text-xs font-bold transition hover:bg-muted"
          onClick={addDraft}
          type="button"
        >
          {addLabel}
        </button>
      ) : null}

    </div>
  );
}

function UndoKeyword({
  word, locale, canRestore, finish,
}: {
  word: string;
  locale: "uk" | "en";
  canRestore: boolean;
  finish: (word: string, restore: boolean) => void;
}) {
  // Unrelated input edits must not restart the undo window.
  const done = useRef(finish);
  useEffect(() => { done.current = finish; }, [finish]);
  useEffect(() => {
    const timeout = window.setTimeout(() => done.current(word, false), 6000);
    return () => window.clearTimeout(timeout);
  }, [word]);

  return (
    <button
      type="button"
      disabled={!canRestore}
      onClick={() => finish(word, true)}
      className="keyword-undo inline-flex max-w-full items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
    >
      <Undo2 aria-hidden className="size-3.5 shrink-0" />
      {locale === "uk" ? "Скасувати" : "Undo"}
      <span className="truncate">«{word}»</span>
    </button>
  );
}
