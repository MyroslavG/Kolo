"use client";

import { type FormEvent, type ReactNode, startTransition, useActionState, useEffect, useRef, useState } from "react";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ImagePlus, MapPin, Send, X } from "lucide-react";

import { parseBusinessKeywords, validateRequiredBusinessKeywords } from "@/lib/business-keywords";
import { submitBusinessRegistration } from "@/app/register/actions";
import { BusinessKeywordInput } from "@/components/business-keyword-input";
import { Button } from "@/components/ui/button";
import { useDirectionalSlide } from "@/components/ui/motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Category, City } from "@/lib/types";
import type { Locale } from "@/lib/i18n";
import type { RegistrationActionState } from "@/app/register/actions";

type BusinessRegistrationFormProps = {
  categories: Category[];
  cities: City[];
  locale: Locale;
};

const text = {
  uk: {
    requiredSection: "Обов'язкові поля",
    optionalSection: "Необов'язкові поля",
    required: "Обов'язково",
    optional: "Необов'язково",
    businessName: "Назва бізнесу",
    category: "Категорія",
    otherCategory: "Інше",
    otherCategoryNote:
      "Опишіть вашу категорію в описі бізнесу, і вона буде додана після перевірки.",
    city: "Місто або локація",
    address: "Адреса",
    phone: "Телефон",
    website: "Сайт",
    instagram: "Instagram",
    logoFile: "Логотип",
    logoHint: "PNG, JPG, WebP, GIF або SVG до 2 MB.",
    servesAllCanada: "Онлайн · по всій Канаді",
    servesAllCanadaHint:
      "Оберіть, якщо ваш бізнес може працювати з клієнтами з будь-якого міста Канади.",
    description: "Опис бізнесу",
    keywords: "Ключові слова для пошуку",
    keywordsAdd: "Додати слово",
    keywordsHelper:
      "Введіть слова чи фрази через кому або натискайте Enter після кожної.",
    keywordsHint:
      "нігті, манікюр, ремонт iPhone",
    submit: "Надіслати на перевірку",
    pending: "Надсилаємо...",
    success: "Заявку успішно надіслано на перевірку.",
  },
  en: {
    requiredSection: "Required fields",
    optionalSection: "Optional fields",
    required: "Required",
    optional: "Optional",
    businessName: "Business name",
    category: "Category",
    otherCategory: "Other",
    otherCategoryNote:
      "Describe your category in the business description, and it will be added after review.",
    city: "City or location",
    address: "Address",
    phone: "Phone",
    website: "Website",
    instagram: "Instagram",
    logoFile: "Logo",
    logoHint: "PNG, JPG, WebP, GIF, or SVG up to 2 MB.",
    servesAllCanada: "Online · Canada-wide",
    servesAllCanadaHint:
      "Choose this if your business can serve clients from any city in Canada.",
    description: "Business description",
    keywords: "Search keywords",
    keywordsAdd: "Add keyword",
    keywordsHelper:
      "Separate words or phrases with commas or press Enter after each one.",
    keywordsHint:
      "nails, manicure, iPhone repair",
    submit: "Submit for review",
    pending: "Submitting...",
    success: "Your business was successfully submitted for review.",
  },
};

const initialRegistrationState: RegistrationActionState = {
  ok: false,
  message: "",
};

export function BusinessRegistrationForm({
  categories,
  cities,
  locale,
}: BusinessRegistrationFormProps) {
  const labels = text[locale];
  const uk = locale === "uk";
  const steps = uk ? ["Про бізнес", "Контакти", "Перегляд"] : ["Details", "Contacts", "Preview"];
  const [step, setStep] = useState(0);
  const slide = useDirectionalSlide<HTMLFieldSetElement | HTMLDivElement>(step);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<Record<string, string>>({});
  const [logo, setLogo] = useState<File>();
  const [logoUrl, setLogoUrl] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const success = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!logo) return;
    const url = URL.createObjectURL(logo);
    setLogoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [logo]);

  function move(next: number) {
    setError("");
    moved.current = true;
    slide.direction.current = next > step ? 1 : -1;
    setStep(next);
  }
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const [state, formAction, isPending] = useActionState(
    submitBusinessRegistration,
    initialRegistrationState,
  );
  const [categorySlug, setCategorySlug] = useState("");

  useEffect(() => {
    if (state.ok) success.current?.focus();
  }, [state]);

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    const form = event.currentTarget;
    // Keep earlier fields mounted for the final upload, but only validate the visible step.
    const invalid = form.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      "fieldset:not([hidden]) :invalid",
    );
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    const data = new FormData(form);
    if (step === 0) {
      const description = form.querySelector<HTMLTextAreaElement>("#description");
      if (description && !description.value.trim()) {
        setError(uk ? "Додайте опис бізнесу." : "Please add a business description.");
        description.focus();
        return;
      }
      const validation = validateRequiredBusinessKeywords(String(data.get("keywords") ?? ""));
      if (!validation.ok) {
        setError(uk ? "Додайте від 3 до 10 різних ключових слів або фраз. Максимальна довжина кожної фрази — 40 символів." : validation.message);
        form.querySelector<HTMLInputElement>("#keywords")?.focus();
        return;
      }
      move(1);
    } else if (step === 1) {
      if (logo && !fileInput.current?.accept.split(",").includes(logo.type)) {
        setError(labels.logoHint);
        fileInput.current?.focus();
        return;
      }
      const values: Record<string, string> = {};
      data.forEach((value, key) => {
        if (typeof value === "string") values[key] = value.trim();
      });
      setPreview(values);
      move(2);
    } else {
      startTransition(() => formAction(data));
    }
  }

  if (state.ok) {
    return (
      <div className="rounded-[1.75rem] bg-[#f1ebf6] p-6 text-[#211529] dark:bg-[#33243f] dark:text-white sm:p-9">
        <CheckCircle2 className="size-10" />
        <h2 ref={success} tabIndex={-1} className="mt-5 text-3xl font-extrabold tracking-tight outline-none">{labels.success}</h2>
        <p className="mt-3">{uk ? "Стежте за статусом заявки в кабінеті." : "Track the review in your business dashboard."}</p>
        <Button asChild variant="brand" className="mt-6"><Link href="/dashboard?view=business">{uk ? "Мої бізнеси" : "My businesses"}<ArrowRight /></Link></Button>
      </div>
    );
  }

  return (
    <form method="post" noValidate onSubmit={advance} onChange={() => { if (error) setError(""); }} className="grid min-w-0 gap-5 rounded-[1.7rem] border border-foreground/10 bg-card p-4 shadow-sm sm:p-8 [&_input:not([type=checkbox])]:min-w-0 [&_input:not([type=checkbox])]:rounded-xl [&_select]:min-w-0 [&_select]:rounded-xl [&_textarea]:rounded-xl">
      <ol className="grid grid-cols-3 gap-1.5 sm:gap-3">
        {steps.map((name, index) => (
          <li key={name} className="min-w-0">
            <button type="button" aria-current={index === step ? "step" : undefined} disabled={index >= step || isPending} onClick={() => move(index)}
              className="flex h-full w-full flex-col items-start gap-2 rounded-xl bg-muted p-2 text-left text-xs font-bold enabled:hover:bg-muted/70 aria-[current=step]:bg-[#211529] aria-[current=step]:text-white sm:flex-row sm:items-center sm:p-3 sm:text-base">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#ffd54d] text-xs text-[#211529]">{index < step ? <Check className="size-4" /> : index + 1}</span>
              {name}
            </button>
          </li>
        ))}
      </ol>
      <h2 ref={heading} tabIndex={-1} className="scroll-mt-32 text-2xl font-extrabold leading-tight tracking-[-0.035em] outline-none sm:text-3xl">
        {step === 0 ? (uk ? "Розкажіть про бізнес" : "Tell us about your business")
          : step === 1 ? (uk ? "Як з вами зв’язатися?" : "How can people reach you?")
          : (uk ? "Перевірте профіль" : "Review your profile")}
      </h2>
      <fieldset ref={step === 0 ? (node) => { slide.element.current = node; } : null} hidden={step !== 0} disabled={isPending} className="min-w-0">
        <div className="grid min-w-0 gap-5">
          <div className="grid gap-2">
            <FieldLabel htmlFor="businessName" badge={labels.required}>
              {labels.businessName}
            </FieldLabel>
            <Input id="businessName" name="businessName" pattern=".*\S.*" autoComplete="organization" required />
          </div>

          <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
            <div className="grid min-w-0 gap-2">
              <FieldLabel htmlFor="categorySlug" badge={labels.required}>
                {labels.category}
              </FieldLabel>
              <select
                id="categorySlug"
                name="categorySlug"
                value={categorySlug}
                onChange={(event) => setCategorySlug(event.target.value)}
                required
                className="h-11 rounded-xl border border-input bg-background/85 px-3 text-sm shadow-sm outline-none transition focus:border-primary/45 focus:ring-2 focus:ring-ring/25"
              >
                <option value="" disabled>{uk ? "Оберіть категорію" : "Choose a category"}</option>
                {categories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name}
                  </option>
                ))}
                <option value="other">{labels.otherCategory}</option>
              </select>
              {categorySlug === "other" ? (
                <p className="rounded-md border border-hover-blue-border bg-hover-blue/35 px-3 py-2 text-xs font-semibold leading-5 text-hover-blue-foreground">
                  {labels.otherCategoryNote}
                </p>
              ) : null}
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="city" badge={labels.required}>
                {labels.city}
              </FieldLabel>
              <input
                id="city"
                name="city"
                pattern=".*\S.*"
                required
                list="registration-cities"
                className="h-11 rounded-xl border border-input bg-background/85 px-3 text-sm shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-primary/45 focus:ring-2 focus:ring-ring/25"
              />
              <datalist id="registration-cities">
                {cities.map((city) => (
                  <option key={city.slug} value={city.name} />
                ))}
              </datalist>
            </div>
          </div>

          <label className="flex items-start gap-3 cursor-pointer rounded-2xl bg-[#f1ebf6] p-4 dark:bg-[#33243f]">
            <input
              name="servesAllCanada"
              type="checkbox"
              className="mt-1 h-4 w-4 rounded border-input accent-primary"
            />
            <span>
              <span className="block text-sm font-bold">
                {labels.servesAllCanada}
              </span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                {labels.servesAllCanadaHint}
              </span>
            </span>
          </label>

          <div className="grid min-w-0 gap-2">
            <FieldLabel htmlFor="description" badge={labels.required}>
              {labels.description}
            </FieldLabel>
            <Textarea id="description" name="description" required rows={4} />
          </div>
          <div className="grid min-w-0 gap-2">
            <FieldLabel htmlFor="keywords" badge={labels.required}>
              {labels.keywords}
            </FieldLabel>
            <BusinessKeywordInput
              locale={locale}
              addLabel={labels.keywordsAdd}
              helper={labels.keywordsHelper}
              id="keywords"
              name="keywords"
              placeholder={labels.keywordsHint}
            />
        </div>
      </div>

      </fieldset>
      <fieldset ref={step === 1 ? (node) => { slide.element.current = node; } : null} hidden={step !== 1} disabled={isPending} className="min-w-0">
        <p className="mb-5 text-sm leading-6 text-muted-foreground">{uk ? "Усі поля на цьому кроці необов’язкові. Контакти побачать користувачі, які увійшли в Kolo." : "All fields here are optional. Signed-in Kolo users can see the contacts you provide."}</p>
        <div className="grid min-w-0 gap-5">
          <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <FieldLabel htmlFor="address" badge={labels.optional}>
                {labels.address}
              </FieldLabel>
              <Input id="address" name="address" />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="phone" badge={labels.optional}>
                {labels.phone}
              </FieldLabel>
              <Input id="phone" name="phone" type="tel" autoComplete="tel" />
            </div>
          </div>
          <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <FieldLabel htmlFor="website" badge={labels.optional}>
                {labels.website}
              </FieldLabel>
              <Input id="website" name="website" type="url" autoComplete="url" placeholder="https://example.ca" />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="instagram" badge={labels.optional}>
                {labels.instagram}
              </FieldLabel>
              <Input id="instagram" name="instagram" />
            </div>
          </div>
          <div className="grid min-w-0 gap-2">
            <FieldLabel htmlFor="logoFile" badge={labels.optional}>
              {labels.logoFile}
            </FieldLabel>
            <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-dashed border-foreground/25 p-3">
              <label htmlFor="logoFile" className="relative flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl focus-within:ring-2 focus-within:ring-ring">
                {logo && logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={labels.logoFile} className="size-16 shrink-0 rounded-xl bg-white object-contain" />
                ) : <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted"><ImagePlus /></span>}
                <span className="min-w-0 text-sm font-bold [overflow-wrap:anywhere]">
                  {logo ? logo.name : uk ? "Вибрати логотип" : "Choose a logo"}
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">{labels.logoHint}</span>
                </span>
                <input
                  ref={fileInput}
                  className="sr-only"
                  id="logoFile"
                  name="logoFile"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    setLogo(file);
                    setError("");
                    setLogoUrl("");
                  }}
                />
              </label>
              {logo ? <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label={uk ? "Видалити логотип" : "Remove logo"} onClick={() => {
                if (fileInput.current) fileInput.current.value = "";
                setLogo(undefined);
                setLogoUrl("");
              }}><X /></Button> : null}
            </div>
          </div>
        </div>
      </fieldset>
      {step === 2 ? (
        <div ref={(node) => { slide.element.current = node; }} className="grid min-w-0 gap-5 [overflow-wrap:anywhere]">
          <div className="rounded-[1.5rem] bg-[#f1ebf6] p-5 text-[#211529] dark:bg-[#33243f] dark:text-white">
            <div className="flex items-center gap-3">
              {logo && logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt={labels.logoFile} className="size-16 shrink-0 rounded-2xl bg-white object-contain" />
              ) : <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#ffd54d] text-xl font-black text-[#211529]">{preview.businessName.slice(0, 2).toUpperCase()}</span>}
              <div className="min-w-0 font-bold">{categories.find((item) => item.slug === categorySlug)?.name ?? labels.otherCategory}
                <p className="mt-1 flex items-center gap-1 text-sm font-medium"><MapPin className="size-4 shrink-0" />{preview.city}</p>
              </div>
            </div>
            <h3 className="mt-4 text-3xl font-extrabold tracking-tight">{preview.businessName}</h3>
            {preview.servesAllCanada ? <p className="mt-2 text-sm font-bold">{labels.servesAllCanada}</p> : null}
            <p className="mt-4 whitespace-pre-line leading-7">{preview.description}</p>
            <div className="mt-4 flex flex-wrap gap-2">{parseBusinessKeywords(preview.keywords).map((keyword) => <span key={keyword} className="max-w-full rounded-full bg-card px-3 py-1.5 text-sm font-semibold text-foreground">{keyword}</span>)}</div>
          </div>
          <dl className="grid gap-3 text-sm empty:hidden">
            {(["address", "phone", "website", "instagram"] as const).map((field) => preview[field] ? (
              <div key={field} className="flex min-w-0 flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">{labels[field]}</dt><dd className="font-bold">{preview[field]}</dd>
              </div>
            ) : null)}
          </dl>
          <p className="text-sm leading-6 text-muted-foreground">{uk ? "Команда Kolo перевірить профіль перед публікацією. Статус заявки буде у вашому кабінеті." : "Kolo reviews the profile before publishing it. You can track its status in your dashboard."}</p>
        </div>
      ) : null}
      {error || (step === 2 && state.message) ? <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm font-bold text-destructive">{error || state.message}</p> : null}
      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        {step > 0 ? (
          <Button type="button" variant="ghost" className="rounded-full" disabled={isPending} onClick={() => move(step - 1)}><ArrowLeft />{uk ? "Назад" : "Back"}</Button>
        ) : null}
        <Button key={step} type="submit" variant="brand" className="ml-auto min-h-12 w-full max-w-full whitespace-normal px-5 sm:w-auto" disabled={isPending}>
          {step < 2 ? <>{step === 0 ? (uk ? "Далі" : "Continue") : (uk ? "Переглянути профіль" : "Preview profile")}<ArrowRight /></> : <><Send />{isPending ? labels.pending : labels.submit}</>}
        </Button>
      </div>
    </form>
  );
}

function FieldLabel({
  htmlFor,
  badge,
  children,
}: {
  htmlFor: string;
  badge: string;
  children: ReactNode;
}) {
  return (
    <Label htmlFor={htmlFor} className="flex items-center justify-between gap-3">
      <span>{children}</span>
      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
        {badge}
      </span>
    </Label>
  );
}
