import { useState } from 'react'
import { useLanguage } from '../hooks/useLanguage'
import type { Shift } from '../lib/layout'
import { Button } from './Button'
import { Range } from './Range'
import styles from './Settings.module.scss'

function Offset(props: { label: string; value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label>
      {props.label}
      <input
        type="number"
        step={1}
        value={draft ?? props.value}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          setDraft(event.target.value)
          props.onChange(Math.round(event.target.valueAsNumber) || 0)
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}

export function Settings(props: {
  sensitivity: number
  onSensitivity: (value: number) => void
  shift: Shift
  onShift: (shift: Shift) => void
  onDownload: () => void
}) {
  const { text } = useLanguage()
  const { shift, onShift } = props
  return (
    <div className={styles.settings}>
      <Range
        label={text.sensitivity}
        ends={text.sensitivityEnds}
        value={props.sensitivity}
        onChange={props.onSensitivity}
      />
      <fieldset className={styles.shift}>
        <legend>{text.shift}</legend>
        <Offset label={text.right} value={shift.x} onChange={(x) => onShift({ ...shift, x })} />
        <Offset label={text.down} value={shift.y} onChange={(y) => onShift({ ...shift, y })} />
      </fieldset>
      <Button primary onClick={props.onDownload}>
        {text.download}
      </Button>
    </div>
  )
}
