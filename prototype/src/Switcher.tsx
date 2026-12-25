import { useEffect } from 'react'

export function Switcher(p: {
  keys: string[]
  names: Record<string, string>
  current: string
  go: (k: string) => void
}) {
  const step = (d: number) => p.go(p.keys[(p.keys.indexOf(p.current) + d + p.keys.length) % p.keys.length])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element).closest('input, textarea, [contenteditable], .scroller')) return
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
  return (
    <div className="switcher">
      <button type="button" aria-label="Poprzedni układ" onClick={() => step(-1)}>
        ←
      </button>
      <span>
        {p.current} ({p.names[p.current]})
      </span>
      <button type="button" aria-label="Następny układ" onClick={() => step(1)}>
        →
      </button>
    </div>
  )
}
