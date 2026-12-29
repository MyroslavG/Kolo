export const requestKinds = ["claim", "edit", "remove"] as const;
export type RequestKind = (typeof requestKinds)[number];
export type ListingRequest = {
  business_id: string;
  kind: RequestKind;
  email: string;
  details: string;
};

export const listingCopy = {
  uk: {
    badge: "Без підтвердження власника",
    notice: "Kolo додало цей профіль із відкритих джерел. Власник ще не керує ним.",
    claim: "Отримати доступ до профілю",
    edit: "Запропонувати зміни",
    remove: "Попросити видалити профіль",
    prompts: {
      claim: "Ким ви є в компанії та як нам перевірити ваші повноваження? Після перевірки ми надішлемо приватне запрошення.",
      edit: "Що потрібно змінити? За можливості додайте посилання на офіційне джерело.",
      remove: "Чому потрібно прибрати профіль? Будь ласка, вкажіть своє відношення до бізнесу. Команда Kolo перевірить запит.",
    },
    email: "Email для відповіді",
    details: "Деталі запиту",
    privacy: "Запит побачить лише команда Kolo. Не додавайте документи, паролі чи дані про здоров’я.",
    send: "Надіслати запит",
    busy: "Надсилаємо…",
    done: "Готово",
    cancel: "Скасувати",
    received: "Запит отримано",
    next: "Команда Kolo розгляне запит і за потреби зв’яжеться з вами. Профіль поки не змінився.",
    invalid: "Перевірте email та введіть від 3 до 1200 символів у полі запиту.",
    error: "Не вдалося надіслати запит. Оновіть профіль, спробуйте пізніше або напишіть у підтримку.",
    support: "Написати в підтримку",
    invite: "Уже маєте запрошення? Відкрийте приватне посилання з листа та увійдіть у Kolo.",
  },
  en: {
    badge: "Unclaimed",
    notice: "Kolo added this listing from public sources. The business owner hasn’t claimed it yet.",
    claim: "Claim this business",
    edit: "Suggest an edit",
    remove: "Request removal",
    prompts: {
      claim: "What is your role at the business and how can we confirm it? Once verified, we’ll send you a private invitation.",
      edit: "What needs correcting? Include a link to an official source if you have one.",
      remove: "Tell us why you’d like the listing removed and your connection to the business. Kolo will review your request.",
    },
    email: "Email for our reply",
    details: "Request details",
    privacy: "Only Kolo’s team can see this request. Please leave out identity documents, passwords and medical information.",
    send: "Send request",
    busy: "Sending…",
    done: "Done",
    cancel: "Cancel",
    received: "Request received",
    next: "Kolo will review your request and email you if needed. The listing hasn’t changed yet.",
    invalid: "Check your email and enter between 3 and 1,200 characters in the request details.",
    error: "We couldn’t send this request. Refresh the listing, try again later or contact support.",
    support: "Contact support",
    invite: "Already invited? Open your private link from Kolo and sign in to claim this listing.",
  },
} as const;

export function isUnclaimed(business: { ownerId?: string; registrationId?: string }) {
  return !business.ownerId && !business.registrationId;
}

export function validRequest(email: string, details: string) {
  return email.trim().length <= 254 && /^[^\s@,;<>?&#]+@[^\s@,;<>?&#]+\.[^\s@,;<>?&#]+$/.test(email.trim()) &&
    details.trim().length >= 3 && details.trim().length <= 1200;
}
