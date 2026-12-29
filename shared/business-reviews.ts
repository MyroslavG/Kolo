export type BusinessReview = {
  id: string;
  business_id: string;
  rating: number;
  body: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};
export const reviewColumns = "id,business_id,rating,body,status,created_at";
export const reviewLimit = 2000;
export const reviewsCopy = {
  uk: {
    title: "Відгуки",
    empty: "Поки немає відгуків.",
    add: "Додати відгук",
    close: "Закрити",
    write: "Ваш відгук",
    rating: "Оцінка",
    body: "Коментар (необов’язково)",
    submit: "Надіслати на перевірку",
    pending: "Ваш відгук на перевірці.",
    rejected: "Відгук не пройшов перевірку.",
    approved: "Ваш відгук опубліковано.",
    remove: "Видалити мій відгук",
    confirmRemove: "Видалити цей відгук?",
    cancel: "Скасувати",
    signIn: "Увійти, щоб залишити відгук",
    more: "Показати ще",
    error: "Не вдалося виконати дію. Спробуйте ще раз.",
    retry: "Спробувати ще раз",
    duplicate: "Ви вже залишили відгук про цей бізнес.",
  },
  en: {
    title: "Reviews",
    empty: "No reviews yet.",
    add: "Add a review",
    close: "Close",
    write: "Your review",
    rating: "Rating",
    body: "Comment (optional)",
    submit: "Send for review",
    pending: "Your review is awaiting approval.",
    rejected: "Your review wasn’t approved.",
    approved: "Your review is published.",
    remove: "Delete my review",
    confirmRemove: "Delete this review?",
    cancel: "Cancel",
    signIn: "Sign in to leave a review",
    more: "Show more",
    error: "Something went wrong. Please try again.",
    retry: "Try again",
    duplicate: "You already reviewed this business.",
  },
} as const;
