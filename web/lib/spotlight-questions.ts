import type { Locale } from "@/lib/i18n";

const questions: Record<string, Record<Locale, string>> = {
  restaurants: { uk: "Де тут смачно, як удома?", en: "Where do you go for a taste of home?" },
  "grocery-stores": { uk: "Де взяти щось до чаю?", en: "Where can I pick up something sweet?" },
  shops: { uk: "Що подарувати кумі?", en: "What should I get my best friend?" },
  lawyers: { uk: "Це можна підписувати?", en: "Should I sign this?" },
  realtors: { uk: "Порадиш рієлтора?", en: "Got a realtor you trust?" },
  "mortgage-brokers": { uk: "До кого йти по іпотеку?", en: "Who did you use for your mortgage?" },
  moving: { uk: "Хто перевезе мій диван?", en: "Who can move my couch?" },
  "insurance-brokers": { uk: "Де ти страхуєш авто?", en: "Who do you use for car insurance?" },
  bookkeepers: { uk: "Хто розбере цю купу чеків?", en: "Who can sort out my receipts?" },
  beauty: { uk: "Де ти так гарно стрижешся?", en: "Who does your hair?" },
  "wellness-care": { uk: "До кого ходиш на масаж?", en: "Where do you go for a massage?" },
  construction: { uk: "Хто вам робив кухню?", en: "Who did your kitchen?" },
  "repair-services": { uk: "Кран тече. Кому дзвонити?", en: "The tap’s leaking. Who do I call?" },
  "textile-decor": { uk: "Де ви купили ці штори?", en: "Where’d you get those curtains?" },
  cleaning: { uk: "Хто відмиє цю духовку?", en: "Who can get this oven clean?" },
  "auto-repair": { uk: "Щось стукає. Куди їхати?", en: "Car’s rattling. Know a mechanic?" },
  tutors: { uk: "Хто пояснить ці дроби?", en: "Anyone good at teaching fractions?" },
  "it-services": { uk: "Хто зробить мені сайт?", en: "Who built your website?" },
  flowers: { uk: "Де взяти букет на сьогодні?", en: "Where can I get a bouquet today?" },
  events: { uk: "Хто вів ваше весілля?", en: "Who was the MC at your wedding?" },
  "travel-tours": { uk: "Куди махнемо на вихідні?", en: "Where should we go this weekend?" },
  photographers: { uk: "Хто вас так класно зняв?", en: "Who took those photos of you?" },
  "advertising-services": { uk: "Хто вам робив рекламу?", en: "Who’s running your ads?" },
};

export function spotlightQuestion(category: string, locale: Locale, fallback: string) {
  const question = questions[category]?.[locale];
  if (!question) return fallback;
  return locale === "uk" ? `«${question}»` : `“${question}”`;
}
