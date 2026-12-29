import type { Locale } from "@/lib/i18n";

const guides = {
  safari: {
    en: "In Safari, tap the page menu beside the address, then Website Settings (under … on some versions). Set Location to Allow.",
    uk: "У Safari натисніть меню сторінки біля адреси й відкрийте «Параметри вебсайту» (у деяких версіях — через «…»). Для геопозиції виберіть «Дозволити».",
  },
  iosChrome: {
    en: "In Settings, open Privacy & Security → Location Services → Chrome. Choose While Using the App. Return to Kolo and allow location when Chrome asks.",
    uk: "У налаштуваннях пристрою відкрийте «Приватність і безпека» → «Служби локації» → Chrome. Дозвольте доступ під час використання програми. Поверніться в Kolo й підтвердьте запит Chrome.",
  },
  androidChrome: {
    en: "In Chrome, tap ⋮ → Site controls → Permissions. Select Location and allow it for this site.",
    uk: "У Chrome натисніть ⋮ → «Керування сайтом» → «Дозволи». Виберіть геолокацію й дозвольте її для цього сайту.",
  },
  embedded: {
    en: "Open the app’s menu (…) and choose Open in browser. Then try your location again in Kolo.",
    uk: "Відкрийте меню застосунку (…) і виберіть «Відкрити у браузері». Поверніться до вибору локації в Kolo.",
  },
  other: {
    en: "Open the site permissions beside the web address and allow Location for this site.",
    uk: "Натисніть значок біля адреси сайту, відкрийте дозволи для цього сайту й увімкніть доступ до геолокації.",
  },
};

function guideForBrowser(browser: Navigator) {
  const ua = browser.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (browser.platform === "MacIntel" && browser.maxTouchPoints > 1);
  if (/Instagram|FBAN|FBAV|FB_IAB|; wv\)/i.test(ua)) return "embedded";
  if (ios && /CriOS\//.test(ua)) return "iosChrome";
  if (ios && /Version\/.*Safari\//.test(ua) && !/FxiOS|EdgiOS|OPiOS/.test(ua)) return "safari";
  if (/Android.*Chrome\//.test(ua) && !/EdgA|SamsungBrowser|OPR\//.test(ua)) return "androidChrome";
  return "other";
}

// Mounted only after the browser reports a permission error.
export function LocationPermissionHelp({ locale }: { locale: Locale }) {
  const guide = guideForBrowser(navigator);
  const uk = locale === "uk";
  return (
    <div className="space-y-1 text-sm leading-relaxed">
      <p role="status" className="font-medium">
        {uk ? "Доступ до локації вимкнено. Можна ввести місто вручну." : "Location access is off. You can enter your city instead."}
      </p>
      <p className="text-muted-foreground">{guides[guide][locale]}</p>
      {(guide === "safari" || guide === "androidChrome") && (
        <details>
          <summary className="w-fit cursor-pointer py-1 font-semibold text-primary underline-offset-4 hover:underline">
            {uk ? "Досі немає доступу?" : "Still blocked?"}
          </summary>
          <p className="text-muted-foreground">
            {guide === "safari"
              ? uk
                ? "У налаштуваннях пристрою відкрийте «Приватність і безпека» → «Служби локації». Увімкніть їх і дозвольте вебсайтам Safari доступ під час використання."
                : "Open Settings → Privacy & Security → Location Services. Turn it on, then choose Safari Websites → While Using the App."
              : uk
                ? "У налаштуваннях телефона відкрийте «Програми» → Chrome → «Дозволи» → «Геолокація» й дозвольте доступ під час використання."
                : "Open your phone’s Settings → Apps → Chrome → Permissions → Location. Allow access while using the app."}
          </p>
        </details>
      )}
    </div>
  );
}
