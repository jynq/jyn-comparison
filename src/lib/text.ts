import type { Region } from '../engine/compare'
import type { Layout } from './layout'

export type Slot = 'before' | 'after'
export type View = 'slider' | 'overlay' | 'map'

export const text = {
  title: 'Czy gotowa strona wygląda tak jak projekt?',
  intro: 'Dodaj projekt i zrzut strony. Możesz je upuścić, wkleić ze schowka albo wybrać z dysku.',
  privacy: 'Obrazy zostają w Twojej przeglądarce.',
  example: 'Pokaż przykład',
  waiting: { before: 'Jeszcze projekt i mogę porównywać.', after: 'Jeszcze zrzut strony i mogę porównywać.' },
  slots: { before: 'Projekt', after: 'Strona' } satisfies Record<Slot, string>,
  emptySlot: 'Dodaj obraz',
  clear: 'Wyczyść',
  home: 'JYN, strona główna',
  toDark: 'Włącz ciemny motyw',
  toLight: 'Włącz jasny motyw',
  view: 'Widok',
  views: { slider: 'Suwak', overlay: 'Nakładka', map: 'Mapa różnic' } satisfies Record<View, string>,
  marks: 'Zaznacz różnice',
  opacity: 'Przezroczystość',
  opacityEnds: ['projekt', 'strona'],
  sensitivity: 'Czułość',
  sensitivityEnds: ['tylko wyraźne', 'każdy odcień'],
  shift: 'Przesuń stronę (px)',
  right: 'w prawo',
  down: 'w dół',
  download: 'Pobierz obraz',
  stage: 'Porównanie obrazów',
  split: 'Granica między projektem a stroną',
  zoomIn: 'Przybliż',
  zoomOut: 'Oddal',
  fit: 'Dopasuj',
  working: 'Porównuję…',
  score: 'zgodności',
  caveat: 'To wskazówka, a nie ocena. Jeden dodatkowy odstęp u góry przesuwa resztę strony i zaniża wynik.',
  list: 'Różnice',
  noDifferences: 'Przy tej czułości nie widzę różnic.',
  noOverlap: 'Obrazy się nie nakładają. Zmniejsz przesunięcie.',
  failed: 'Nie udało się porównać tych obrazów. Spróbuj z mniejszymi.',
  downloadFailed: 'Nie udało się przygotować obrazu do pobrania.',
  difference: (id: number) => `Różnica ${id}`,
  unreadable: (name: string) => `Nie umiem otworzyć pliku ${name}. Spróbuj z PNG, JPG albo WebP.`,
  more: (hidden: number) => `Pokazuję 100 największych. Pozostałych: ${hidden}. Zmniejsz czułość, żeby skrócić listę.`,
}

export function percent(score: number) {
  const shown = score === 1 ? 100 : Math.min(99.9, Math.floor(score * 1000) / 10)
  return `${shown.toLocaleString('pl', { minimumFractionDigits: 1 })}%`
}

export function differences(n: number) {
  if (n === 1) return '1 różnica'
  const few = n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)
  return `${n} ${few ? 'różnice' : 'różnic'}`
}

export const size = (r: Region) => `${r.w} × ${r.h} px`
export const position = (r: Region) => `x ${r.x}, y ${r.y}`

export function notes({ ratio, heightGap, reduced }: Layout, lossy: boolean) {
  const out: string[] = []
  if (ratio !== 1) {
    const wider = ratio > 1 ? 'Strona' : 'Projekt'
    const times = Math.max(ratio, 1 / ratio).toLocaleString('pl', { maximumFractionDigits: 2 })
    out.push(`${wider}: obraz ${times}× szerszy, zmniejszony do porównania.`)
  }
  if (heightGap) out.push(`Wysokości różnią się o ${heightGap} px, porównuję wspólną część.`)
  if (reduced) out.push('Obrazy są bardzo duże, więc porównuję ich pomniejszenie.')
  if (lossy) out.push('JPG dodaje własny szum, dlatego czułość zaczyna niżej. Dokładniejszy będzie PNG.')
  return out
}
