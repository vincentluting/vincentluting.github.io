/**
 * Two languages: English at /, Chinese at /zh/. Every page is one template in
 * src/pages/[...locale]/ that renders both. The words of the interface are in
 * ui.ts; the texts are in src/data/*.yaml and src/content/ (English), and in
 * src/data/*.zh.yaml and src/content/zh/ (Chinese).
 */
import { content } from '../data';
import { ui } from './ui';

export type Locale = 'en' | 'zh';
export const LOCALES: Locale[] = ['en', 'zh'];
/** Value of lang="" and hreflang="". */
export const LANG = { en: 'en', zh: 'zh-Hans' } as const;
export const other = (locale: Locale): Locale => (locale === 'zh' ? 'en' : 'zh');

export const localeOf = (url: URL): Locale => (/^\/zh(\/|$)/.test(url.pathname) ? 'zh' : 'en');

/** Value of the [...locale] route parameter: none for English. */
export const localeParam = (locale: Locale) => (locale === 'zh' ? 'zh' : undefined);
export const localePaths = () => LOCALES.map((locale) => ({ params: { locale: localeParam(locale) } }));

/** A path on this site in the given language. Other sites and #anchors stay as they are. */
export const pathIn = (locale: Locale, path: string) =>
  locale === 'zh' && path.startsWith('/') && !/^\/zh(\/|$)/.test(path) ? `/zh${path}` : path;

/** The same page in English: /zh/about/ → /about/. */
export const basePath = (pathname: string) => pathname.replace(/^\/zh(?=\/|$)/, '') || '/';

/** Everything a component needs to write in the language of the page it is on. */
export function i18n(url: URL) {
  const locale = localeOf(url);
  return { locale, t: ui[locale], l: (path: string) => pathIn(locale, path), ...content[locale] };
}
