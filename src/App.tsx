import { useState } from 'react'
import styles from './App.module.scss'
import { Button } from './components/Button'
import { DifferenceList } from './components/DifferenceList'
import { Brand, ThemeToggle } from './components/Header'
import { Settings } from './components/Settings'
import { Slots } from './components/Slots'
import { Stage, type Focus } from './components/Stage'
import { Summary } from './components/Summary'
import { Toolbar } from './components/Toolbar'
import { useComparison } from './hooks/useComparison'
import { useFileDrop } from './hooks/useFileDrop'
import { annotate, save } from './lib/annotate'
import { loadExample } from './lib/example'
import { slotsFor } from './lib/intake'
import { readPicture, type Picture } from './lib/pictures'
import { notes, text, type Slot, type View } from './lib/text'

type Pictures = Record<Slot, Picture | null>
const NONE: Pictures = { before: null, after: null }
const SENSITIVITY = 30
const LOSSY_SENSITIVITY = 5

export function App() {
  const [pictures, setPictures] = useState(NONE)
  const [shift, setShift] = useState({ dx: 0, dy: 0 })
  const [chosenSensitivity, setChosenSensitivity] = useState<number | null>(null)
  const [view, setView] = useState<View>('slider')
  const [opacity, setOpacity] = useState(50)
  const [marks, setMarks] = useState(true)
  const [focus, setFocus] = useState<Focus | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { before, after } = pictures
  const lossy = Boolean(before?.lossy || after?.lossy)
  const sensitivity = chosenSensitivity ?? (lossy ? LOSSY_SENSITIVITY : SENSITIVITY)
  const { result, working, failed } = useComparison(before, after, { ...shift, sensitivity })

  const show = (change: (previous: Pictures) => Pictures) => {
    setPictures(change)
    setShift({ dx: 0, dy: 0 })
    setFocus(null)
  }

  const addFiles = async (files: File[], target: Slot | null) => {
    const own = (picture: Picture | null) => (picture?.example ? null : picture)
    const slots = slotsFor(files.length, target, { before: Boolean(own(before)), after: Boolean(own(after)) })
    if (!slots.length) return
    const loaded = await Promise.allSettled(slots.map((_, i) => readPicture(files[i])))
    const added: Partial<Pictures> = {}
    let unreadable: string | null = null
    loaded.forEach((outcome, i) => {
      if (outcome.status === 'fulfilled') added[slots[i]] = outcome.value
      else unreadable ??= text.unreadable(files[i].name)
    })
    setError(unreadable)
    if (Object.keys(added).length) show((old) => ({ before: own(old.before), after: own(old.after), ...added }))
  }

  const startExample = async () => {
    const [design, page] = await loadExample()
    setError(null)
    setChosenSensitivity(null)
    show(() => ({ before: design, after: page }))
  }

  const clear = () => {
    setError(null)
    setChosenSensitivity(null)
    show(() => NONE)
  }

  const download = async () => {
    if (!result) return
    try {
      save(await annotate(result), 'roznice.png')
    } catch {
      setError(text.downloadFailed)
    }
  }

  const dragging = useFileDrop(addFiles)
  const select = (id: number) => {
    const region = result?.regions.find((r) => r.id === id)
    if (region) setFocus({ region })
  }
  const message = error ?? (failed ? text.failed : null)
  const missing = before ? 'after' : after ? 'before' : null

  return (
    <div className={styles.app} data-ready={result ? '' : undefined}>
      <header className={styles.top}>
        <Brand />
        <ThemeToggle />
      </header>

      <div className={styles.slots}>
        <Slots pictures={pictures} dragging={dragging} onFiles={addFiles} onClear={clear} />
        {message && (
          <p className={styles.error} role="alert">
            {message}
          </p>
        )}
      </div>

      <main className={styles.main}>
        {result ? (
          <>
            <h1 className="visually-hidden">{text.title}</h1>
            <Toolbar
              view={view}
              onView={setView}
              opacity={opacity}
              onOpacity={setOpacity}
              marks={marks}
              onMarks={setMarks}
            />
            <Stage result={result} view={view} opacity={opacity} marks={marks} focus={focus} onSelect={select} />
          </>
        ) : (
          <div className={styles.empty}>
            <h1>{text.title}</h1>
            <p>{working ? text.working : missing ? text.waiting[missing] : text.intro}</p>
            {!missing && (
              <Button primary onClick={startExample}>
                {text.example}
              </Button>
            )}
            <p className={styles.privacy}>{text.privacy}</p>
          </div>
        )}
      </main>

      {result && (
        <aside className={styles.panel} aria-label={text.list}>
          <Summary
            score={result.score}
            total={result.total}
            working={working}
            overlapping={result.layout.overlap.w > 0 && result.layout.overlap.h > 0}
            notes={notes(result.layout, lossy)}
          />
          <DifferenceList result={result} selected={focus?.region.id ?? null} onSelect={select} />
          <Settings
            sensitivity={sensitivity}
            onSensitivity={(value) => {
              setFocus(null)
              setChosenSensitivity(value)
            }}
            shift={shift}
            onShift={(value) => {
              setFocus(null)
              setShift(value)
            }}
            onDownload={download}
          />
        </aside>
      )}
    </div>
  )
}
