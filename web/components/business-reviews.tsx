import Link from "next/link";
import { signInWithGoogle } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { reviewColumns, reviewsCopy } from "../../shared/business-reviews";
import { ReviewForm } from "./review-form";

export async function BusinessReviews({
  businessId,
  slug,
  userId,
  locale,
  page,
}: {
  businessId: string;
  slug: string;
  userId?: string;
  locale: "uk" | "en";
  page: number;
}) {
  if (!isSupabaseConfigured()) return null;
  const db = await createClient();
  const t = reviewsCopy[locale];
  const path = "/business/" + encodeURIComponent(slug);
  const size = 10;
  const [list, mine] = await Promise.all([
    db
      .from("business_reviews")
      .select(reviewColumns)
      .eq("business_id", businessId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .order("id")
      .range((page - 1) * size, page * size),
    userId
      ? db
          .from("business_reviews")
          .select(reviewColumns)
          .eq("author_id", userId)
          .eq("business_id", businessId)
          .maybeSingle()
      : null,
  ]);
  const rows = list.data ?? [];
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="scroll-mt-24 rounded-[1.5rem] border bg-card px-5 py-4 sm:px-7 sm:py-5"
    >
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-3">
        <h2 id="reviews-heading" className="text-xl font-bold">
          {t.title}
        </h2>
        {list.error || mine?.error ? (
          <p role="alert" className="col-span-full py-2">
            {t.error}
          </p>
        ) : userId ? (
          <ReviewForm
            key={businessId + userId}
            businessId={businessId}
            locale={locale}
            mine={mine?.data ?? null}
          />
        ) : (
          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={path + "#reviews"} />
            <button
              title={t.signIn}
              className="min-h-11 text-sm font-semibold text-primary hover:underline"
            >
              {t.add}
            </button>
          </form>
        )}
        {!list.error && !mine?.error && !rows.length && !mine?.data && (
          <p className="col-span-full pb-1 text-sm text-muted-foreground peer-aria-expanded:hidden">
            {t.empty}
          </p>
        )}
      </div>
      {!list.error && !mine?.error && (
        <>
          {rows.length > 0 && (
            <ul className="mt-1 divide-y border-t">
              {rows.slice(0, size).map((row) => (
                <li key={row.id} className="space-y-1 py-3 last:pb-0">
                  <span
                    role="img"
                    aria-label={t.rating + " " + row.rating + "/5"}
                    className="text-primary"
                  >
                    {"★".repeat(row.rating)}
                    {"☆".repeat(5 - row.rating)}
                  </span>
                  {row.body && (
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {row.body}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {(page > 1 || rows.length > size) && (
            <nav
              aria-label={t.title}
              className="mt-3 flex gap-6 text-sm font-semibold"
            >
              {page > 1 && (
                <Link href={path + "?reviews=" + (page - 1) + "#reviews"}>
                  {locale === "uk" ? "Попередні" : "Previous"}
                </Link>
              )}
              {rows.length > size && (
                <Link href={path + "?reviews=" + (page + 1) + "#reviews"}>
                  {t.more}
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
