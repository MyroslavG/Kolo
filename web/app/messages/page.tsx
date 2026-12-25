import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { Inbox, SendHorizontal } from "lucide-react";

import { SignInPanel } from "@/components/sign-in-panel";
import { sendBusinessMessage } from "@/app/messages/actions";
import { BusinessLogo } from "@/components/business-logo";
import { MessageAutoRefresh } from "@/components/message-auto-refresh";
import { MessageReadMarker } from "@/components/message-read-marker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { copy, type Locale } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import { getBusinessInbox, type BusinessConversation } from "@/lib/messages";
import { getCurrentUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Messages",
  description: "Message Ukrainian-owned businesses on Kolo.",
};

type MessagesPageProps = {
  searchParams?: Promise<{
    business?: string;
    conversation?: string;
    error?: string;
    return?: string;
  }>;
};

const text = {
  uk: {
    kicker: "Повідомлення",
    title: "Ваші розмови",
    intro: "Пишіть бізнесам напряму й відповідайте клієнтам зі свого кабінету.",
    signInTitle: "Увійдіть, щоб бачити повідомлення",
    signIn: "Увійти",
    emptyTitle: "Розмов поки немає",
    emptyText: "Відкрийте профіль бізнесу й натисніть «Написати бізнесу».",
    unread: "Нове",
    customer: "Клієнт",
    business: "Бізнес",
    openBusiness: "Відкрити бізнес",
    composePlaceholder: "Напишіть повідомлення...",
    send: "Надіслати",
    messageError: "Повідомлення має містити текст до 2000 символів.",
  },
  en: {
    kicker: "Messages",
    title: "Your conversations",
    intro: "Message businesses directly and reply to customers from your account.",
    signInTitle: "Sign in to view messages",
    signIn: "Sign in",
    emptyTitle: "No conversations yet",
    emptyText: "Open a business profile and choose “Message business.”",
    unread: "New",
    customer: "Customer",
    business: "Business",
    openBusiness: "Open business",
    composePlaceholder: "Write a message...",
    send: "Send",
    messageError: "Messages must include text and be under 2000 characters.",
  },
} satisfies Record<Locale, Record<string, string>>;

export default async function MessagesPage({ searchParams }: MessagesPageProps) {
  const locale = await getRequestLocale();
  const labels = text[locale];
  const common = copy[locale].common;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const user = await getCurrentUser();

  if (!user) {
    const params = new URLSearchParams();
    for (const key of ["business", "conversation", "return"] as const) {
      const value = resolvedSearchParams[key];
      if (typeof value === "string" && value) params.set(key, value);
    }
    return <SignInPanel locale={locale} next={params.size ? "/messages?" + params : "/messages"} />;
  }

  const inbox = await getBusinessInbox(
    user.id,
    resolvedSearchParams.conversation,
    resolvedSearchParams.business,
  );
  const selectedConversation = inbox.selectedConversation;
  const hasMessageError = resolvedSearchParams.error === "message";

  return (
    <section className="container pb-12 pt-4 sm:pt-6">
      <MessageAutoRefresh />
      <div className="mb-5 rounded-[1.75rem] bg-[#211529] p-5 text-white sm:p-8">
        <h1 className="text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl">
          {labels.title}
        </h1>
        <p className="mt-2 text-white/75">{labels.intro}</p>
      </div>

      {inbox.conversations.length === 0 && !selectedConversation && !inbox.pendingBusiness ? (
        <Card className="rounded-3xl border-foreground/10 bg-card">
          <CardContent className="grid gap-3 p-8 text-center">
            <Inbox className="mx-auto h-10 w-10 text-primary" />
            <h2 className="text-2xl font-black">{labels.emptyTitle}</h2>
            <p className="text-sm text-muted-foreground">{labels.emptyText}</p>
            <Button asChild className="mx-auto mt-2 rounded-full">
              <Link href="/search">{common.search}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid min-h-[min(620px,75dvh)] grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Card className="min-w-0 overflow-hidden rounded-3xl border-foreground/10 bg-card shadow-sm">
            <div className="border-b px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-black">{labels.kicker}</h2>
                {inbox.unreadCount > 0 ? (
                  <Badge variant="green">{inbox.unreadCount}</Badge>
                ) : null}
              </div>
            </div>
            <nav className="grid max-h-[30dvh] overflow-y-auto overscroll-contain p-2 lg:max-h-[620px]">
              {inbox.conversations.map((conversation) => (
                <ConversationLink
                  conversation={conversation}
                  isActive={conversation.id === selectedConversation?.id}
                  key={conversation.id}
                  labels={labels}
                  locale={locale}
                  userId={user.id}
                />
              ))}
            </nav>
          </Card>

          <Card className="flex min-h-[min(620px,70dvh)] min-w-0 flex-col overflow-hidden rounded-3xl border-foreground/10 bg-card shadow-sm">
            {selectedConversation ? (
              <>
                <MessageReadMarker conversationId={selectedConversation.id} />
                <ThreadHeader
                  conversation={selectedConversation}
                  labels={labels}
                  userId={user.id}
                />
                <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4 md:p-6">
                  {inbox.messages.length ? inbox.messages.map((message) => {
                    const isMine = message.sender_id === user.id;

                    return (
                      <div
                        className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                        key={message.id}
                      >
                        <div
                          className={`max-w-[88%] rounded-[1.25rem] px-4 py-3 text-sm leading-6 shadow-sm [overflow-wrap:anywhere] sm:max-w-[78%] ${
                            isMine
                              ? "rounded-br-md bg-[#211529] text-white dark:bg-[#ffd54d] dark:text-[#211529]"
                              : "rounded-bl-md border border-foreground/10 bg-card text-foreground"
                          }`}
                        >
                          <p>{message.body}</p>
                          <p
                            className={`mt-2 text-[11px] font-semibold ${
                              isMine
                                ? "text-primary-foreground/75"
                                : "text-muted-foreground"
                            }`}
                          >
                            {formatMessageDate(message.created_at, locale)}
                          </p>
                        </div>
                      </div>
                    );
                  }) : null}
                </div>
                <form
                  action={sendBusinessMessage}
                  className="grid min-w-0 grid-cols-1 gap-3 border-t bg-card p-4 [&_textarea]:min-w-0 [&_textarea]:rounded-2xl [&_textarea]:bg-muted/40 [&_textarea]:text-base"
                >
                  <input
                    type="hidden"
                    name="conversationId"
                    value={selectedConversation.id}
                  />
                  {hasMessageError ? (
                    <p className="text-sm font-semibold text-destructive">
                      {labels.messageError}
                    </p>
                  ) : null}
                  <Textarea
                    maxLength={2000}
                    name="body"
                    placeholder={labels.composePlaceholder}
                    required
                  />
                  <Button className="h-11 justify-self-end rounded-full px-6" variant="brand" type="submit">
                    <SendHorizontal className="h-4 w-4" />
                    {labels.send}
                  </Button>
                </form>
              </>
            ) : inbox.pendingBusiness ? (
              <>
                <PendingThreadHeader
                  business={inbox.pendingBusiness}
                  labels={labels}
                />
                <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4 md:p-6" />
                <form
                  action={sendBusinessMessage}
                  className="grid min-w-0 grid-cols-1 gap-3 border-t bg-card p-4 [&_textarea]:min-w-0 [&_textarea]:rounded-2xl [&_textarea]:bg-muted/40 [&_textarea]:text-base"
                >
                  <input
                    type="hidden"
                    name="businessId"
                    value={inbox.pendingBusiness.id}
                  />
                  {hasMessageError ? (
                    <p className="text-sm font-semibold text-destructive">
                      {labels.messageError}
                    </p>
                  ) : null}
                  <Textarea
                    maxLength={2000}
                    name="body"
                    placeholder={labels.composePlaceholder}
                    required
                  />
                  <Button className="h-11 justify-self-end rounded-full px-6" variant="brand" type="submit">
                    <SendHorizontal className="h-4 w-4" />
                    {labels.send}
                  </Button>
                </form>
              </>
            ) : null}
          </Card>
        </div>
      )}
    </section>
  );
}

function ConversationLink({
  conversation,
  isActive,
  labels,
  locale,
  userId,
}: {
  conversation: BusinessConversation;
  isActive: boolean;
  labels: Record<string, string>;
  locale: Locale;
  userId: string;
}) {
  const title = getConversationTitle(conversation, userId);
  const subtitle =
    conversation.business_owner_id === userId
      ? conversation.customer_email || labels.customer
      : conversation.business?.city || labels.business;

  return (
    <Link
      className={`grid gap-2 rounded-md border px-3 py-3 transition hover:border-hover-blue-border hover:bg-hover-blue/35 ${
        isActive
          ? "border-primary bg-primary/10"
          : "border-transparent bg-transparent"
      }`}
      href={`/messages?conversation=${conversation.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-black">{title}</p>
          <p className="truncate text-xs font-semibold text-muted-foreground">
            {subtitle}
          </p>
        </div>
        {conversation.isUnread ? (
          <span className="mt-1 h-2.5 w-2.5 rounded-full bg-primary" />
        ) : null}
      </div>
      {conversation.last_message_preview ? (
        <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
          {conversation.last_message_preview}
        </p>
      ) : null}
      <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
        {conversation.last_message_at
          ? formatMessageDate(conversation.last_message_at, locale)
          : labels.unread}
      </p>
    </Link>
  );
}

function ThreadHeader({
  conversation,
  labels,
  userId,
}: {
  conversation: BusinessConversation;
  labels: Record<string, string>;
  userId: string;
}) {
  const isOwner = conversation.business_owner_id === userId;
  const title = getConversationTitle(conversation, userId);
  const subtitle = isOwner
    ? conversation.customer_email || labels.customer
    : conversation.business?.city || labels.business;

  return (
    <header className="flex items-center justify-between gap-4 border-b bg-background px-4 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <BusinessLogo
          className="h-11 w-11 bg-card"
          logoUrl={conversation.business?.logo_url}
          name={conversation.business?.name ?? title}
        />
        <div className="min-w-0">
          <h2 className="truncate text-lg font-black">{title}</h2>
          <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      {conversation.business?.slug ? (
        <Button asChild variant="outline" size="sm">
          <Link href={`/business/${conversation.business.slug}`}>
            {labels.openBusiness}
          </Link>
        </Button>
      ) : null}
    </header>
  );
}

function PendingThreadHeader({
  business,
  labels,
}: {
  business: {
    city: string;
    logo_url: string | null;
    name: string;
    slug: string | null;
  };
  labels: Record<string, string>;
}) {
  return (
    <header className="flex items-center justify-between gap-4 border-b bg-background px-4 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <BusinessLogo
          className="h-11 w-11 bg-card"
          logoUrl={business.logo_url}
          name={business.name}
        />
        <div className="min-w-0">
          <h2 className="truncate text-lg font-black">{business.name}</h2>
          <p className="truncate text-sm text-muted-foreground">{business.city}</p>
        </div>
      </div>
      {business.slug ? (
        <Button asChild variant="outline" size="sm">
          <Link href={`/business/${business.slug}`}>
            {labels.openBusiness}
          </Link>
        </Button>
      ) : null}
    </header>
  );
}

function getConversationTitle(
  conversation: BusinessConversation,
  userId: string,
) {
  if (conversation.business_owner_id === userId) {
    return conversation.customer_name || conversation.customer_email || "Customer";
  }

  return conversation.business?.name ?? "Business";
}

function formatMessageDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "uk" ? "uk-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
