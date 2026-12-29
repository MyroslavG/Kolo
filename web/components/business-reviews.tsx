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
  return (
    <section
      id="reviews"
      className="scroll-mt-24 space-y-5 rounded-[1.5rem] border bg-card p-5 sm:p-8"
    >
      <h2 className="text-2xl font-extrabold">{t.title}</h2>
      {list.error || mine?.error ? (
        <p role="alert">{t.error}</p>
      ) : (
        <>
          {!list.data?.length && (
            <p className="text-muted-foreground">{t.empty}</p>
          )}
          {list.data?.slice(0, size).map((row) => (
            <article key={row.id} className="space-y-1 border-b pb-4">
              <p
                aria-label={t.rating + " " + row.rating + "/5"}
                className="text-xl text-primary"
              >
                {"★".repeat(row.rating)}
                {"☆".repeat(5 - row.rating)}
              </p>
              {row.body && <p className="whitespace-pre-wrap break-words">{row.body}</p>}
            </article>
          ))}
          <div className="flex gap-6 text-sm font-bold">
            {page > 1 && (
              <Link href={path + "?reviews=" + (page - 1) + "#reviews"}>
                {locale === "uk" ? "Попередні" : "Previous"}
              </Link>
            )}
            {list.data && list.data.length > size && (
              <Link href={path + "?reviews=" + (page + 1) + "#reviews"}>
                {t.more}
              </Link>
            )}
          </div>
          {userId ? (
            <ReviewForm
              key={businessId + userId}
              businessId={businessId}
              locale={locale}
              mine={mine?.data ?? null}
            />
          ) : (
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={path + "#reviews"} />
              <button className="rounded-full border px-5 py-3 font-semibold">
                {t.signIn}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
