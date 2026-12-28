const categorySearchAliases: Record<string, string> = {
  "advertising-services":
    "advertising marketing design print branding social media реклама маркетинг дизайн друк брендинг соцмережі",
  "auto-repair":
    "auto car repair detailing mechanic авто автосервіс ремонт детайлінг механік",
  beauty:
    "beauty hair nails manicure pedicure makeup brows salon краса волосся нігті манікюр педикюр макіяж брови салон ногти маникюр педикюр",
  bookkeepers:
    "bookkeeper bookkeeping accountant accounting payroll invoices reporting tax finance бухгалтер бухгалтерія облік зарплата рахунки звітність фінанси",
  cleaning: "cleaning cleaner housekeeping move out прибирання клінінг чистка",
  construction:
    "construction renovation contractor repair building будівництво ремонт майстер",
  events: "events party wedding decor planning івенти події весілля декор свято",
  flowers: "flowers florist bouquets квіти флорист букети",
  "grocery-stores":
    "food grocery bakery catering products cake sweets їжа продукти пекарня кейтеринг торт торти десерти",
  "insurance-brokers": "insurance broker страхування страховий брокер",
  "it-services":
    "it tech software websites automation ai support technology repair phone iphone сайти техпідтримка автоматизація ремонт телефон айфон",
  lawyers:
    "law lawyer legal attorney immigration юрист юридичні правова імміграція",
  "mortgage-brokers":
    "mortgage broker financing refinance renewal pre approval home loan іпотека іпотечний брокер кредит фінансування рефінансування житло",
  moving:
    "moving movers relocation packing delivery furniture transport переїзд перевезення доставка пакування меблі",
  photographers:
    "photo video photography photographer фотo фото відео фотограф зйомка",
  realtors:
    "realtor real estate home mortgage рієлтор нерухомість житло",
  "repair-services":
    "repair handyman appliance furniture service phone iphone ремонт майстер техніка меблі телефон айфон",
  restaurants:
    "food restaurant cafe bakery catering kitchen cake sweets їжа ресторан кафе пекарня кейтеринг кухня торт десерти",
  shops: "shop store retail boutique магазин крамниця товари",
  "textile-decor":
    "textile decor pillows curtains upholstery home текстиль декор подушки штори перетяжка",
  "travel-tours":
    "travel tours trips tickets vacation подорожі тури квитки відпочинок",
  tutors: "tutor lessons teacher education репетитор уроки навчання викладач",
  "wellness-care":
    "wellness yoga trainer meditation mental health self care massage здоров'я йога тренер медитація психолог масаж",
};

const queryAliasGroups = [
  ["нігтики", "манік", "манікюру", "нігті", "ногти", "nails", "nail", "манікюр", "маникюр", "manicure", "ніготь", "нігтя", "нігтів", "манікюром"],
  ["брови", "брови", "brows", "eyebrows"],
  ["макіяж", "макияж", "makeup", "mua"],
  ["іпотека", "ипотека", "mortgage", "home loan", "pre approval"],
  ["taxes", "tax prep", "таксами", "податками", "податків", "податкові декларації", "бухгалтера", "бухгалтерку", "buhgaltera", "bukhhaltera", "buhgalter", "bukhhalter", "tax return", "податки", "бухгалтер", "bookkeeper", "bookkeeping", "accountant", "accounting", "tax advisor", "tax filing", "tax returns", "tax accountant", "податкова декларація"],
  ["мувінг", "переїзд", "переезд", "moving", "movers", "relocation", "mover", "переїхати", "перевезти меблі", "перевезти диван", "перевезти шафу", "вантажники", "перевезення меблів", "мувінг", "мувінґ", "moving service"],
  ["тортик", "торт", "тортик", "торта", "тортів", "торти", "cake", "cakes", "dessert", "десерт", "тортика", "тортом", "тортик на замовлення", "cake maker"],
  ["сімейна фотосесія", "family photographer", "фотографа", "фотографку", "фото", "photographer", "photography", "фотограф", "fotograf", "fotohraf", "пофоткати", "сфоткати", "сфотографувати", "фотозйомка", "фотосесія", "фотосесію"],
  ["ремонт телефону", "ремонт телефонів", "ремонт телефона", "phone repair", "iphone repair", "ремонт айфонів", "ремонт смартфонів"],
  ["веб-розробник", "сайт", "website", "web design", "розробка сайту", "вебсайт"],
  ["страхування", "insurance", "broker"],
  ["адвокатка", "адвокатку", "правник", "правника", "юрист", "юриста", "адвокат", "адвоката", "правнича допомога", "юридичні послуги", "lawyer", "lawyers", "legal services", "attorney", "law firm", "law office", "law"],
  ["репетитор", "tutor", "lessons", "teacher"],
  ["клінінг", "cleaning", "cleaner", "прибирання"],
  ["масаж", "massage", "wellness"],
  ["сантехнік", "сантехніка", "сантехнічні роботи", "plumber", "plumbing", "sink repair", "faucet repair", "drain cleaning", "ремонт раковини", "ремонт змішувача", "крану", "потік кран", "plumer", "plumbers", "plumming", "potik kran", "santehnik"],
  ["плетіння кіс", "коси", "перукарка", "перукаря", "перукар", "перукарня", "стрижка", "haircut", "hairdresser", "hair salon", "barber"],
  ["marine repair", "marine mechanic", "boat mechanic", "boat repair", "ремонт човнів", "ремонт катерів", "ремонт човна"],
  ["car mechanic", "auto mechanic", "автосервіс", "ремонт авто", "автомеханік", "механік", "auto repair", "car repair", "mechanic"],
  ["квіти", "квітів", "букет", "флорист", "квіткова крамниця", "flowers", "flower", "bouquet", "florist", "floral", "букетик", "букета", "букети", "квіточки", "квітами", "букетів"],
  ["ремонт компа", "ремонт компів", "ремонт комп’ютера", "ремонт компʼютера", "компʼютерний сервіс", "комп’ютерний сервіс", "ремонт пк", "ремонт ноута", "ремонт ноутбука", "ремонт ноутбуків", "ремонт комп’ютерів", "ремонт компʼютерів", "ремонт комп'ютерів", "computer repair", "laptop repair", "pc repair", "ремонт компьютеров", "ремонт ноутбуков", "remont kompa", "ремонт ноутів", "почистити ноут", "computer service", "computer services", "computer repairs", "ремонт компютерів", "ремонт ноутбуку", "ремонт лаптопа"],
  ["pierogi", "pierogies", "pierogis", "perogies", "perogy", "varenyky", "вареники", "вареників", "вареники ручної роботи", "вареники домашні"],
  ["візитки", "візиток", "візитні картки", "візитні картки на замовлення", "business cards", "business card printing", "друк візиток"],
  ["масажист", "масажиста", "масажистку", "масаж спини", "massage therapist", "масаж", "massage"],
];

const querySuggestionGroups = [
  {
    aliases: queryAliasGroups[0],
    categorySlug: "beauty",
    query: "манікюр",
    title: { en: "Manicure & pedicure · Beauty", uk: "Манікюр і педикюр · Краса" },
  },
  {
    aliases: queryAliasGroups[1],
    categorySlug: "beauty",
    query: "брови",
    title: { en: "Brows · Beauty", uk: "Брови · Краса" },
  },
  {
    aliases: queryAliasGroups[2],
    categorySlug: "beauty",
    query: "макіяж",
    title: { en: "Makeup · Beauty", uk: "Макіяж · Краса" },
  },
  {
    aliases: queryAliasGroups[3],
    categorySlug: "mortgage-brokers",
    query: "іпотека",
    title: { en: "Mortgage · Mortgage brokers", uk: "Іпотека · Іпотечні брокери" },
  },
  {
    aliases: queryAliasGroups[4],
    categorySlug: "bookkeepers",
    query: "бухгалтер",
    title: { en: "Bookkeeping · Bookkeepers", uk: "Бухгалтерія · Бухгалтери" },
  },
  {
    aliases: queryAliasGroups[5],
    categorySlug: "moving",
    query: "переїзд",
    title: { en: "Moving · Moving services", uk: "Переїзд · Послуги переїзду" },
  },
  {
    aliases: queryAliasGroups[6],
    categorySlug: "restaurants",
    query: "торт",
    title: { en: "Cakes & desserts · Food", uk: "Торти й десерти · Їжа" },
  },
  {
    aliases: queryAliasGroups[7],
    categorySlug: "photographers",
    query: "фото",
    title: { en: "Photo & video · Photographers", uk: "Фото й відео · Фотографи" },
  },
  {
    aliases: queryAliasGroups[8],
    categorySlug: "repair-services",
    query: "ремонт телефону",
    title: { en: "Phone repair · Repair services", uk: "Ремонт телефону · Ремонтні послуги" },
  },
  {
    aliases: queryAliasGroups[9],
    categorySlug: "it-services",
    query: "сайт",
    title: { en: "Websites · IT services", uk: "Сайти · IT-послуги" },
  },
  {
    aliases: queryAliasGroups[10],
    categorySlug: "insurance-brokers",
    query: "страхування",
    title: { en: "Insurance · Insurance brokers", uk: "Страхування · Страхові брокери" },
  },
  {
    aliases: queryAliasGroups[11],
    categorySlug: "lawyers",
    query: "юрист",
    title: { en: "Legal help · Lawyers", uk: "Юридична допомога · Юристи" },
  },
  {
    aliases: queryAliasGroups[12],
    categorySlug: "tutors",
    query: "репетитор",
    title: { en: "Tutor · Education", uk: "Репетитор · Навчання" },
  },
  {
    aliases: queryAliasGroups[13],
    categorySlug: "cleaning",
    query: "клінінг",
    title: { en: "Cleaning · Cleaning services", uk: "Клінінг · Прибирання" },
  },
  {
    aliases: queryAliasGroups[14],
    categorySlug: "wellness-care",
    query: "масаж",
    title: { en: "Massage · Wellness & care", uk: "Масаж · Здоров'я та турбота" },
  },
] as const;

export type SearchIntent = {
  expandedTerms: string[];
  inferredCategorySlugs: string[];
  normalizedQuery: string;
};

export type SearchQueryRule = {
  aliases: string[];
  inferredCategorySlugs: string[];
  query: string;
};

export type SearchIntentSuggestion = {
  categorySlug: string;
  query: string;
  title: string;
};

export function getCategorySearchAliases(categorySlug: string) {
  return categorySearchAliases[categorySlug] ?? "";
}

export function getExpandedSearchTerms(query: string | undefined) {
  return getSearchIntent(query).expandedTerms;
}

export function getSearchIntentSuggestions(
  query: string | undefined,
  locale: "en" | "uk",
): SearchIntentSuggestion[] {
  const normalizedQuery = normalizeSearchText(query);

  if (normalizedQuery.length < 2) {
    return [];
  }

  return querySuggestionGroups
    .map((group) => ({
      group,
      score: getSuggestionMatchScore(normalizedQuery, group.aliases),
    }))
    .filter(({ score }) => score >= 0.72)
    .sort((first, second) => second.score - first.score)
    .slice(0, 3)
    .map(({ group }) => ({
      categorySlug: group.categorySlug,
      query: group.query,
      title: group.title[locale],
    }));
}

function containsSearchPhrase(text: string, phrase: string) {
  return (" " + text + " ").includes(" " + phrase + " ");
}

export function getSearchIntent(query: string | undefined): SearchIntent {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) {
    return {
      expandedTerms: [],
      inferredCategorySlugs: [],
      normalizedQuery,
    };
  }

  const terms = new Set([normalizedQuery]);
  // Do not expand a trade that the visitor explicitly excluded.
  const positiveQuery = normalizedQuery
    .replace(/(?:^| )(?:after a|after the|після) (?:plumbing leak|plumbing repair|ремонту сантехніки)(?: |$)/gu, " ")
    .replace(/(?:^| )(?:not|except|excluding|не|крім|окрім)(?: a| an)? (?!вмикається|запускається|включається)[\p{L}-]+/gu, " ")
    .replace(/\s+/g, " ").trim();

  // Require both the device and a symptom. A phone number in a request
  // or a business selling laptops is not evidence of a repair service.
  const deviceProblem = /(?:^| )(?:полагодить|поремонтувати|не грузиться|не працює|не завантажується|не вмикається|не включається|не вмикається|не запускається|залитий|полагодьте|dropped|spilled|soaked|died|broken|cracked|won[’\x27]t turn on|fell in|repair|fix|впав|впала|залила|залив|розбив|розбила|зламався|полагодити|фікснути|ремонт)(?: |$)/u;
  if (deviceProblem.test(normalizedQuery)) {
    if (/(?:^| )(?:ноут|ноута|ноутбука|компа|макбука|лаптопа|ноутбук|ноутом|компом|макбук|лаптоп|комп|комп’ютер|компʼютер|laptop|macbook|computer|pc)(?: |$)/u.test(positiveQuery)) {
      terms.add("ремонт комп’ютерів");
      terms.add("ремонт компʼютерів");
      terms.add("ремонт комп'ютерів");
      terms.add("laptop repair");
      terms.add("computer repair");
      terms.add("ремонт ноутбуків");
    }
    if (/(?:^| )(?:телефону|телефон|телефона|айфон|phone|iphone|smartphone)(?: |$)/u.test(positiveQuery)) {
      terms.add("phone repair");
      terms.add("ремонт телефонів");
      terms.add("ремонт телефону");
    }
  }

  // A problem can imply a trade. A trade should not retrieve every store selling its parts.
  if (/(?:^| )(?:sink|faucet|drain|крану|раковин[ауи]|змішувач|кран)(?: |$)/u.test(positiveQuery)) {
    terms.add("plumbing");
    terms.add("plumber");
    terms.add("сантехнік");
  }
  for (const group of queryAliasGroups) {
    const normalizedGroup = group.map(normalizeSearchText).filter(Boolean);
    const isMatch = normalizedGroup.some(
      (alias) =>
        alias === normalizedQuery ||
        (normalizedQuery.length >= 4 && alias.startsWith(normalizedQuery)) ||
        containsSearchPhrase(positiveQuery, alias),
    );

    // “Mechanic” alone often means automotive, but an explicit boat,
    // bike or machinery request must not expand into car repair.
    if (group.includes("auto repair") &&
        /(?:^| )(?:marine|boat|bicycle|bike|motorcycle|scooter|sewing machine|tractor|велосипед[а-я]*|човн[а-я]*|катер[а-я]*|скутер[а-я]*|трактор[а-я]*)(?: |$)/u.test(positiveQuery)) continue;
    if (isMatch) {
      normalizedGroup.forEach((alias) => terms.add(alias));
    }
  }

  const inferredCategorySlugs = Object.entries(categorySearchAliases)
    .filter(([, aliases]) => {
      const normalizedAliases = normalizeSearchText(aliases);

      return Array.from(terms).some(
        (term) =>
          containsSearchPhrase(normalizedAliases, term),
      );
    })
    .map(([categorySlug]) => categorySlug);

  return {
    expandedTerms: Array.from(terms),
    inferredCategorySlugs,
    normalizedQuery,
  };
}

export function mergeSearchIntentWithRules(
  intent: SearchIntent,
  rules: SearchQueryRule[],
): SearchIntent {
  if (!intent.normalizedQuery || !rules.length) {
    return intent;
  }

  const expandedTerms = new Set(intent.expandedTerms);
  const inferredCategorySlugs = new Set(intent.inferredCategorySlugs);

  for (const rule of rules) {
    const ruleTerms = [rule.query, ...rule.aliases]
      .map(normalizeSearchText)
      .filter(Boolean);

    if (!ruleTerms.some((term) => isRuleMatch(intent.normalizedQuery, term))) {
      continue;
    }

    ruleTerms.forEach((term) => expandedTerms.add(term));
    rule.inferredCategorySlugs
      .map((slug) => slug.trim())
      .filter(Boolean)
      .forEach((slug) => inferredCategorySlugs.add(slug));
  }

  return {
    expandedTerms: Array.from(expandedTerms),
    inferredCategorySlugs: Array.from(inferredCategorySlugs),
    normalizedQuery: intent.normalizedQuery,
  };
}

export function normalizeSearchText(value: string | undefined | null) {
  return value?.trim().replace(/\s+/g, " ").toLocaleLowerCase() ?? "";
}

function isRuleMatch(query: string, ruleTerm: string) {
  return (
    query === ruleTerm ||
    (ruleTerm.length >= 3 && containsSearchPhrase(query, ruleTerm)) ||
    (query.length >= 3 && ruleTerm.includes(query))
  );
}

function getSuggestionMatchScore(query: string, aliases: readonly string[]) {
  const queryParts = query.split(" ").filter((part) => part.length >= 2);
  const candidates = queryParts.length > 1 ? [query, ...queryParts] : [query];

  return Math.max(
    0,
    ...aliases.flatMap((rawAlias) => {
      const alias = normalizeSearchText(rawAlias);

      return candidates.map((candidate) => {
        if (alias.startsWith(candidate) || isRuleMatch(candidate, alias)) {
          return 1;
        }

        if (candidate.length < 4 || alias.length < 4) {
          return 0;
        }

        return getEditSimilarity(candidate, alias);
      });
    }),
  );
}

function getEditSimilarity(first: string, second: string) {
  const lengthDifference = Math.abs(first.length - second.length);

  if (lengthDifference > 2) {
    return 0;
  }

  const previousRow = Array.from(
    { length: second.length + 1 },
    (_, index) => index,
  );

  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    let previousDiagonal = previousRow[0];
    previousRow[0] = firstIndex;

    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      const previousAbove = previousRow[secondIndex];
      const substitutionCost =
        first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1;

      previousRow[secondIndex] = Math.min(
        previousRow[secondIndex] + 1,
        previousRow[secondIndex - 1] + 1,
        previousDiagonal + substitutionCost,
      );
      previousDiagonal = previousAbove;
    }
  }

  return 1 - previousRow[second.length] / Math.max(first.length, second.length);
}
