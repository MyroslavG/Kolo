import { NavigationLink as Link } from "@/components/navigation-feedback";
import type { Locale } from "@/lib/i18n";
import { getHomeRetention, getSavedSearchHref } from "@/lib/retention";
import { getCategory } from "@/lib/data";
import { localizeCategory } from "@/lib/i18n";

export async function HomeRetention({ userId, locale }: { userId: string; locale: Locale }) {
  const { updates, searches } = await getHomeRetention(userId);
  if (!updates.length && !searches.length) return null;
  const uk = locale === "uk";
  const sections = [
    { kind: "match", label: uk ? "Нові результати збережених пошуків" : "New matches for your saved searches" },
    { kind: "following", label: uk ? "Нове від бізнесів, за якими ви стежите" : "New from businesses you follow" },
  ];

  return (
    <aside className="grid gap-4 rounded-lg border bg-card p-4 text-card-foreground">
      {sections.map(({ kind, label }) => {
        const items = updates.filter((update) => update.kind === kind);
        return items.length ? (
          <section key={kind}>
            <h2 className="text-sm font-black">{label}</h2>
            <ul className="mt-2 grid gap-2">
              {items.map((item) => (
                <li key={item.content_id ?? item.business_slug}>
                  <Link
                    className="block rounded-md border p-2 text-sm font-semibold hover:bg-muted"
                    loadingName={item.business_name}
                    href={`/business/${encodeURIComponent(item.business_slug)}${item.content_id ? "?content=" + encodeURIComponent(item.content_id) : ""}`}
                  >
                    {item.title}
                    {item.title !== item.business_name ? (
                      <span className="block text-xs text-muted-foreground">{item.business_name}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
      {searches.length ? (
        <section>
          <h2 className="text-sm font-black">{uk ? "Збережені пошуки" : "Saved searches"}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {searches.map((search) => {
              const category = getCategory(search.category_slug);
              return (
                <Link key={search.id} href={getSavedSearchHref(search)} className="rounded-md border px-2 py-1 text-sm hover:bg-muted">
                  {[search.query, search.city, category ? localizeCategory(category, locale).name : ""].filter(Boolean).join(" · ")}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </aside>
  );
}
