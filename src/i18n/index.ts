import { de } from './de';
import { en } from './en';

export type Locale = 'en' | 'de';

/** Every language has all texts of the English one. */
export type Texts = typeof en;

export const texts: Record<Locale, Texts> = { en, de };
export const paths: Record<Locale, string> = { en: '/', de: '/de/' };
