import {
  around,
  Bitmap,
  Brand,
  CAVEAT,
  countLabel,
  Download,
  Drop,
  Marks,
  Opacity,
  percent,
  Sensitivity,
  Shift,
  size,
  Stage,
  ThemeToggle,
  ViewPicker,
  type Session,
} from './parts'

export function VariantB({ s }: { s: Session }) {
  const result = s.result
  return (
    <div className="vb">
      <aside>
        <div className="top">
          <Brand />
          <ThemeToggle />
        </div>
        <div className="pair">
          <Drop s={s} slot="before" />
          <Drop s={s} slot="after" />
        </div>
        {result ? (
          <>
            <div className="sum">
              <p className="score">{percent(result.score)}</p>
              <p>{countLabel(result.regions.length)}</p>
            </div>
            <p className="muted small">{CAVEAT}</p>
            <ol className="thumbs">
              {result.regions.map((r) => (
                <li key={r.id}>
                  <button type="button" aria-pressed={s.selected === r.id} onClick={() => s.select(r.id)}>
                    <Bitmap source={result.b} region={around(r, result, 16)} />
                    <span>
                      <b className="num">{r.id}</b> {size(r)}
                      <small>
                        x {r.x}, y {r.y}
                      </small>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="foot">
              <Sensitivity s={s} />
              <Shift s={s} />
              <Download result={result} />
            </div>
          </>
        ) : (
          <p className="muted small">Obrazy zostają w Twojej przeglądarce.</p>
        )}
      </aside>
      <main>
        {result ? (
          <>
            <div className="bar">
              <ViewPicker s={s} />
              {s.view === 'overlay' && <Opacity s={s} />}
              <Marks s={s} />
            </div>
            <Stage s={s} result={result} />
            {result.notes.length > 0 && <p className="muted small">{result.notes.join(' ')}</p>}
          </>
        ) : (
          <div className="empty">
            <h1>Czy gotowa strona wygląda tak jak projekt?</h1>
            <p>Dodaj dwa obrazy w panelu obok albo zobacz, jak to działa.</p>
            <button type="button" className="btn primary" onClick={s.loadExample}>
              Pokaż przykład
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
