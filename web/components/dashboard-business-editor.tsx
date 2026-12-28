"use client";

import { NavigationLink as Link } from "@/components/navigation-feedback";
import { type FormEvent, type ReactNode, useId, useState, useTransition } from "react";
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
import { ListingMediaField, prepareListingPhotos } from "@/components/listing-media-field";
import { DashboardDialog } from "@/components/dashboard-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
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
  cn,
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
    cancel: "Скасувати",
    removeTitle: "Видалити запис?",
    removeNote: "Запис зникне з профілю бізнесу. Відновити його буде неможливо.",
    gallery: "Фото",
    eventSection: "Коли й де",
    pricingSection: "Ціна та умови",
    retry: "Не вдалося зберегти зміни. Спробуйте ще раз.",
    removeError: "Не вдалося видалити запис. Спробуйте ще раз.",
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
    keywordsHelper: "Вводьте слова чи фрази через кому або натискайте Enter.",
    keywordsHint:
      "нігті, манікюр, ремонт iPhone",
    edit: "Редагувати",
    editTitle: "Редагувати профіль бізнесу",
    logoFile: "Логотип",
    logoHint: "PNG, JPG, WebP, GIF або SVG до 2 МБ.",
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
    imageHint: "PNG, JPG, WebP або GIF. До 5 МБ кожне, разом менше ніж 6 МБ.",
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
    uniqueViewers: "Унікальні відвідувачі",
    contactActions: "Натискання на контакти",
    monthlyClicks: "Натискання на контакти",
    referralVisits: "Переходи за вашим посиланням",
    add: "Додати",
    update: "Оновити",
    delete: "Видалити",
    deleting: "Видаляємо...",
    emptyPrice: "Не вказано",
  },
  en: {
    cancel: "Cancel",
    removeTitle: "Delete this item?",
    removeNote: "This will remove it from the business profile. This action cannot be undone.",
    gallery: "Photos",
    eventSection: "Date and location",
    pricingSection: "Pricing and options",
    retry: "Couldn’t save your changes. Please try again.",
    removeError: "Couldn’t delete this item. Please try again.",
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
    keywordsHelper: "Separate search words or phrases with commas or press Enter.",
    keywordsHint:
      "nails, manicure, iPhone repair",
    edit: "Edit",
    editTitle: "Edit business profile",
    logoFile: "Logo",
    logoHint: "PNG, JPG, WebP, GIF or SVG up to 2 MB.",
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
    imageHint: "PNG, JPG, WebP or GIF. Up to 5 MB each, under 6 MB combined.",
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
    uniqueViewers: "Unique visitors",
    contactActions: "Contact clicks",
    monthlyClicks: "Contact clicks",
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

  const initialCategorySlug = categories.some(
    (category) => category.slug === registration.category_slug,
  )
    ? registration.category_slug
    : "other";
  const [categorySlug, setCategorySlug] = useState(initialCategorySlug);
  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);

  function toggleProfile(open: boolean) {
    if (open) setCategorySlug(initialCategorySlug);
    setIsProfileEditorOpen(open);
  }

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

  return (
    <Card
      id={`business-${registration.id}`}
      className="min-w-0 scroll-mt-24 overflow-hidden rounded-[1.75rem] border-foreground/10 bg-card shadow-sm"
    >
      <CardContent className="p-0">
        <div className="border-b border-foreground/5 bg-[#f1ebf6] p-5 dark:bg-[#33243f] sm:p-7">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex max-w-full flex-wrap items-center gap-2 [&>div]:rounded-full">
                <Badge variant="accent">
                  {category?.name ?? registration.category_slug}
                </Badge>
                {registration.serves_all_canada ? (
                  <Badge variant="green">{labels.servesAllCanada}</Badge>
                ) : null}
                <StatusBadge status={registration.status} labels={labels} />
              </div>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-[-0.04em] [overflow-wrap:anywhere] sm:text-4xl">
                {registration.business_name}
              </h2>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                {registration.city}
                {registration.address ? `, ${registration.address}` : ""}
              </p>
            </div>
            <BusinessLogo
              className="size-14 shrink-0 rounded-2xl bg-white sm:size-20"
              logoUrl={logoUrl}
              name={registration.business_name}
            />
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,34%)]">
          <div className="grid min-w-0 grid-cols-1 gap-5">
            <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
              {registration.description}
            </p>

            <section className="min-w-0 rounded-3xl bg-muted/40 p-4 sm:p-5">
              <h3 className="text-xl font-extrabold tracking-tight">{labels.contacts}</h3>
              {contacts.length > 0 ? (
                <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2">
                  {contacts.map(({ icon: Icon, label, value }) => (
                    <div className="min-w-0 rounded-2xl bg-card px-4 py-3" key={label}>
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
              <p className="rounded-2xl border border-foreground/10 bg-muted/70 p-4 text-sm leading-6">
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
                onEdit={() => toggleProfile(true)}
              />
            ) : null}
          </div>

          <aside className="grid min-w-0 grid-cols-1 gap-3">
            <Dialog open={isProfileEditorOpen} onOpenChange={toggleProfile}>
              <DialogTrigger asChild>
                <Button className="h-12 w-full justify-center rounded-full" variant="brand" type="button">
                  <Edit3 className="h-4 w-4" />
                  {labels.edit}
                </Button>
              </DialogTrigger>
              <ListingEditor
                action={updateBusinessRegistration}
                labels={labels}
                locale={locale}
                onClose={() => setIsProfileEditorOpen(false)}
                title={labels.editTitle}
                submit={labels.save}
                size="lg"
              >
                <input type="hidden" name="id" value={registration.id} />
                <ListingMediaField
                  logo
                  label={labels.logoFile}
                  locale={locale}
                  current={logoUrl ? [logoUrl] : []}
                  id={`logoFile-${registration.id}`}
                  hint={labels.logoHint}
                />

                <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2">
                  <div className="grid min-w-0 gap-2">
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
                  <div className="grid min-w-0 gap-2">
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
                      className="h-11 min-w-0 max-w-full rounded-2xl border border-foreground/15 bg-muted/40 px-3 text-sm shadow-sm outline-none transition focus:border-primary/45 focus:ring-2 focus:ring-ring/25"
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

                <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2">
                  <div className="grid min-w-0 gap-2">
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
                      className="h-11 min-w-0 max-w-full rounded-2xl border border-foreground/15 bg-muted/40 px-3 text-sm shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-primary/45 focus:ring-2 focus:ring-ring/25"
                    />
                    <datalist id={`dashboard-cities-${registration.id}`}>
                      {cities.map((city) => (
                        <option key={city.slug} value={city.name} />
                      ))}
                    </datalist>
                  </div>
                  <label className="flex min-w-0 cursor-pointer items-start gap-3 rounded-2xl border-0 bg-muted/50 p-4">
                    <input
                      name="servesAllCanada"
                      type="checkbox"
                      defaultChecked={registration.serves_all_canada}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-input accent-primary"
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
                </div>

                <div className="grid min-w-0 gap-2">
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

                <div className="grid min-w-0 gap-2">
                  <FieldLabel
                    htmlFor={`keywords-${registration.id}`}
                    badge={labels.required}
                  >
                    {labels.keywords}
                  </FieldLabel>
                  <BusinessKeywordInput
                    locale={locale}
                    addLabel={labels.keywordsAdd}
                    defaultValue={registration.keywords}
                    helper={labels.keywordsHelper}
                    id={`keywords-${registration.id}`}
                    name="keywords"
                    placeholder={labels.keywordsHint}
                  />
                </div>

                <h3 className="mt-2 text-xl font-extrabold tracking-tight">{labels.contacts}</h3>
                <div className="grid min-w-0 items-start gap-4 md:grid-cols-2">
                  <div className="grid min-w-0 gap-2">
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
                  <div className="grid min-w-0 gap-2">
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

                <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2">
                  <div className="grid min-w-0 gap-2">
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
                  <div className="grid min-w-0 gap-2">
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
              </ListingEditor>
            </Dialog>
            {publishedBusiness ? (
              <Button asChild variant="outline" className="h-11 w-full justify-center rounded-full">
                <Link href={`/business/${publishedBusiness.slug}`} loadingName={registration.business_name}>
                  <ExternalLink className="h-4 w-4" />
                  {labels.viewProfile}
                </Link>
              </Button>
            ) : null}
            {needsKeywordCompletion ? (
              <button
                type="button"
                onClick={() => toggleProfile(true)}
                className="flex w-full items-center gap-3 rounded-2xl border border-foreground/10 bg-card p-3 text-left transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#ffd54d] text-[#211529]">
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
        <div className="border-t border-foreground/10 bg-muted/25 p-4 sm:p-6">
          <RankingExplanation labels={labels} />
          <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <ContentColumn
              locale={locale}
              items={serviceItems}
              labels={labels}
              registrationId={registration.id}
              title={labels.services}
              type="service"
            />
            <ContentColumn
              locale={locale}
              items={eventItems}
              labels={labels}
              registrationId={registration.id}
              title={labels.events}
              type="event"
            />
            <ContentColumn
              locale={locale}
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
    <section className="min-w-0 rounded-3xl bg-muted/40 p-4 sm:p-5">
      <h3 className="text-xl font-extrabold tracking-tight">{labels.performanceTitle}</h3>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        {labels.performanceDescription}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        {metrics.map(({ icon: Icon, label, value }) => (
          <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-card p-3 shadow-sm" key={label}>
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
        <div className="mt-4 grid gap-3 rounded-2xl bg-[#211529] p-4 text-sm text-white">
          <h4 className="font-bold capitalize">{formatOwnerSummaryMonth(monthlySummary.month_start, locale)}</h4>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-white/75">{labels.profileViews}</dt>
              <dd className="text-2xl font-extrabold tabular-nums text-[#ffd54d]">{formatter.format(monthlySummary.profile_views)}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-white/75">{labels.monthlyClicks}</dt>
              <dd className="text-2xl font-extrabold tabular-nums text-[#ffd54d]">{formatter.format(monthlySummary.contact_clicks)}</dd>
            </div>
          </dl>
        </div>
      ) : null}
      {suggestion && eventSectionId ? (
        <Button variant="outline" className="mt-4 h-auto whitespace-normal rounded-2xl px-4 py-3 text-left" asChild>
          <a href={`#${eventSectionId}`}>{suggestion}</a>
        </Button>
      ) : suggestion ? (
        <Button type="button" variant="outline" className="mt-4 h-auto whitespace-normal rounded-2xl px-4 py-3 text-left" onClick={onEdit}>
          {suggestion}
        </Button>
      ) : null}
    </section>
  );
}

function RankingExplanation({ labels }: { labels: Record<string, string> }) {
  return (
    <details className="min-w-0 rounded-3xl border border-foreground/10 bg-card p-4 shadow-none">
      <summary className="cursor-pointer text-lg font-extrabold tracking-tight">{labels.rankingTitle}</summary>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {labels.rankingIntro}
      </p>
      <div className="mt-4 grid gap-3 text-sm leading-6 text-muted-foreground md:grid-cols-3">
        <p className="rounded-2xl bg-muted/50 p-4">
          {labels.rankingProfile}
        </p>
        <p className="rounded-2xl bg-muted/50 p-4">
          {labels.rankingContent}
        </p>
        <p className="rounded-2xl bg-muted/50 p-4">
          {labels.rankingEvents}
        </p>
      </div>
    </details>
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
  locale,
  items,
  labels,
  registrationId,
  title,
  type,
}: {
  locale: Locale;
  items: BusinessContentRow[];
  labels: Record<string, string>;
  registrationId: string;
  title: string;
  type: BusinessContentType;
}) {
  const [adding, setAdding] = useState(false);
  const addLabel = getContentAddLabel(type, labels);

  return (
    <section id={`${type}s-${registrationId}`} className="scroll-mt-24 min-w-0 rounded-3xl border border-foreground/10 bg-card p-4 shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          {title}
          <span className="grid min-h-7 min-w-7 place-items-center rounded-full bg-muted px-2 text-sm">{items.length}</span>
        </h3>
        <Dialog open={adding} onOpenChange={setAdding}>
          <DialogTrigger asChild>
            <Button className="min-h-10 max-w-full whitespace-normal rounded-full" size="sm" type="button" variant="brand">
              <Plus className="h-4 w-4" />
              {addLabel}
            </Button>
          </DialogTrigger>
          <ListingEditor
            title={addLabel}
            locale={locale}
            labels={labels}
            action={createBusinessContentItem}
            onClose={() => setAdding(false)}
            submit={labels.add}
          >
            <ContentFormFields labels={labels} locale={locale} registrationId={registrationId} type={type} />
          </ListingEditor>
        </Dialog>
      </div>

      <div className="mt-4 grid min-w-0 grid-cols-1 gap-3">
        {items.length > 0 ? (
          items.map((item) => (
            <ContentItemCard item={item} key={item.id} labels={labels} locale={locale} />
          ))
        ) : (
          <p className="rounded-2xl bg-muted/50 p-4 text-sm leading-6 text-muted-foreground">
            {getContentEmptyLabel(type, labels)}
          </p>
        )}
      </div>
    </section>
  );
}

function ContentItemCard({
  locale,
  item,
  labels,
}: {
  item: BusinessContentRow;
  locale: Locale;
  labels: Record<string, string>;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isEvent = item.content_type === "event";
  const isProduct = item.content_type === "product";
  const imageUrls = getContentImageUrls(item);
  const coverImageUrl = imageUrls[0];

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-foreground/10 bg-background [overflow-wrap:anywhere]">
      {coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt=""
          className="h-40 w-full object-cover"
          src={coverImageUrl}
        />
      ) : null}
      <div className="grid min-w-0 grid-cols-1 gap-3 p-4">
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
          <h4 className="text-lg font-extrabold tracking-tight [overflow-wrap:anywhere]">{item.title}</h4>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
            {item.description}
          </p>
        </div>
        {isEvent || isProduct ? (
          <div className="grid gap-2 text-xs font-semibold text-muted-foreground">
            {isEvent && item.starts_at ? (
              <span className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                {formatContentDate(item.starts_at, locale)}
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
        <div className="flex flex-wrap gap-2 [&>button]:min-h-10 [&>button]:flex-1">
          <Dialog open={editing} onOpenChange={setEditing}>
            <DialogTrigger asChild>
              <Button className="rounded-full" type="button" variant="outline">
                <Edit3 className="h-4 w-4" />
                {labels.edit}
              </Button>
            </DialogTrigger>
            <ListingEditor
              title={getContentEditLabel(item.content_type, labels)}
              locale={locale}
              labels={labels}
              action={updateBusinessContentItem}
              onClose={() => setEditing(false)}
              submit={labels.update}
            >
              <ContentFormFields
                item={item}
                labels={labels}
                locale={locale}
                registrationId={item.registration_id}
                type={item.content_type}
              />
            </ListingEditor>
          </Dialog>
          <Dialog open={deleting} onOpenChange={setDeleting}>
            <DialogTrigger asChild>
              <Button variant="ghost" type="button" className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive">
                <Trash2 />{labels.delete}
              </Button>
            </DialogTrigger>
            <ListingEditor
              title={labels.removeTitle}
              labels={labels}
              locale={locale}
              action={deleteBusinessContentItem}
              onClose={() => setDeleting(false)}
              submit={labels.delete}
              size="sm"
              destructive
            >
              <input name="contentId" type="hidden" value={item.id} />
              <input name="registrationId" type="hidden" value={item.registration_id} />
              <div className="grid gap-2 [overflow-wrap:anywhere]">
                <h3 className="text-xl font-extrabold tracking-tight">{item.title}</h3>
                <p className="leading-6 text-muted-foreground">{labels.removeNote}</p>
              </div>
            </ListingEditor>
          </Dialog>
        </div>
      </div>
    </article>
  );
}

function ContentFormFields({
  locale,
  item,
  labels,
  registrationId,
  type,
}: {
  item?: BusinessContentRow;
  locale: Locale;
  labels: Record<string, string>;
  registrationId: string;
  type: BusinessContentType;
}) {
  const idPrefix = `${type}-${item?.id ?? registrationId}`;
  const [free, setFree] = useState(Boolean(item?.is_free));
  const isEvent = type === "event";
  const isProduct = type === "product";
  const hasLink = isEvent || isProduct;

  return (
    <>
      <input name="registrationId" type="hidden" value={registrationId} />
      <input name="contentType" type="hidden" value={type} />
      {item ? <input name="contentId" type="hidden" value={item.id} /> : null}

      <div className="grid min-w-0 gap-2">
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

      <div className="grid min-w-0 gap-2">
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

      <ListingMediaField
        label={labels.gallery}
        locale={locale}
        current={item ? getContentImageUrls(item) : []}
        id={`${idPrefix}-image`}
        hint={labels.imageHint}
      />

      {isEvent ? <h3 className="text-xl font-extrabold tracking-tight">{labels.eventSection}</h3> : null}
      {isEvent ? (
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2">
          <div className="grid min-w-0 gap-2">
            <FieldLabel htmlFor={`${idPrefix}-startsAt`} badge={labels.required}>
              {labels.dateTime}
            </FieldLabel>
            <Input
              defaultValue={toDateTimeLocal(item?.starts_at)}
              data-original={item?.starts_at ?? ""}
              aria-describedby={`${idPrefix}-timezone`}
              id={`${idPrefix}-startsAt`}
              name="startsAt"
              required
              type="datetime-local"
              className="min-w-0 max-w-full appearance-none"
            />
            <p id={`${idPrefix}-timezone`} className="text-xs leading-5 text-muted-foreground">
              {locale === "uk" ? "Ваш часовий пояс" : "Your time zone"} · {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </p>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl border-0 bg-muted/50 px-4 py-3 has-[:checked]:bg-[#f1ebf6] dark:has-[:checked]:bg-[#33243f]">
            <span className="text-sm font-bold">{labels.online}</span>
            <input
              className="size-5 shrink-0 rounded border-input accent-primary"
              defaultChecked={item?.is_online ?? false}
              name="isOnline"
              type="checkbox"
            />
          </label>
        </div>
      ) : null}

      <h3 className="text-xl font-extrabold tracking-tight">{labels.pricingSection}</h3>
      <div className="grid min-w-0 grid-cols-1 items-end gap-4 sm:grid-cols-2">
        <div className="grid min-w-0 gap-2">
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
              disabled={!isProduct && free}
              placeholder={!isProduct && free ? labels.free : "CAD"}
            />
          </div>
        </div>
        {isProduct ? (
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl border-0 bg-muted/50 px-4 py-3 has-[:checked]:bg-[#f1ebf6] dark:has-[:checked]:bg-[#33243f]">
            <span className="text-sm font-bold">{labels.available}</span>
            <input
              className="size-5 shrink-0 rounded border-input accent-primary"
              defaultChecked={item?.is_available ?? true}
              name="isAvailable"
              type="checkbox"
              value="on"
            />
          </label>
        ) : (
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl border-0 bg-muted/50 px-4 py-3 has-[:checked]:bg-[#f1ebf6] dark:has-[:checked]:bg-[#33243f]">
            <span className="text-sm font-bold">{labels.free}</span>
            <input
              className="size-5 shrink-0 rounded border-input accent-primary"
              checked={free}
              onChange={(event) => setFree(event.currentTarget.checked)}
              name="isFree"
              type="checkbox"
            />
          </label>
        )}
      </div>

      {hasLink ? (
        <div className={cn("grid min-w-0 grid-cols-1 gap-4", isEvent && "md:grid-cols-2")}>
          {isEvent ? (
            <div className="grid min-w-0 gap-2">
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
          <div className="grid min-w-0 gap-2">
            <FieldLabel htmlFor={`${idPrefix}-linkUrl`} badge={labels.optional}>
              {labels.link}
            </FieldLabel>
            <Input
              defaultValue={item?.link_url ?? ""}
              id={`${idPrefix}-linkUrl`}
              name="linkUrl"
              placeholder="https://…"
              type="url"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

function ListingEditor({
  title,
  labels,
  locale,
  action,
  onClose,
  submit,
  children,
  size,
  destructive = false,
}: {
  title: string;
  labels: Record<string, string>;
  locale: Locale;
  action: (previous: DashboardActionState, data: FormData) => Promise<DashboardActionState>;
  onClose: () => void;
  submit: string;
  children: ReactNode;
  size?: "sm" | "lg";
  destructive?: boolean;
}) {
  const router = useRouter();
  const formId = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const fallbackError = destructive ? labels.removeError : labels.retry;

  // React resets uncontrolled fields after a form action, even on validation errors.
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const startsAt = form.querySelector<HTMLInputElement>('input[name="startsAt"]');
    if (startsAt?.value) {
      // datetime-local has no offset. Preserve the original instant on an unchanged edit.
      const original = startsAt.dataset.original;
      const date = new Date(startsAt.value);
      if (Number.isNaN(date.getTime()) || toDateTimeLocal(date.toISOString()) !== startsAt.value.slice(0, 16)) {
        setError(locale === "uk"
          ? "Цей час недоступний через переведення годинника. Виберіть інший час."
          : "This time falls in a daylight saving gap. Choose another time.");
        startsAt.focus();
        return;
      }
      data.set("startsAt", original && toDateTimeLocal(original) === startsAt.value
        ? original
        : date.toISOString());
    }
    prepareListingPhotos(data);
    setError("");
    startTransition(async () => {
      try {
        const result = await action(initialState, data);
        if (!result.ok) {
          setError(result.message || fallbackError);
          return;
        }
        onClose();
        router.refresh();
      } catch {
        setError(fallbackError);
      }
    });
  }

  return (
    <DashboardDialog
      title={title}
      size={size}
      busy={pending}
      footer={
        <div className="grid min-w-0 gap-2">
          {error ? <p role="alert" className="max-h-[16dvh] overflow-auto rounded-xl bg-destructive/10 p-3 text-sm font-bold text-destructive [overflow-wrap:anywhere]">{error}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogClose asChild>
              <Button className="min-h-11 rounded-full" type="button" variant="ghost" disabled={pending}>{labels.cancel}</Button>
            </DialogClose>
            <Button className="ml-auto min-h-11 max-w-full whitespace-normal rounded-full px-5" type="submit" form={formId}
              disabled={pending} variant={destructive ? "destructive" : "brand"}>
              {destructive ? <Trash2 /> : <Save />}
              {pending ? (destructive ? labels.deleting : labels.saving) : submit}
            </Button>
          </div>
        </div>
      }
    >
      <form
        id={formId}
        method="post"
        onSubmit={save}
        aria-busy={pending}
        onChange={() => { if (error) setError(""); }}
        className="grid min-w-0 grid-cols-1"
      >
        <fieldset className="grid min-w-0 grid-cols-1 gap-5 [overflow-wrap:anywhere]" disabled={pending}>
          {children}
        </fieldset>
      </form>
    </DashboardDialog>
  );
}

function formatContentDate(value: string, locale: Locale) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(locale === "uk" ? "uk-UA" : "en-CA", {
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
