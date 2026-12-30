const plural = new Intl.PluralRules('pl')

export const pl = {
  meta: {
    title: 'Przed i po: porównywarka projektu i strony',
    description:
      'Sprawdź, czy gotowa strona wygląda tak jak projekt. Suwak, nakładka i mapa różnic, wszystko w przeglądarce.',
  },
  language: 'Język',
  title: 'Czy gotowa strona wygląda tak jak projekt?',
  intro: 'Dodaj projekt i zrzut strony. Możesz je upuścić, wkleić ze schowka albo wybrać z dysku.',
  privacy: 'Obrazy zostają w Twojej przeglądarce.',
  showExample: 'Pokaż przykład',
  waiting: { before: 'Jeszcze projekt i mogę porównywać.', after: 'Jeszcze zrzut strony i mogę porównywać.' },
  slots: { before: 'Projekt', after: 'Strona' },
  emptySlot: 'Dodaj obraz',
  clear: 'Wyczyść',
  home: 'JYN, strona główna',
  rights: 'Wszelkie prawa zastrzeżone.',
  toDark: 'Włącz ciemny motyw',
  toLight: 'Włącz jasny motyw',
  view: 'Widok',
  views: { slider: 'Suwak', overlay: 'Nakładka', map: 'Mapa różnic' },
  marks: 'Zaznacz różnice',
  opacity: 'Przezroczystość',
  opacityEnds: ['projekt', 'strona'],
  sensitivity: 'Czułość',
  sensitivityEnds: ['tylko wyraźne', 'każdy odcień'],
  shift: 'Przesuń stronę (px)',
  right: 'w prawo',
  down: 'w dół',
  download: 'Pobierz obraz',
  downloadName: 'roznice.png',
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
  differences: (count: number) => {
    const form = plural.select(count)
    return `${count} ${form === 'one' ? 'różnica' : form === 'few' ? 'różnice' : 'różnic'}`
  },
  unreadable: (name: string) => `Nie umiem otworzyć pliku ${name}. Spróbuj z PNG, JPG albo WebP.`,
  more: (shown: number, hidden: number) =>
    `Pokazuję ${shown} największych. Pozostałych: ${hidden}. Zmniejsz czułość, żeby skrócić listę.`,
  notes: {
    wider: (image: string, times: string) => `${image}: obraz ${times}× szerszy, zmniejszony do porównania.`,
    slightlyWider: (image: string) => `${image}: obraz minimalnie szerszy, zmniejszony do porównania.`,
    heightGap: (pixels: number) => `Wysokości różnią się o ${pixels} px, porównuję wspólną część.`,
    reduced: 'Obrazy są bardzo duże, więc porównuję ich pomniejszenie.',
    lossy: 'JPG dodaje własny szum, dlatego czułość zaczyna niżej. Dokładniejszy będzie PNG.',
  },
  example: {
    files: { before: 'Projekt.png', after: 'Strona.png' },
    brand: 'Ziarno',
    menu: ['Kawy', 'Subskrypcja', 'Palarnia', 'Kontakt'],
    heading: ['Kawa palona', 'w tym tygodniu'],
    lead: 'Trzy ziarna, jedna paczka, dostawa we wtorek.',
    button: 'Kup teraz',
    coffees: [
      { name: 'Etiopia', taste: 'jaśmin, brzoskwinia' },
      { name: 'Kolumbia', taste: 'karmel, jabłko' },
      { name: 'Brazylia', taste: 'orzech, kakao' },
    ],
    price: (amount: number) => `${amount} zł`,
  },
}

export type Messages = typeof pl
