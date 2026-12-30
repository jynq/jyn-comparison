import { useState } from 'react'
import styles from './App.module.scss'
import { Button } from './components/Button'
import { DifferenceList } from './components/DifferenceList'
import { Brand, LanguageSwitch, ThemeToggle } from './components/Header'
import { Rights } from './components/Rights'
import { Settings } from './components/Settings'
import { Slots } from './components/Slots'
import { Stage, type Focus } from './components/Stage'
import { Summary } from './components/Summary'
import { Toolbar, type View } from './components/Toolbar'
import { useComparison } from './hooks/useComparison'
import { useFileDrop } from './hooks/useFileDrop'
import { setLanguage, useLanguage } from './hooks/useLanguage'
import { usePictures } from './hooks/usePictures'
import { messages, type Language } from './i18n'
import { notes } from './i18n/format'
import { annotate, save } from './lib/annotate'

const NO_SHIFT = { x: 0, y: 0 }
const SENSITIVITY = 30
const LOSSY_SENSITIVITY = 5

export function App() {
  const { language, text } = useLanguage()
  const [shift, setShift] = useState(NO_SHIFT)
  const [chosenSensitivity, setChosenSensitivity] = useState<number | null>(null)
  const [view, setView] = useState<View>('slider')
  const [opacity, setOpacity] = useState(50)
  const [marks, setMarks] = useState(true)
  const [latestFocus, setLatestFocus] = useState<Focus | null>(null)
  const [downloadFailed, setDownloadFailed] = useState(false)

  const { pictures, unreadable, addFiles, showExample, clear } = usePictures(() => {
    setShift(NO_SHIFT)
    setDownloadFailed(false)
  })
  const { before, after } = pictures
  const lossy = Boolean(before?.lossy || after?.lossy)
  const sensitivity = chosenSensitivity ?? (lossy ? LOSSY_SENSITIVITY : SENSITIVITY)
  const { result, working, failed } = useComparison(pictures, shift, sensitivity)
  const focus = latestFocus && result?.regions.includes(latestFocus.region) ? latestFocus : null
  const overlapping = Boolean(result?.layout.overlap.width && result.layout.overlap.height)

  const startExample = (content = text.example) => {
    setChosenSensitivity(null)
    showExample(content)
  }

  const changeLanguage = (next: Language) => {
    setLanguage(next)
    if (before?.example) startExample(messages[next].example)
  }

  const download = async () => {
    if (!result) return
    setDownloadFailed(false)
    try {
      save(await annotate(result), text.downloadName)
    } catch {
      setDownloadFailed(true)
    }
  }

  const select = (id: number) => {
    const region = result?.regions.find((candidate) => candidate.id === id)
    if (region) setLatestFocus({ region })
  }

  const dragging = useFileDrop(addFiles)
  const message =
    (unreadable !== null && text.unreadable(unreadable)) ||
    (downloadFailed && text.downloadFailed) ||
    (failed && text.failed)
  const missing = before ? 'after' : after ? 'before' : null

  return (
    <div className={styles.app} data-ready={result ? '' : undefined}>
      <header className={styles.top}>
        <Brand />
        <div className={styles.preferences}>
          <LanguageSwitch onChange={changeLanguage} />
          <ThemeToggle />
        </div>
      </header>

      <div className={styles.slots}>
        <Slots
          pictures={pictures}
          dragging={dragging}
          onFiles={addFiles}
          onClear={() => {
            setChosenSensitivity(null)
            clear()
          }}
        />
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
              <Button primary onClick={() => startExample()}>
                {text.showExample}
              </Button>
            )}
            <p className={styles.privacy}>{text.privacy}</p>
            <Rights />
          </div>
        )}
      </main>

      {result && (
        <aside className={styles.panel} aria-label={text.list}>
          <Summary
            score={result.score}
            total={result.total}
            working={working}
            notes={[...(overlapping ? [text.caveat] : []), ...notes(result.layout, lossy, language)]}
          />
          <DifferenceList
            result={result}
            emptyText={overlapping ? text.noDifferences : text.noOverlap}
            selected={focus?.region.id ?? null}
            onSelect={select}
          />
          <Settings
            sensitivity={sensitivity}
            onSensitivity={setChosenSensitivity}
            shift={shift}
            onShift={setShift}
            onDownload={download}
          />
          <Rights />
        </aside>
      )}
    </div>
  )
}
