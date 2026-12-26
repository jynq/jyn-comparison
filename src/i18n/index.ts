import { en } from './locales/en'
import { pl, type Messages } from './locales/pl'

export const messages = { pl, en } satisfies Record<string, Messages>
export type Language = keyof typeof messages
export const LANGUAGES = Object.keys(messages) as Language[]

const isLanguage = (value: string | null): value is Language => LANGUAGES.includes(value as Language)

export function chooseLanguage(saved: string | null, preferred: readonly string[]): Language {
  if (isLanguage(saved)) return saved
  return preferred.map((locale) => locale.slice(0, 2).toLowerCase()).find(isLanguage) ?? 'en'
}

export type { Messages }
