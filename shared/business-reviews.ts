export type BusinessReview = {
  id: string;
  business_id: string;
  rating: number;
  body: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};
export const reviewColumns = "id,business_id,rating,body,status,created_at";
export const reviewLimit = 2000;
export const reviewsCopy = {
  uk: {
    title: "Відгуки",
    empty: "Ще немає опублікованих відгуків.",
    write: "Ваш відгук",
    rating: "Оцінка",
    body: "Що вам сподобалося або що можна покращити?",
    submit: "Надіслати на перевірку",
    pending: "Ваш відгук на перевірці. Він з’явиться тут після схвалення.",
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
    notice: "Спершу модератор перевірить ваш відгук.",
  },
  en: {
    title: "Reviews",
    empty: "There are no published reviews yet.",
    write: "Your review",
    rating: "Rating",
    body: "What went well or could be better?",
    submit: "Send for review",
    pending: "Your review is pending. It will appear here after approval.",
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
    notice: "A moderator will check your review before it appears.",
  },
} as const;
