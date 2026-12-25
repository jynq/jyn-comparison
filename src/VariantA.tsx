import {
  Brand,
  CAVEAT,
  countLabel,
  Download,
  Drop,
  Marks,
  Opacity,
  percent,
  place,
  Sensitivity,
  Shift,
  size,
  Stage,
  ThemeToggle,
  ViewPicker,
  type Session,
} from './parts'

export function VariantA({ s }: { s: Session }) {
  return (
    <div className="va">
      <header>
        <Brand />
        <h1>Przed i po</h1>
        {s.result && <ViewPicker s={s} />}
        <div className="push">
          {s.result && (
            <button type="button" className="btn" onClick={s.reset}>
              Nowe porównanie
            </button>
          )}
          <ThemeToggle />
        </div>
      </header>
      {s.result ? (
        <>
          <Stage s={s} result={s.result} />
          <section className="status">
            <div>
              <p className="score">{percent(s.result.score)}</p>
              <p>zgodności, {countLabel(s.result.regions.length)}</p>
            </div>
            <p className="muted note">
              {CAVEAT} {s.result.notes.join(' ')}
            </p>
            <div className="controls">
              <Sensitivity s={s} />
              {s.view === 'overlay' && <Opacity s={s} />}
              <Shift s={s} />
              <Marks s={s} />
              <Download result={s.result} />
            </div>
          </section>
          <ol className="rows">
            {s.result.regions.map((r) => (
              <li key={r.id} data-on={s.selected === r.id || undefined}>
                <b className="num">{r.id}</b>
                <span>{place(r)}</span>
                <span className="muted">{size(r)}</span>
                <button type="button" className="btn" onClick={() => s.select(r.id)}>
                  Pokaż
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <main className="empty">
          <h2>Czy gotowa strona wygląda tak jak projekt?</h2>
          <div className="pair">
            <Drop s={s} slot="before" />
            <Drop s={s} slot="after" />
          </div>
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
