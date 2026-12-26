import { useSyncExternalStore } from 'react'
import { chooseLanguage, messages, type Language } from '../i18n'

const STORAGE_KEY = 'jyn-language'
const listeners = new Set<() => void>()
let current: Language = chooseLanguage(readSaved(), navigator.languages)

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function describeDocument() {
  const { title, description } = messages[current].meta
  document.documentElement.lang = current
  document.title = title
  document.querySelector('meta[name="description"]')?.setAttribute('content', description)
}

export function setLanguage(next: Language) {
  current = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {}
  describeDocument()
  listeners.forEach((listener) => listener())
}

export function useLanguage() {
  const language = useSyncExternalStore(subscribe, () => current)
  return { language, text: messages[language] }
}
