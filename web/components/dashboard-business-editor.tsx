"use client";

import Link from "next/link";
import { type ReactNode, useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  DollarSign,
  Edit3,
  ExternalLink,
  Globe,
  Instagram,
  LinkIcon,
  MapPin,
  MousePointerClick,
  Phone,
  Plus,
  Save,
  SearchCheck,
  Trash2,
  UsersRound,
} from "lucide-react";

import {
  createBusinessContentItem,
  deleteBusinessContentItem,
  updateBusinessContentItem,
  updateBusinessRegistration,
  type DashboardActionState,
} from "@/app/dashboard/actions";
import { BusinessKeywordInput } from "@/components/business-keyword-input";
import { BusinessLogo } from "@/components/business-logo";
import { BusinessReferralKit } from "@/components/business-referral-kit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Locale } from "@/lib/i18n";
import { parseBusinessKeywords } from "@/lib/business-keywords";
import { formatOwnerSummaryMonth, getOwnerPerformanceSuggestion, type OwnerMonthlySummary } from "../../shared/retention";
import type {
  BusinessContentType,
  BusinessRegistrationStatus,
  Database,
} from "@/lib/supabase/database.types";
import type { Category, City } from "@/lib/types";
import {
  formatExternalUrl,
  formatInstagramHandle,
  formatPriceWithCurrency,
  getOptimizedImageUrl,
  imageOptimizationPresets,
} from "@/lib/utils";

type Registration =
  Database["public"]["Tables"]["business_registrations"]["Row"];
type PublishedBusiness = Database["public"]["Tables"]["businesses"]["Row"];
type BusinessContentRow =
  Database["public"]["Tables"]["business_content_items"]["Row"];
type BusinessPerformance =
  Database["public"]["Functions"]["get_owner_business_performance"]["Returns"][number];

type DashboardBusinessEditorProps = {
  categories: Category[];
  cities: City[];
  contentItems: BusinessContentRow[];
  locale: Locale;
  performance?: BusinessPerformance;
  monthlySummary?: OwnerMonthlySummary;
  publishedBusiness?: PublishedBusiness;
  verifiedBusiness?: PublishedBusiness;
  registration: Registration;
};

const text = {
  uk: {
    businessName: "Назва бізнесу",
    category: "Категорія",
    otherCategory: "Інше",
    otherCategoryNote:
      "Опишіть вашу категорію в описі бізнесу, і вона буде додана після перевірки.",
    city: "Місто або локація",
    address: "Адреса",
    description: "Опис бізнесу",
    keywords: "Ключові слова для пошуку",
    keywordsAdd: "Додати слово",
    keywordsHelper:
      "Додайте 3-10 слів або фраз, за якими клієнти можуть знайти ваш бізнес.",
    keywordsHint:
      "нігті, манікюр, ремонт iPhone",
    edit: "Редагувати",
    editTitle: "Редагувати профіль бізнесу",
    logoFile: "Логотип",
    logoHint: "Завантажте новий файл, щоб замінити поточний логотип. PNG, JPG, WebP, GIF або SVG до 2 MB.",
    servesAllCanada: "Онлайн · по всій Канаді",
    servesAllCanadaHint:
      "Показувати цей бізнес у пошуку для будь-якого міста або локації в Канаді.",
    viewProfile: "Переглянути профіль",
    phone: "Телефон",
    website: "Сайт",
    instagram: "Instagram",
    required: "Обов'язково",
    optional: "Необов'язково",
    save: "Зберегти зміни",
    saving: "Зберігаємо...",
    saved: "Зміни збережено і надіслано на перевірку.",
    pending: "На перевірці",
    approved: "Опубліковано",
    rejected: "Відхилено",
    reviewed: "Коментар адміністратора",
    contacts: "Контакти",
    noContact: "Контакти ще не додані",
    services: "Послуги",
    events: "Події",
    products: "Продукти",
    addService: "Додати послугу",
    addEvent: "Додати подію",
    addProduct: "Додати продукт",
    editService: "Редагувати послугу",
    editEvent: "Редагувати подію",
    editProduct: "Редагувати продукт",
    noServices: "Додайте послуги, щоб люди швидше зрозуміли, що ви пропонуєте.",
    noEvents: "Додайте події, зустрічі або спеціальні пропозиції.",
    noProducts: "Додайте продукти, щоб люди бачили, що можна купити або замовити.",
    title: "Назва",
    productTitle: "Назва продукту",
    contentDescription: "Опис",
    image: "Фото",
    imageHint: "PNG, JPG, WebP або GIF до 5 MB.",
    price: "Ціна",
    free: "Безкоштовно",
    dateTime: "Дата і час",
    location: "Місце",
    online: "Онлайн",
    available: "В наявності",
    outOfStock: "Немає в наявності",
    link: "Посилання",
    rankingTitle: "Як формується позиція у пошуку",
    rankingIntro:
      "Профілі з повнішою та свіжішою інформацією легше показати вище у релевантних результатах.",
    rankingProfile:
      "Додайте логотип, опис, адресу або онлайн-позначку та актуальні контакти.",
    rankingContent:
      "Додавайте послуги, продукти й події. Нові або оновлені записи допомагають профілю виглядати активним.",
    rankingEvents:
      "Майбутні події отримують додатковий пріоритет, коли вони релевантні пошуку.",
    performanceTitle: "Результати за 30 днів",
    performanceDescription:
      "Показуємо підсумки дій із профілем без даних про відвідувачів.",
    profileViews: "Перегляди профілю",
    uniqueViewers: "Люди, які переглянули",
    contactActions: "Дії з контактами",
    referralVisits: "Переходи за вашим посиланням",
    add: "Додати",
    update: "Оновити",
    delete: "Видалити",
    deleting: "Видаляємо...",
    emptyPrice: "Не вказано",
  },
  en: {
    businessName: "Business name",
    category: "Category",
    otherCategory: "Other",
    otherCategoryNote:
      "Describe your category in the business description, and it will be added after review.",
    city: "City or location",
    address: "Address",
    description: "Business description",
    keywords: "Search keywords",
    keywordsAdd: "Add keyword",
    keywordsHelper:
      "Add 3-10 words or phrases customers can use to find your business.",
    keywordsHint:
      "nails, manicure, iPhone repair",
    edit: "Edit",
    editTitle: "Edit business profile",
    logoFile: "Logo",
    logoHint: "Upload a new file to replace the current logo. PNG, JPG, WebP, GIF, or SVG up to 2 MB.",
    servesAllCanada: "Online · Canada-wide",
    servesAllCanadaHint:
      "Show this business in search for any city or location in Canada.",
    viewProfile: "View profile",
    phone: "Phone",
    website: "Website",
    instagram: "Instagram",
    required: "Required",
    optional: "Optional",
    save: "Save changes",
    saving: "Saving...",
    saved: "Changes saved and sent for review.",
    pending: "Pending review",
    approved: "Published",
    rejected: "Rejected",
    reviewed: "Admin note",
    contacts: "Contact information",
    noContact: "No contact details yet",
    services: "Services",
    events: "Events",
    products: "Products",
    addService: "Add service",
    addEvent: "Add event",
    addProduct: "Add product",
    editService: "Edit service",
    editEvent: "Edit event",
    editProduct: "Edit product",
    noServices: "Add services so people quickly understand what you offer.",
    noEvents: "Add events, meetups, or special offers.",
    noProducts: "Add products so people can see what they can buy or order.",
    title: "Title",
    productTitle: "Product name",
    contentDescription: "Description",
    image: "Photo",
    imageHint: "PNG, JPG, WebP, or GIF up to 5 MB.",
    price: "Price",
    free: "Free",
    dateTime: "Date and time",
    location: "Location",
    online: "Online",
    available: "Available",
    outOfStock: "Out of stock",
    link: "Link",
    rankingTitle: "How search ranking works",
    rankingIntro:
      "Profiles with more complete and fresher information are easier to show higher in relevant results.",
    rankingProfile:
      "Add a logo, description, address or online coverage, and current contact details.",
    rankingContent:
      "Add services, products, and events. New or updated items help your profile look active.",
    rankingEvents:
      "Upcoming events receive extra priority when they are relevant to the search.",
    performanceTitle: "Last 30 days",
    performanceDescription:
      "See profile activity totals without exposing visitor information.",
    profileViews: "Profile views",
    uniqueViewers: "People reached",
    contactActions: "Contact actions",
    referralVisits: "Visits from your link",
    add: "Add",
    update: "Update",
    delete: "Delete",
    deleting: "Deleting...",
    emptyPrice: "Not listed",
  },
} satisfies Record<Locale, Record<string, string>>;

const initialState: DashboardActionState = {
  ok: false,
  message: "",
};

export function DashboardBusinessEditor({
  categories,
  cities,
  contentItems,
  locale,
  performance,
  monthlySummary,
  publishedBusiness,
  verifiedBusiness,
  registration,
}: DashboardBusinessEditorProps) {
  const labels = text[locale];
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    updateBusinessRegistration,
    initialState,
  );
  const initialCategorySlug = categories.some(
    (category) => category.slug === registration.category_slug,
  )
    ? registration.category_slug
    : "other";
  const [categorySlug, setCategorySlug] = useState(initialCategorySlug);
  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);
  const category = categories.find(
    (candidate) => candidate.slug === registration.category_slug,
  );
  const logoUrl = registration.logo_url ?? publishedBusiness?.logo_url ?? "";
  const contacts = [
    { icon: Phone, label: labels.phone, value: registration.phone },
    {
      icon: Globe,
      label: labels.website,
      value: registration.website && formatExternalUrl(registration.website),
    },
    {
      icon: Instagram,
      label: labels.instagram,
      value: registration.instagram && formatInstagramHandle(registration.instagram),
    },
  ].filter(({ value }) => Boolean(value));
  const keywordCount = parseBusinessKeywords(registration.keywords).length;
  const needsKeywordCompletion = keywordCount < 3 || keywordCount > 10;
  const serviceItems = contentItems.filter(
    (item) => item.content_type === "service",
  );
  const eventItems = contentItems.filter(
    (item) => item.content_type === "event",
  );
  const performanceSuggestion = needsKeywordCompletion ? null : getOwnerPerformanceSuggestion(
    eventItems.some((event) => event.status === "published" && Boolean(event.starts_at) &&
      new Date(event.starts_at ?? "").getTime() > Date.now()),
    locale,
  );
  const productItems = contentItems.filter(
    (item) => item.content_type === "product",
  );
  useEffect(() => {
    if (state.ok) {
      router.refresh();
    }
  }, [router, state.ok]);

  return (
    <Card
      id={`business-${registration.id}`}
      className="scroll-mt-24 overflow-hidden border-white/70 bg-card/95 shadow-sm dark:border-white/10"
    >
      <CardContent className="p-0">
        <div className="relative border-b bg-[linear-gradient(135deg,hsl(var(--primary)/0.12),hsl(var(--accent)/0.15)_42%,hsl(var(--background)))] p-5">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0,transparent_31px,hsl(var(--foreground)/0.045)_32px),linear-gradient(0deg,transparent_0,transparent_31px,hsl(var(--foreground)/0.045)_32px)] bg-[size:32px_32px]" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex max-w-full flex-wrap items-center gap-2">
                <Badge variant="accent">
                  {category?.name ?? registration.category_slug}
                </Badge>
                {registration.serves_all_canada ? (
                  <Badge variant="green">{labels.servesAllCanada}</Badge>
                ) : null}
                <StatusBadge status={registration.status} labels={labels} />
              </div>
              <h2 className="mt-4 text-3xl font-black leading-tight tracking-normal">
                {registration.business_name}
              </h2>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                {registration.city}
                {registration.address ? `, ${registration.address}` : ""}
              </p>
            </div>
            <BusinessLogo
              className="h-16 w-16 bg-background/85"
              logoUrl={logoUrl}
              name={registration.business_name}
            />
          </div>
        </div>

        <div className="grid items-start gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
          <div className="grid min-w-0 gap-4">
            <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
              {registration.description}
            </p>

            <section className="rounded-lg border bg-background/70 p-4">
              <h3 className="text-base font-black">{labels.contacts}</h3>
              {contacts.length > 0 ? (
                <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2">
                  {contacts.map(({ icon: Icon, label, value }) => (
                    <div className="min-w-0 rounded-md bg-muted/50 px-3 py-2.5" key={label}>
                      <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Icon aria-hidden="true" className="size-4 shrink-0" />
                        {label}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">{labels.noContact}</p>
              )}
            </section>

            {registration.review_note ? (
              <p className="rounded-lg border bg-muted/70 p-4 text-sm leading-6">
                <span className="font-bold">{labels.reviewed}:</span>{" "}
                {registration.review_note}
              </p>
            ) : null}
            {verifiedBusiness ? (
              <BusinessPerformanceCard
                locale={locale}
                performance={performance}
                monthlySummary={monthlySummary}
                suggestion={performanceSuggestion?.label}
                eventSectionId={performanceSuggestion?.panel === "events" ? `events-${registration.id}` : undefined}
                onEdit={() => setIsProfileEditorOpen(true)}
              />
            ) : null}
          </div>

          <aside className="grid min-w-0 gap-3">
            <Dialog open={isProfileEditorOpen} onOpenChange={setIsProfileEditorOpen}>
              <DialogTrigger asChild>
                <Button className="w-full justify-center" type="button">
                  <Edit3 className="h-4 w-4" />
                  {labels.edit}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                  <DialogTitle>{labels.editTitle}</DialogTitle>
                </DialogHeader>
                <form action={formAction} className="grid gap-5">
                  <input type="hidden" name="id" value={registration.id} />

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`businessName-${registration.id}`}
                        badge={labels.required}
                      >
                        {labels.businessName}
                      </FieldLabel>
                      <Input
                        id={`businessName-${registration.id}`}
                        name="businessName"
                        defaultValue={registration.business_name}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`categorySlug-${registration.id}`}
                        badge={labels.required}
                      >
                        {labels.category}
                      </FieldLabel>
                      <select
                        id={`categorySlug-${registration.id}`}
                        name="categorySlug"
                        value={categorySlug}
                        onChange={(event) => setCategorySlug(event.target.value)}
                        required
                        className="h-11 rounded-md border border-input bg-background/85 px-3 text-sm shadow-sm outline-none transition focus:border-primary/45 focus:ring-2 focus:ring-ring/25"
                      >
                        {categories.map((item) => (
                          <option key={item.slug} value={item.slug}>
                            {item.name}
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
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`city-${registration.id}`}
                        badge={labels.required}
                      >
                        {labels.city}
                      </FieldLabel>
                      <input
                        id={`city-${registration.id}`}
                        name="city"
                        defaultValue={registration.city}
                        required
                        list={`dashboard-cities-${registration.id}`}
                        className="h-11 rounded-md border border-input bg-background/85 px-3 text-sm shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-primary/45 focus:ring-2 focus:ring-ring/25"
                      />
                      <datalist id={`dashboard-cities-${registration.id}`}>
                        {cities.map((city) => (
                          <option key={city.slug} value={city.name} />
                        ))}
                      </datalist>
                    </div>
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`logoFile-${registration.id}`}
                        badge={labels.optional}
                      >
                        {labels.logoFile}
                      </FieldLabel>
                      <Input
                        id={`logoFile-${registration.id}`}
                        name="logoFile"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                      />
                      <p className="text-xs text-muted-foreground">
                        {labels.logoHint}
                      </p>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 rounded-lg border bg-muted/40 p-4">
                    <input
                      name="servesAllCanada"
                      type="checkbox"
                      defaultChecked={registration.serves_all_canada}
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

                  <div className="grid gap-2">
                    <FieldLabel
                      htmlFor={`description-${registration.id}`}
                      badge={labels.required}
                    >
                      {labels.description}
                    </FieldLabel>
                    <Textarea
                      id={`description-${registration.id}`}
                      name="description"
                      defaultValue={registration.description}
                      required
                      rows={4}
                    />
                  </div>

                  <div className="grid gap-2">
                    <FieldLabel
                      htmlFor={`keywords-${registration.id}`}
                      badge={labels.required}
                    >
                      {labels.keywords}
                    </FieldLabel>
                    <BusinessKeywordInput
                      addLabel={labels.keywordsAdd}
                      defaultValue={registration.keywords}
                      helper={labels.keywordsHelper}
                      id={`keywords-${registration.id}`}
                      name="keywords"
                      placeholder={labels.keywordsHint}
                    />
                  </div>

                  <div className="grid gap-4 border-t pt-5 md:grid-cols-2">
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`address-${registration.id}`}
                        badge={labels.optional}
                      >
                        {labels.address}
                      </FieldLabel>
                      <Input
                        id={`address-${registration.id}`}
                        name="address"
                        defaultValue={registration.address ?? ""}
                      />
                    </div>
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`phone-${registration.id}`}
                        badge={labels.optional}
                      >
                        {labels.phone}
                      </FieldLabel>
                      <Input
                        id={`phone-${registration.id}`}
                        name="phone"
                        type="tel"
                        defaultValue={registration.phone ?? ""}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`website-${registration.id}`}
                        badge={labels.optional}
                      >
                        {labels.website}
                      </FieldLabel>
                      <Input
                        id={`website-${registration.id}`}
                        name="website"
                        type="url"
                        defaultValue={registration.website ?? ""}
                      />
                    </div>
                    <div className="grid gap-2">
                      <FieldLabel
                        htmlFor={`instagram-${registration.id}`}
                        badge={labels.optional}
                      >
                        {labels.instagram}
                      </FieldLabel>
                      <Input
                        id={`instagram-${registration.id}`}
                        name="instagram"
                        defaultValue={registration.instagram ?? ""}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
                    <Button
                      type="submit"
                      disabled={isPending}
                      className="justify-center"
                    >
                      <Save className="h-4 w-4" />
                      {isPending ? labels.saving : labels.save}
                    </Button>
                    <ActionMessage labels={labels} state={state} />
                  </div>
                </form>
              </DialogContent>
            </Dialog>
            {publishedBusiness ? (
              <Button asChild variant="outline" className="w-full justify-center">
                <Link href={`/business/${publishedBusiness.slug}`}>
                  <ExternalLink className="h-4 w-4" />
                  {labels.viewProfile}
                </Link>
              </Button>
            ) : null}
            {needsKeywordCompletion ? (
              <button
                type="button"
                onClick={() => setIsProfileEditorOpen(true)}
                className="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-foreground">
                  <SearchCheck className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-black">{labels.keywords}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                    {locale === "uk" ? "3–10 слів або фраз, за якими вас знайдуть." : "3–10 words or phrases customers can search for."}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            ) : null}
            {verifiedBusiness ? (
              <BusinessReferralKit
                business={{
                  city: verifiedBusiness.city,
                  id: verifiedBusiness.id,
                  name: verifiedBusiness.name,
                  slug: verifiedBusiness.slug,
                }}
                locale={locale}
              />
            ) : null}
          </aside>
        </div>
        <div className="border-t bg-background/55 p-5">
          <RankingExplanation labels={labels} />
          <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <ContentColumn
              items={serviceItems}
              labels={labels}
              registrationId={registration.id}
              title={labels.services}
              type="service"
            />
            <ContentColumn
              items={eventItems}
              labels={labels}
              registrationId={registration.id}
              title={labels.events}
              type="event"
            />
            <ContentColumn
              items={productItems}
              labels={labels}
              registrationId={registration.id}
              title={labels.products}
              type="product"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function BusinessPerformanceCard({
  locale,
  performance,
  monthlySummary,
  suggestion,
  eventSectionId,
  onEdit,
}: {
  locale: Locale;
  performance?: BusinessPerformance;
  monthlySummary?: OwnerMonthlySummary;
  suggestion?: string;
  eventSectionId?: string;
  onEdit: () => void;
}) {
  const labels = text[locale];
  const formatter = new Intl.NumberFormat(locale === "uk" ? "uk-UA" : "en-CA");
  const metrics = [
    {
      icon: BarChart3,
      label: labels.profileViews,
      value: performance?.profile_views ?? 0,
    },
    {
      icon: UsersRound,
      label: labels.uniqueViewers,
      value: performance?.unique_profile_viewers ?? 0,
    },
    {
      icon: MousePointerClick,
      label: labels.contactActions,
      value: performance?.contact_actions ?? 0,
    },
    {
      icon: LinkIcon,
      label: labels.referralVisits,
      value: performance?.referral_visits ?? 0,
    },
  ];

  return (
    <section className="rounded-lg border bg-background/70 p-4">
      <h3 className="text-base font-black">{labels.performanceTitle}</h3>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        {labels.performanceDescription}
      </p>
      <dl className="mt-3 grid gap-2 min-[360px]:grid-cols-2 md:grid-cols-4">
        {metrics.map(({ icon: Icon, label, value }) => (
          <div className="flex min-w-0 flex-col gap-1.5 rounded-md bg-muted/50 p-3" key={label}>
            <dt className="text-xs font-medium leading-4 text-muted-foreground [overflow-wrap:anywhere]">{label}</dt>
            <dd className="order-first flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span className="min-w-0 text-2xl font-black leading-none tabular-nums [overflow-wrap:anywhere]">
                {formatter.format(value)}
              </span>
              <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </dd>
          </div>
        ))}
      </dl>
      {monthlySummary ? (
        <div className="mt-4 grid gap-1.5 border-t pt-3 text-sm">
          <h4 className="font-bold">{formatOwnerSummaryMonth(monthlySummary.month_start, locale)}</h4>
          <dl className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <div className="flex items-baseline gap-2">
              <dt className="text-muted-foreground">{labels.profileViews}</dt>
              <dd className="font-bold tabular-nums">{formatter.format(monthlySummary.profile_views)}</dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-muted-foreground">{labels.contactActions}</dt>
              <dd className="font-bold tabular-nums">{formatter.format(monthlySummary.contact_clicks)}</dd>
            </div>
          </dl>
        </div>
      ) : null}
      {suggestion && eventSectionId ? (
        <Button variant="outline" className="mt-3 h-auto whitespace-normal text-left" asChild>
          <a href={`#${eventSectionId}`}>{suggestion}</a>
        </Button>
      ) : suggestion ? (
        <Button type="button" variant="outline" className="mt-3 h-auto whitespace-normal text-left" onClick={onEdit}>
          {suggestion}
        </Button>
      ) : null}
    </section>
  );
}

function RankingExplanation({ labels }: { labels: Record<string, string> }) {
  return (
    <section className="rounded-lg border bg-card p-4 shadow-sm">
      <h3 className="text-lg font-black">{labels.rankingTitle}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {labels.rankingIntro}
      </p>
      <div className="mt-4 grid gap-2 text-sm leading-6 text-muted-foreground md:grid-cols-3">
        <p className="rounded-md border bg-background/70 p-3">
          {labels.rankingProfile}
        </p>
        <p className="rounded-md border bg-background/70 p-3">
          {labels.rankingContent}
        </p>
        <p className="rounded-md border bg-background/70 p-3">
          {labels.rankingEvents}
        </p>
      </div>
    </section>
  );
}

function getContentTypeLabel(
  type: BusinessContentType,
  labels: Record<string, string>,
) {
  if (type === "event") {
    return labels.events;
  }

  if (type === "product") {
    return labels.products;
  }

  return labels.services;
}

function getContentAddLabel(
  type: BusinessContentType,
  labels: Record<string, string>,
) {
  if (type === "event") {
    return labels.addEvent;
  }

  if (type === "product") {
    return labels.addProduct;
  }

  return labels.addService;
}

function getContentEditLabel(
  type: BusinessContentType,
  labels: Record<string, string>,
) {
  if (type === "event") {
    return labels.editEvent;
  }

  if (type === "product") {
    return labels.editProduct;
  }

  return labels.editService;
}

function getContentEmptyLabel(
  type: BusinessContentType,
  labels: Record<string, string>,
) {
  if (type === "event") {
    return labels.noEvents;
  }

  if (type === "product") {
    return labels.noProducts;
  }

  return labels.noServices;
}

function ContentColumn({
  items,
  labels,
  registrationId,
  title,
  type,
}: {
  items: BusinessContentRow[];
  labels: Record<string, string>;
  registrationId: string;
  title: string;
  type: BusinessContentType;
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    createBusinessContentItem,
    initialState,
  );
  const addLabel = getContentAddLabel(type, labels);

  useEffect(() => {
    if (state.ok) {
      router.refresh();
    }
  }, [router, state.ok]);

  return (
    <section id={type === "event" ? `events-${registrationId}` : undefined} className="scroll-mt-24 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black">{title}</h3>
          <p className="text-xs font-semibold text-muted-foreground">
            {items.length}
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm" type="button" variant="outline">
              <Plus className="h-4 w-4" />
              {addLabel}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{addLabel}</DialogTitle>
            </DialogHeader>
            <form action={formAction} className="grid gap-5">
              <ContentFormFields
                labels={labels}
                registrationId={registrationId}
                type={type}
              />
              <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
                <Button disabled={isPending} type="submit">
                  <Save className="h-4 w-4" />
                  {isPending ? labels.saving : labels.add}
                </Button>
                <ActionMessage labels={labels} state={state} />
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-4 grid gap-3">
        {items.length > 0 ? (
          items.map((item) => (
            <ContentItemCard item={item} key={item.id} labels={labels} />
          ))
        ) : (
          <p className="rounded-lg border border-dashed bg-background/70 p-4 text-sm leading-6 text-muted-foreground">
            {getContentEmptyLabel(type, labels)}
          </p>
        )}
      </div>
    </section>
  );
}

function ContentItemCard({
  item,
  labels,
}: {
  item: BusinessContentRow;
  labels: Record<string, string>;
}) {
  const router = useRouter();
  const [updateState, updateAction, isUpdating] = useActionState(
    updateBusinessContentItem,
    initialState,
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteBusinessContentItem,
    initialState,
  );
  const isEvent = item.content_type === "event";
  const isProduct = item.content_type === "product";
  const imageUrls = getContentImageUrls(item);
  const coverImageUrl = imageUrls[0];

  useEffect(() => {
    if (updateState.ok || deleteState.ok) {
      router.refresh();
    }
  }, [deleteState.ok, router, updateState.ok]);

  return (
    <article className="overflow-hidden rounded-lg border bg-background">
      {coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt=""
          className="h-40 w-full object-cover"
          src={coverImageUrl}
        />
      ) : null}
      <div className="grid gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="bg-card">
            {getContentTypeLabel(item.content_type, labels)}
          </Badge>
          {isProduct ? (
            <Badge variant={item.is_available ? "green" : "outline"}>
              {item.is_available ? labels.available : labels.outOfStock}
            </Badge>
          ) : null}
          {item.is_free ? (
            <Badge variant="green">{labels.free}</Badge>
          ) : item.price ? (
            <Badge variant="outline" className="bg-card">
              {formatPriceWithCurrency(item.price)}
            </Badge>
          ) : null}
          {isEvent && item.is_online ? (
            <Badge variant="secondary">
              <Globe className="mr-1.5 h-3.5 w-3.5" />
              {labels.online}
            </Badge>
          ) : null}
        </div>
        <div>
          <h4 className="text-base font-black">{item.title}</h4>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
            {item.description}
          </p>
        </div>
        {isEvent || isProduct ? (
          <div className="grid gap-2 text-xs font-semibold text-muted-foreground">
            {isEvent && item.starts_at ? (
              <span className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                {formatContentDate(item.starts_at)}
              </span>
            ) : null}
            {isEvent && item.location ? (
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                {item.location}
              </span>
            ) : null}
            {item.link_url ? (
              <a
                className="flex items-center gap-2 text-foreground hover:underline"
                href={formatContentLink(item.link_url)}
                rel="noreferrer"
                target="_blank"
              >
                <LinkIcon className="h-4 w-4 text-primary" />
                {formatExternalUrl(item.link_url)}
              </a>
            ) : null}
          </div>
        ) : null}
        <div className="grid gap-2 sm:grid-cols-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button className="justify-center" type="button" variant="outline">
                <Edit3 className="h-4 w-4" />
                {labels.edit}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {getContentEditLabel(item.content_type, labels)}
                </DialogTitle>
              </DialogHeader>
              <form action={updateAction} className="grid gap-5">
                <ContentFormFields
                  item={item}
                  labels={labels}
                  registrationId={item.registration_id}
                  type={item.content_type}
                />
                <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
                  <Button disabled={isUpdating} type="submit">
                    <Save className="h-4 w-4" />
                    {isUpdating ? labels.saving : labels.update}
                  </Button>
                  <ActionMessage labels={labels} state={updateState} />
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <form action={deleteAction}>
            <input name="contentId" type="hidden" value={item.id} />
            <input
              name="registrationId"
              type="hidden"
              value={item.registration_id}
            />
            <Button
              className="w-full justify-center"
              disabled={isDeleting}
              type="submit"
              variant="outline"
            >
              <Trash2 className="h-4 w-4" />
              {isDeleting ? labels.deleting : labels.delete}
            </Button>
          </form>
        </div>
        <ActionMessage labels={labels} state={deleteState} />
      </div>
    </article>
  );
}

function ContentFormFields({
  item,
  labels,
  registrationId,
  type,
}: {
  item?: BusinessContentRow;
  labels: Record<string, string>;
  registrationId: string;
  type: BusinessContentType;
}) {
  const idPrefix = `${type}-${item?.id ?? registrationId}`;
  const isEvent = type === "event";
  const isProduct = type === "product";
  const hasLink = isEvent || isProduct;

  return (
    <>
      <input name="registrationId" type="hidden" value={registrationId} />
      <input name="contentType" type="hidden" value={type} />
      {item ? <input name="contentId" type="hidden" value={item.id} /> : null}

      <div className="grid gap-2">
        <FieldLabel htmlFor={`${idPrefix}-title`} badge={labels.required}>
          {isProduct ? labels.productTitle : labels.title}
        </FieldLabel>
        <Input
          defaultValue={item?.title ?? ""}
          id={`${idPrefix}-title`}
          name="title"
          required
        />
      </div>

      <div className="grid gap-2">
        <FieldLabel
          htmlFor={`${idPrefix}-description`}
          badge={labels.required}
        >
          {labels.contentDescription}
        </FieldLabel>
        <Textarea
          defaultValue={item?.description ?? ""}
          id={`${idPrefix}-description`}
          name="description"
          required
          rows={4}
        />
      </div>

      <div className="grid gap-2">
        <FieldLabel htmlFor={`${idPrefix}-image`} badge={labels.optional}>
          {labels.image}
        </FieldLabel>
        <Input
          accept="image/png,image/jpeg,image/webp,image/gif"
          id={`${idPrefix}-image`}
          multiple
          name="imageFile"
          type="file"
        />
        <p className="text-xs text-muted-foreground">{labels.imageHint}</p>
      </div>

      {isEvent ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel htmlFor={`${idPrefix}-startsAt`} badge={labels.required}>
              {labels.dateTime}
            </FieldLabel>
            <Input
              defaultValue={toDateTimeLocal(item?.starts_at)}
              id={`${idPrefix}-startsAt`}
              name="startsAt"
              required
              type="datetime-local"
            />
          </div>
          <label className="flex items-center justify-between gap-3 rounded-lg border bg-muted/35 px-4 py-3">
            <span className="text-sm font-bold">{labels.online}</span>
            <input
              className="h-4 w-4 rounded border-input accent-primary"
              defaultChecked={item?.is_online ?? false}
              name="isOnline"
              type="checkbox"
            />
          </label>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <FieldLabel htmlFor={`${idPrefix}-price`} badge={labels.optional}>
            {labels.price}
          </FieldLabel>
          <div className="relative">
            <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              defaultValue={item?.price ?? ""}
              id={`${idPrefix}-price`}
              name="price"
            />
          </div>
        </div>
        {isProduct ? (
          <label className="flex items-center justify-between gap-3 rounded-lg border bg-muted/35 px-4 py-3">
            <span className="text-sm font-bold">{labels.available}</span>
            <input
              className="h-4 w-4 rounded border-input accent-primary"
              defaultChecked={item?.is_available ?? true}
              name="isAvailable"
              type="checkbox"
              value="on"
            />
          </label>
        ) : (
          <label className="flex items-center justify-between gap-3 rounded-lg border bg-muted/35 px-4 py-3">
            <span className="text-sm font-bold">{labels.free}</span>
            <input
              className="h-4 w-4 rounded border-input accent-primary"
              defaultChecked={item?.is_free ?? false}
              name="isFree"
              type="checkbox"
            />
          </label>
        )}
      </div>

      {hasLink ? (
        <div className="grid gap-4 md:grid-cols-2">
          {isEvent ? (
            <div className="grid gap-2">
              <FieldLabel htmlFor={`${idPrefix}-location`} badge={labels.optional}>
                {labels.location}
              </FieldLabel>
              <Input
                defaultValue={item?.location ?? ""}
                id={`${idPrefix}-location`}
                name="location"
              />
            </div>
          ) : null}
          <div className="grid gap-2">
            <FieldLabel htmlFor={`${idPrefix}-linkUrl`} badge={labels.optional}>
              {labels.link}
            </FieldLabel>
            <Input
              defaultValue={item?.link_url ?? ""}
              id={`${idPrefix}-linkUrl`}
              name="linkUrl"
              type="url"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

function ActionMessage({
  labels,
  state,
}: {
  labels: Record<string, string>;
  state: DashboardActionState;
}) {
  if (!state.message) {
    return null;
  }

  return (
    <p
      className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
        state.ok
          ? "border-primary/25 bg-primary/10 text-primary"
          : "border-destructive/25 bg-destructive/10 text-destructive"
      }`}
    >
      {state.ok ? state.message || labels.saved : state.message}
    </p>
  );
}

function formatContentDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatContentLink(value: string) {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function toDateTimeLocal(value?: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 16);
}

function getContentImageUrls(item: BusinessContentRow) {
  const imageUrls = Array.isArray(item.image_urls)
    ? item.image_urls
        .map((url) => getOptimizedImageUrl(url, imageOptimizationPresets.thumbnail))
        .filter((url): url is string => Boolean(url))
    : [];
  const coverImageUrl = getOptimizedImageUrl(
    item.image_url,
    imageOptimizationPresets.thumbnail,
  );

  if (coverImageUrl && !imageUrls.includes(coverImageUrl)) {
    return [coverImageUrl, ...imageUrls];
  }

  return imageUrls;
}

function StatusBadge({
  status,
  labels,
}: {
  status: BusinessRegistrationStatus;
  labels: Record<string, string>;
}) {
  const className =
    status === "approved"
      ? "border-primary/20 bg-primary/10 text-primary"
      : status === "rejected"
        ? "border-destructive/20 bg-destructive/10 text-destructive"
        : "border-hover-blue-border bg-hover-blue text-hover-blue-foreground";

  return (
    <Badge variant="outline" className={`${className} max-w-full text-[11px]`}>
      {labels[status]}
    </Badge>
  );
}

function FieldLabel({
  badge,
  children,
  htmlFor,
}: {
  badge: string;
  children: ReactNode;
  htmlFor: string;
}) {
  return (
    <Label htmlFor={htmlFor} className="flex items-center justify-between gap-3">
      <span>{children}</span>
      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
        {badge}
      </span>
    </Label>
  );
}
