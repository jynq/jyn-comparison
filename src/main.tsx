// PROTOTYPE, throwaway. Three layouts of the comparison page, switchable via ?variant=A|B|C.
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { example } from './example'
import { compare, readFile, type Picture, type Result } from './images'
import type { Session, View } from './parts'
import './style.scss'
import { Switcher } from './Switcher'
import { VariantA } from './VariantA'
import { VariantB } from './VariantB'
import { VariantC } from './VariantC'

const NAMES = { A: 'Stół', B: 'Inspektor', C: 'Raport' }
const KEYS = Object.keys(NAMES)

function App() {
  const [variant, setVariant] = useState(() => {
    const v = new URLSearchParams(location.search).get('variant') ?? 'A'
    return KEYS.includes(v) ? v : 'A'
  })
  const [before, setBefore] = useState<Picture | null>(null)
  const [after, setAfter] = useState<Picture | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<View>('slider')
  const [marks, setMarks] = useState(true)
  const [opacity, setOpacity] = useState(50)
  const [sensitivity, setSensitivity] = useState(30)
  const [[dx, dy], setShift] = useState([0, 0])
  const [selected, select] = useState<number | null>(null)
  const slots = useRef({ before, after })
  slots.current = { before, after }

  useEffect(() => {
    if (!before || !after) return setResult(null)
    const t = setTimeout(() => setResult(compare(before, after, sensitivity, dx, dy)), 40)
    return () => clearTimeout(t)
  }, [before, after, sensitivity, dx, dy])

  const load = (slot: 'before' | 'after', file: File) => {
    select(null)
    readFile(file).then(
      (p) => {
        setError(null)
        ;(slot === 'before' ? setBefore : setAfter)(p)
      },
      () => setError(`Nie umiem otworzyć pliku ${file.name}. Spróbuj z PNG, JPG albo WebP.`),
    )
  }

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      if (file) load(slots.current.before ? 'after' : 'before', file)
    }
    addEventListener('paste', onPaste)
    return () => removeEventListener('paste', onPaste)
  }, [])

  const s: Session = {
    before,
    after,
    result,
    error,
    view,
    setView,
    marks,
    setMarks,
    opacity,
    setOpacity,
    sensitivity,
    setSensitivity: (n) => {
      select(null)
      setSensitivity(n)
    },
    dx,
    dy,
    setShift: (x, y) => {
      select(null)
      setShift([x, y])
    },
    selected,
    select,
    load,
    loadExample: () => example().then(([a, b]) => (setBefore(a), setAfter(b))),
    reset: () => {
      setBefore(null)
      setAfter(null)
      select(null)
      setShift([0, 0])
    },
  }
  const View = { A: VariantA, B: VariantB, C: VariantC }[variant]!
  return (
    <>
      <View s={s} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {import.meta.env.MODE !== 'production' && (
        <Switcher
          keys={KEYS}
          names={NAMES}
          current={variant}
          go={(k) => {
            try {
              history.replaceState(null, '', `?variant=${k}`)
            } catch {}
            setVariant(k)
          }}
        />
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
