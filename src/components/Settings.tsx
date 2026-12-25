import { text } from '../lib/text'
import { Button } from './Button'
import { Range } from './Range'
import styles from './Settings.module.scss'

type Shift = { dx: number; dy: number }

function Offset(props: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      {props.label}
      <input
        type="number"
        step={1}
        value={props.value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => props.onChange(Math.round(e.target.valueAsNumber) || 0)}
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
        <Offset label={text.right} value={shift.dx} onChange={(dx) => onShift({ ...shift, dx })} />
        <Offset label={text.down} value={shift.dy} onChange={(dy) => onShift({ ...shift, dy })} />
      </fieldset>
      <Button primary onClick={props.onDownload}>
        {text.download}
      </Button>
    </div>
  )
}
