"use client";
import { useState } from "react";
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
  async function save(remove = false) {
    if (busy || (!remove && !rating)) return;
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
              .insert({ business_id: businessId, rating, body: body.trim() || null });
      if (result.error) {
        setMessage(result.error.code === "23505" ? t.duplicate : t.error);
        return;
      }
      setBody("");
      setRating(0);
      setMessage(remove ? "" : t.pending);
      router.refresh();
    } catch {
      setMessage(t.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      {mine ? (
        <>
          <p className="font-semibold">{t[mine.status]}</p>
          {mine.status !== "approved" && (
            <p className="whitespace-pre-wrap break-words">
              {mine.rating}/5{mine.body && ` · ${mine.body}`}
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            className="text-sm font-semibold underline"
            onClick={() => {
              if (window.confirm(t.confirmRemove)) void save(true);
            }}
          >
            {t.remove}
          </button>
        </>
      ) : (
        <form
          className="grid max-w-xl gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <h3 className="text-lg font-bold">{t.write}</h3>
          <fieldset>
            <legend className="text-sm font-medium">{t.rating}</legend>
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
            maxLength={reviewLimit}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-label={t.body}
            placeholder={t.body}
            className="min-h-24 rounded-xl border bg-background p-3"
          />
          <p className="text-sm text-muted-foreground">{t.notice}</p>
          <button
            disabled={busy || !rating}
            className="w-fit rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50"
          >
            {t.submit}
          </button>
        </form>
      )}
      {message && !(mine && message === t.pending) && (
        <p role="status">{message}</p>
      )}
    </div>
  );
}
