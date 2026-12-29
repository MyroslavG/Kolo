"use client";
import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  reviewsCopy,
  reviewLimit,
  type BusinessReview,
} from "../../shared/business-reviews";

export function ReviewForm({
  businessId,
  locale,
  mine,
}: {
  businessId: string;
  locale: "en" | "uk";
  mine: BusinessReview | null;
}) {
  const t = reviewsCopy[locale],
    router = useRouter();
  const [rating, setRating] = useState(0),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  function closePanel() {
    setOpen(false);
    setBody("");
    setRating(0);
    setMessage("");
  }
  async function save(remove = false) {
    if (busy || refreshing || (!remove && !rating)) return;
    setBusy(true);
    setMessage("");
    try {
      const db = createClient();
      const result =
        remove && mine
          ? await db
              .from("business_reviews")
              .delete()
              .eq("id", mine.id)
              .select("id")
              .single()
          : await db
              .from("business_reviews")
              .insert({
                business_id: businessId,
                rating,
                body: body.trim() || null,
              });
      if (result.error) {
        setMessage(result.error.code === "23505" ? t.duplicate : t.error);
        return;
      }
      closePanel();
      trigger.current?.focus();
      setMessage(remove ? "" : t.pending);
      startTransition(() => router.refresh());
    } catch {
      setMessage(t.error);
    } finally {
      setBusy(false);
    }
  }
  const statusMessage =
    (mine && message === t.pending ? "" : message) ||
    (mine && mine.status !== "approved" ? t[mine.status] : "");
  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-controls={panelId}
        aria-expanded={open}
        aria-disabled={busy || refreshing}
        className="peer min-h-11 text-sm font-semibold text-primary hover:underline"
        onClick={() => {
          if (busy || refreshing) return;
          if (open) closePanel();
          else setOpen(true);
        }}
      >
        {mine ? (open ? t.close : t.write) : open ? t.cancel : t.add}
      </button>
      <div id={panelId} hidden={!open} className="col-span-full">
        {open &&
          (mine ? (
            <div className="space-y-1 py-2 text-sm">
              {mine.status === "approved" && <p>{t.approved}</p>}
              {mine.status !== "approved" && (
                <p className="whitespace-pre-wrap break-words">
                  {mine.rating}/5{mine.body && ` · ${mine.body}`}
                </p>
              )}
              <button
                type="button"
                disabled={busy || refreshing}
                className="min-h-11 font-semibold underline"
                onClick={() => {
                  if (window.confirm(t.confirmRemove)) void save(true);
                }}
              >
                {t.remove}
              </button>
            </div>
          ) : (
            <form
              className="grid max-w-xl gap-2 border-t py-3"
              onSubmit={(event) => {
                event.preventDefault();
                void save();
              }}
            >
              <fieldset disabled={busy}>
                <legend className="sr-only">{t.rating}</legend>
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} className="cursor-pointer">
                      <input
                        type="radio"
                        className="peer sr-only"
                        name="rating"
                        required
                        value={n}
                        checked={rating === n}
                        onChange={() => setRating(n)}
                        aria-label={n + "/5"}
                      />
                      <span
                        aria-hidden
                        className="inline-grid size-11 place-items-center rounded-lg text-3xl text-primary peer-focus-visible:ring-2"
                      >
                        {n <= rating ? "★" : "☆"}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <textarea
                rows={2}
                disabled={busy}
                maxLength={reviewLimit}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                aria-label={t.body}
                placeholder={t.body}
                className="rounded-xl border bg-background px-3 py-2 text-base"
              />
              <button
                disabled={busy || !rating}
                className="min-h-11 w-fit rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {t.submit}
              </button>
            </form>
          ))}
      </div>
      {statusMessage && (
        <p
          role="status"
          className="col-span-full py-1 text-sm text-muted-foreground"
        >
          {statusMessage}
        </p>
      )}
    </>
  );
}
