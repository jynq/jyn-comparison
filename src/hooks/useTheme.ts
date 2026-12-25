import { useCallback, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'
const STORAGE_KEY = 'jyn-theme'
const REVEAL_MS = 450
const listeners = new Set<() => void>()

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
const getSnapshot = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
const getServerSnapshot = (): Theme | null => null

function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {}
  listeners.forEach((l) => l())
}

function revealFrom(origin: Element, update: () => void) {
  const root = document.documentElement
  const rect = origin.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

  root.dataset.themeSwitching = ''
  const transition = document.startViewTransition(() => flushSync(update))
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: REVEAL_MS, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {})
  transition.finished.finally(() => {
    delete root.dataset.themeSwitching
  })
}

export function useTheme() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, getSnapshot, getServerSnapshot)

  const toggle = useCallback((origin?: Element) => {
    const update = () => applyTheme(getSnapshot() === 'dark' ? 'light' : 'dark')
    const animate =
      origin && 'startViewTransition' in document && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (animate) revealFrom(origin, update)
    else update()
  }, [])

  return { theme, toggle }
}
