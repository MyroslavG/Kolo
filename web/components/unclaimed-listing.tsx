"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, PencilLine, Trash2 } from "lucide-react";

import { listingCopy, requestKinds, validRequest, type RequestKind } from "../../shared/listing-requests";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { supportEmail } from "@/lib/support-contact";
import type { Locale } from "@/lib/i18n";

type Props = { businessId: string; name: string; locale: Locale };

export function UnclaimedListing(props: Props) {
  return (
    <section className="mt-5 border-t border-foreground/10 pt-4" aria-label={listingCopy[props.locale].badge}>
      <p className="mb-3 text-sm leading-5 text-muted-foreground">{listingCopy[props.locale].notice}</p>
      <div className="grid gap-1">
        {requestKinds.map(kind => <RequestDialog key={kind} {...props} kind={kind} />)}
      </div>
    </section>
  );
}

const icons = { claim: KeyRound, edit: PencilLine, remove: Trash2 };

function RequestDialog({ businessId, name, locale, kind }: Props & { kind: RequestKind }) {
  const copy = listingCopy[locale];
  const Icon = icons[kind];
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const details = String(form.get("details") ?? "").trim();
    if (!validRequest(email, details)) return setError(copy.invalid);
    setError("");
    setPending(true);
    try {
      const { error } = await createClient().from("business_listing_requests")
        .insert({ business_id: businessId, email, kind, details });
      if (error) throw error;
      setSent(true);
    } catch {
      setError(copy.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => {
      if (pending) return;
      setOpen(value);
      if (value) { setSent(false); setError(""); }
    }}>
      <DialogTrigger asChild>
        <Button variant={kind === "claim" ? "brand" : "ghost"}
          className="h-auto min-h-11 w-full whitespace-normal rounded-full px-3 text-center leading-5">
          <Icon aria-hidden />{copy[kind]}
        </Button>
      </DialogTrigger>
      <DialogContent closeDisabled={pending} className="max-h-[90dvh] overflow-y-auto rounded-3xl p-5 sm:p-7">
        <DialogTitle className="flex items-center gap-2 pr-6 text-xl font-extrabold">
          {sent ? <CheckCircle2 className="size-6 shrink-0 text-emerald-600" /> : <Icon className="size-5 shrink-0" />}
          {sent ? copy.received : copy[kind]}
        </DialogTitle>
        <DialogDescription className="leading-5">
          <strong className="mb-1 block text-base text-foreground [overflow-wrap:anywhere]">{name}</strong>
          {sent ? copy.next : copy.prompts[kind]}
        </DialogDescription>
        {sent ? <DialogClose asChild><Button variant="brand">{copy.done}</Button></DialogClose> : (
          <form onSubmit={submit} className="grid min-w-0 gap-4 text-sm">
            {kind === "claim" && <p className="rounded-xl bg-muted p-3">{copy.invite}</p>}
            <label className="grid gap-1.5 font-semibold">{copy.email}
              <input type="email" name="email" required autoComplete="email" maxLength={254}
                className="min-w-0 rounded-xl border bg-background px-3 py-2 text-base font-normal" />
            </label>
            <label className="grid gap-1.5 font-semibold">{copy.details}
              <textarea name="details" required minLength={3} maxLength={1200} rows={4}
                className="min-w-0 resize-y rounded-xl border bg-background px-3 py-2 text-base font-normal" />
            </label>
            <p className="text-xs leading-5 text-muted-foreground">{copy.privacy}</p>
            {error && <p role="alert" className="text-sm text-destructive">{error}{" "}
              <a href={"mailto:" + supportEmail} className="underline">{supportEmail}</a></p>}
            <div className="flex flex-wrap justify-end gap-2">
              <DialogClose asChild><Button type="button" disabled={pending} variant="ghost">{copy.cancel}</Button></DialogClose>
              <Button type="submit" variant="brand" disabled={pending}>{pending ? copy.busy : copy.send}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
