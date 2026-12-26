import { useId } from 'react'
import { useLanguage } from '../hooks/useLanguage'
import { Range } from './Range'
import styles from './Toolbar.module.scss'

export type View = 'slider' | 'overlay' | 'map'

const VIEWS: View[] = ['slider', 'overlay', 'map']

export function Toolbar(props: {
  view: View
  onView: (view: View) => void
  opacity: number
  onOpacity: (value: number) => void
  marks: boolean
  onMarks: (value: boolean) => void
}) {
  const { text } = useLanguage()
  const name = useId()
  return (
    <div className={styles.toolbar}>
      <fieldset className={styles.views}>
        <legend className="visually-hidden">{text.view}</legend>
        {VIEWS.map((view) => (
          <label key={view}>
            <input type="radio" name={name} checked={props.view === view} onChange={() => props.onView(view)} />
            <span>{text.views[view]}</span>
          </label>
        ))}
      </fieldset>
      <label className={styles.marks}>
        <input type="checkbox" checked={props.marks} onChange={(event) => props.onMarks(event.target.checked)} />
        {text.marks}
      </label>
      {props.view === 'overlay' && (
        <Range label={text.opacity} ends={text.opacityEnds} value={props.opacity} onChange={props.onOpacity} />
      )}
    </div>
  )
}
