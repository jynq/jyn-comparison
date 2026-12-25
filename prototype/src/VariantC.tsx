import { useState } from 'react'
import type { Region } from './diff'
import type { Result } from './images'
import {
  around,
  Bitmap,
  Brand,
  CAVEAT,
  Compare,
  countLabel,
  Download,
  Drop,
  Opacity,
  percent,
  place,
  Sensitivity,
  Shift,
  size,
  ThemeToggle,
  ViewPicker,
  type Session,
} from './parts'

function Finding({ s, r, result }: { s: Session; r: Region; result: Result }) {
  const [split, setSplit] = useState(50)
  return (
    <article id={`roznica-${r.id}`} data-on={s.selected === r.id || undefined}>
      <h2>
        <b className="num">{r.id}</b> {size(r)}
      </h2>
      <p className="muted">{place(r)}</p>
      <Compare s={s} result={result} region={around(r, result, 48)} split={split} onSplit={setSplit} />
    </article>
  )
}

export function VariantC({ s }: { s: Session }) {
  const result = s.result
  return (
    <div className="vc">
      <header>
        <Brand />
        <div className="push">
          {result && (
            <button type="button" className="btn" onClick={s.reset}>
              Nowe porównanie
            </button>
          )}
          <ThemeToggle />
        </div>
      </header>
      {result ? (
        <main>
          <h1>
            Strona zgadza się z projektem w <em>{percent(result.score)}</em>. Zostało:{' '}
            {countLabel(result.regions.length)}.
          </h1>
          <p className="muted lead">
            {CAVEAT} {result.notes.join(' ')}
          </p>
          <div className="bar">
            <ViewPicker s={s} />
            {s.view === 'overlay' && <Opacity s={s} />}
            <Sensitivity s={s} />
            <Shift s={s} />
            <Download result={result} />
          </div>
          <div className="cols">
            <nav aria-label="Mapa strony">
              <div className="mini" style={{ aspectRatio: `${result.w} / ${result.h}` }}>
                <Bitmap source={result.b} />
                {result.regions.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-label={`Przejdź do różnicy ${r.id}`}
                    style={{
                      left: `${((r.x + r.w / 2) / result.w) * 100}%`,
                      top: `${((r.y + r.h / 2) / result.h) * 100}%`,
                    }}
                    onClick={() => {
                      s.select(r.id)
                      document.getElementById(`roznica-${r.id}`)?.scrollIntoView({ block: 'center' })
                    }}
                  >
                    {r.id}
                  </button>
                ))}
              </div>
            </nav>
            <div className="findings">
              {result.regions.map((r) => (
                <Finding key={r.id} s={s} r={r} result={result} />
              ))}
            </div>
          </div>
        </main>
      ) : (
        <main className="empty">
          <h1>Czy gotowa strona wygląda tak jak projekt?</h1>
          <p className="lead">Dodaj projekt i zrzut strony. Dostaniesz listę miejsc, które się różnią.</p>
          <Drop s={s} slot="before" />
          <Drop s={s} slot="after" />
          <p>
            <button type="button" className="btn primary" onClick={s.loadExample}>
              Pokaż przykład
            </button>
          </p>
          <p className="muted">Obrazy zostają w Twojej przeglądarce.</p>
        </main>
      )}
    </div>
  )
}
