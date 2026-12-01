export const locales = ['yue', 'en'] as const;
export type Locale = (typeof locales)[number];

export const siteUrl = 'https://canclid.org';

type LocaleConfig = {
  lang: string;
  hrefLang: string;
  path: string;
  ogLocale: string;
  url: string;
};

// HTML identifies Cantonese precisely. Google hreflang uses its supported
// Chinese script code; keep that choice separate from the document language.
export const localeConfig = {
  yue: {
    lang: 'yue-Hant',
    hrefLang: 'zh-Hant',
    path: '/',
    ogLocale: 'zh_HK',
    url: `${siteUrl}/`,
  },
  en: {
    lang: 'en',
    hrefLang: 'en',
    path: '/en/',
    ogLocale: 'en_US',
    url: `${siteUrl}/en/`,
  },
} as const satisfies Record<Locale, LocaleConfig>;

export function getLocaleConfig(locale: Locale) {
  return localeConfig[locale];
}
