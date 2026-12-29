"use client";

import { useActionState } from "react";
import { createClaimInvite } from "@/app/admin/registrations/actions";
import type { Locale } from "@/lib/i18n";

export function ClaimAccess({ businessId, email, locale }: { businessId: string; email: string; locale: Locale }) {
  const [result, action, pending] = useActionState(createClaimInvite, { ok: false, message: "" });
  const uk = locale === "uk";
  return <form className="grid justify-items-start gap-3" action={action}>
    <input type="hidden" name="businessId" value={businessId} />
    <input type="hidden" name="ownerEmail" value={email} />
    <label><input type="checkbox" required /> {uk
      ? "Повноваження та email представника підтверджено."
      : "I verified the representative’s authority and email independently."}</label>
    <button disabled={pending} className="rounded-full bg-[#ffd54d] px-4 py-2 font-bold text-[#211529]">
      {uk ? "Створити приватне запрошення" : "Prepare private invitation"}
    </button>
    {result.ok && result.claimUrl ? <div className="grid min-w-0 gap-2">
      <a className="font-bold underline" href={"mailto:" + encodeURIComponent(email).replace("%40","@") +
        "?subject=" + encodeURIComponent(uk ? "Доступ до профілю Kolo" : "Claim your Kolo profile") +
        "&body=" + encodeURIComponent((uk ? "Увійдіть у Kolo з цією адресою та відкрийте приватне запрошення. " : "Sign in to Kolo with this email and open your private invitation. ") + result.claimUrl)}>
        {uk ? "Відкрити лист із запрошенням" : "Open invitation in email app"}</a>
      <input aria-label={uk ? "Приватне запрошення" : "Private invitation"} className="w-full rounded-lg border bg-background p-2" readOnly value={result.claimUrl} onFocus={e => e.target.select()} />
    </div> : result.message ? <p role="alert">{result.message}</p> : null}
  </form>;
}
