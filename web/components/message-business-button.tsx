import { NavigationLink as Link } from "@/components/navigation-feedback";
import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n";

type MessageBusinessButtonProps = {
  businessId: string;
  businessOwnerId?: string;
  isOwner: boolean;
  isSignedIn: boolean;
  locale: Locale;
  slug: string;
};

export function MessageBusinessButton({
  businessId,
  businessOwnerId,
  isOwner,
  isSignedIn,
  locale,
  slug,
}: MessageBusinessButtonProps) {
  if (!businessOwnerId) {
    return null;
  }

  const labels = {
    inbox: locale === "uk" ? "Повідомлення" : "Messages",
    message: locale === "uk" ? "Написати бізнесу" : "Message business",
    signIn:
      locale === "uk" ? "Увійдіть, щоб написати" : "Sign in to message",
  };

  if (isOwner) {
    return (
      <Button asChild className="h-11 w-full rounded-full" variant="secondary">
        <Link href="/messages">
          <MessageCircle className="h-4 w-4" />
          {labels.inbox}
        </Link>
      </Button>
    );
  }

  const href = `/messages?business=${encodeURIComponent(businessId)}&return=${encodeURIComponent(`/business/${slug}`)}`;

  return (
    <Button asChild className="h-11 w-full rounded-full" variant={isSignedIn ? "brand" : "secondary"}>
      <Link href={href}>
        <MessageCircle className="h-4 w-4" />
        {isSignedIn ? labels.message : labels.signIn}
      </Link>
    </Button>
  );
}
