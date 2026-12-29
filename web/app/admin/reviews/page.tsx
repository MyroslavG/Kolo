import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { isCurrentUserAdmin } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { getRequestLocale } from "@/lib/locale";

async function moderate(data: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) notFound();
  const id = String(data.get("id")),
    status = data.get("status");
  if (status !== "approved" && status !== "rejected") return;
  const db = await createClient();
  const result = await db
    .from("business_reviews")
    .update({ status })
    .eq("id", id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (result.error) throw new Error("Could not moderate review");
  revalidatePath("/admin/reviews");
  revalidatePath("/business/[slug]", "page");
  redirect(result.data ? "/admin/reviews" : "/admin/reviews?resolved=1");
}
export default async function ReviewQueue({
  searchParams,
}: {
  searchParams: Promise<{ resolved?: string }>;
}) {
  if (!(await isCurrentUserAdmin())) notFound();
  const uk = (await getRequestLocale()) === "uk",
    db = await createClient();
  const { data, error } = await db
    .from("business_reviews")
    .select("id,rating,body,businesses(name,slug)")
    .eq("status", "pending")
    .order("created_at")
    .limit(50);
  return (
    <section className="container max-w-3xl space-y-5 py-12">
      <Link href="/admin/registrations" className="underline">
        {uk ? "До адмінки" : "Back to admin"}
      </Link>
      <h1 className="text-3xl font-extrabold">
        {uk ? "Відгуки на перевірці" : "Reviews awaiting approval"}
      </h1>
      {(await searchParams).resolved && (
        <p role="status">
          {uk
            ? "Цей відгук уже опрацьовано."
            : "This review has already been handled."}
        </p>
      )}
      {error ? (
        <p role="alert">
          {uk ? "Не вдалося завантажити відгуки." : "Could not load reviews."}
        </p>
      ) : !data?.length ? (
        <p>
          {uk ? "Усі відгуки опрацьовано." : "No reviews awaiting approval."}
        </p>
      ) : (
        data.map((row) => (
          <article
            key={row.id}
            className="space-y-3 rounded-2xl border bg-card p-5"
          >
            {row.businesses && (
              <Link
                className="font-bold"
                href={"/business/" + row.businesses.slug}
              >
                {row.businesses.name}
              </Link>
            )}
            <p>{row.rating}/5</p>
            {row.body && <p className="whitespace-pre-wrap break-words">{row.body}</p>}
            <div className="flex gap-3">
              {(["approved", "rejected"] as const).map((status) => (
                <form key={status} action={moderate}>
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="status" value={status} />
                  <button
                    type="submit"
                    className={status === "approved"
                      ? "rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground"
                      : "rounded-full border px-4 py-2"}
                  >
                    {status === "approved" ? (uk ? "Схвалити" : "Approve") : (uk ? "Відхилити" : "Reject")}
                  </button>
                </form>
              ))}
            </div>
          </article>
        ))
      )}
    </section>
  );
}
