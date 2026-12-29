import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getRequestLocale } from "@/lib/locale";
import { isCurrentUserAdmin } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { categories } from "@/lib/data";
import { localizeCategories } from "@/lib/i18n";
import { listingCopy } from "../../../../shared/listing-requests";
import { ClaimAccess } from "./claim-access";

const queue = "/admin/listing-requests";
const fields = ["name","city","category_slug","website","description","keywords","address","phone","instagram"] as const;

async function review(form: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) redirect("/admin/registrations");
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const decision = read("decision");
  const corrections = Object.fromEntries(fields.map(key => [key, read(key)]));
  if (decision === "corrected" && !categories.some(c => c.slug === corrections.category_slug)) {
    redirect(queue + "?error=1");
  }
  if (decision === "removed" && !form.has("confirmed")) redirect(queue + "?error=1");
  const client = await createClient();
  const { error } = await client.rpc("review_listing_request", {
    request_id: read("requestId"),
    decision,
    expected_updated_at: read("version"),
    corrections: decision === "corrected" ? corrections : null,
  });
  if (error) redirect(queue + "?error=1");
  revalidatePath("/business/[slug]", "page");
  for (const path of [queue, "/admin/registrations", "/search", "/"]) revalidatePath(path);
  redirect(queue + "?saved=1");
}

export default async function ListingRequestsPage({ searchParams }: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  if (!(await isCurrentUserAdmin())) redirect("/admin/registrations");
  const locale = await getRequestLocale();
  const uk = locale === "uk";
  const query = await searchParams;
  const client = await createClient();
  const { data, error } = await client.from("business_listing_requests")
    .select("*").is("resolved_at", null).order("created_at").limit(100);
  const requests = data ?? [];
  const ids = [...new Set(requests.map(r => r.business_id))];
  const businesses = ids.length ? await client.from("businesses").select("*").in("id", ids) : null;
  const byId = new Map((businesses?.data ?? []).map(b => [b.id, b]));
  const labels = uk
    ? ["Назва", "Місто", "Категорія", "Сайт", "Опис", "Ключові слова", "Адреса", "Телефон", "Instagram"]
    : ["Name", "City", "Category", "Website", "Description", "Keywords", "Address", "Phone", "Instagram"];
  const input = "mt-1 block w-full rounded-lg border bg-background p-2 font-normal";
  const primary = "min-h-10 rounded-full bg-[#ffd54d] px-4 py-2 font-bold text-[#211529]";
  const loadFailed = error || businesses?.error;
  return <section className="container max-w-4xl space-y-5 py-8">
    <Link href="/admin/registrations" className="font-bold underline">← {uk ? "Заявки бізнесів" : "Business registrations"}</Link>
    <h1 className="text-3xl font-black">{uk ? "Запити щодо профілів" : "Listing requests"}</h1>
    <p className="text-sm text-muted-foreground">{uk
      ? "Перевірте дані через незалежне офіційне джерело. Не надсилайте доступ, доки не перевірите повноваження. Після закриття ми видалимо email і текст запиту з черги."
      : "Check requests against an independent official source. Verify authority before sharing access. Closing a request clears its email and details from the inbox."}</p>
    {(query.error || loadFailed) ? <p role="alert">{uk ? "Не вдалося завершити дію. Перевірте дані й оновіть сторінку." : "Unable to complete the action. Check the listing and refresh."}</p>
      : query.saved ? <p role="status">{uk ? "Запит закрито." : "Request closed."}</p> : null}
    {!loadFailed && !requests.length && <p>{uk ? "Нових запитів немає." : "No pending requests."}</p>}
    {requests.map(r => {
      const b = byId.get(r.business_id);
      if (!b || !r.email) return null;
      const available = b.status === "published" && !b.owner_id && !b.registration_id;
      const keys = <><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="version" value={b.updated_at} /></>;
      return <article key={r.id} className="space-y-4 rounded-3xl border bg-card p-5 text-sm [overflow-wrap:anywhere]">
        <header>
          <p className="text-xs font-bold text-muted-foreground">{listingCopy[locale][r.kind]} · {new Date(r.created_at).toLocaleDateString(uk ? "uk-UA" : "en-CA")}</p>
          <h2 className="mt-1 text-xl font-extrabold"><Link href={"/business/" + b.slug} className="underline">{b.name}</Link> · {b.city}</h2>
        </header>
        <p className="whitespace-pre-wrap rounded-2xl bg-muted p-4">{r.details}</p>
        <a className="inline-block font-bold underline" href={"mailto:" + encodeURIComponent(r.email).replace("%40", "@")}>{r.email}</a>
        {!available ? <p>{uk ? "Профіль уже приховано або має власника." : "This listing is now hidden or claimed."}</p> : null}
        {available && r.kind === "claim" && <ClaimAccess businessId={b.id} email={r.email} locale={locale} />}
        {available && r.kind === "edit" && <details>
          <summary className="cursor-pointer font-bold">{uk ? "Виправити профіль" : "Correct listing"}</summary>
          <form action={review} className="mt-3 grid gap-3 sm:grid-cols-2">{keys}
            {fields.map((key,i) => <label key={key} className={"min-w-0 font-bold " + (key === "description" ? "sm:col-span-2" : "")}>
              {labels[i]}
              {key === "category_slug" ? <select className={input} name={key} defaultValue={b[key]}>{localizeCategories(categories, locale).map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
              : key === "description" ? <textarea className={input} required rows={5} name={key} defaultValue={b[key]} />
              : <input className={input} required={key === "name" || key === "city"} name={key} defaultValue={b[key] ?? ""} />}
            </label>)}
            <button className={primary} name="decision" value="corrected">{uk ? "Зберегти й закрити" : "Save changes and close"}</button>
          </form>
        </details>}
        {available && r.kind === "remove" && <form action={review} className="grid justify-items-start gap-3">{keys}
          <label><input type="checkbox" required name="confirmed" /> {uk ? "Я перевірив запит. Приховати профіль та відкликати запрошення." : "I verified this request. Hide the listing and revoke pending invitations."}</label>
          <button name="decision" value="removed" className={primary}>{uk ? "Приховати профіль" : "Hide listing"}</button>
        </form>}
        <form action={review} className="flex flex-wrap gap-4 border-t pt-3 font-bold">{keys}
          <button name="decision" value="handled">{uk ? "Вирішено окремо" : "Close as handled"}</button>
          <button name="decision" className="text-muted-foreground" value="dismissed">{uk ? "Відхилити" : "Dismiss"}</button>
        </form>
      </article>;
    })}
  </section>;
}
