import { useLanguage } from '../hooks/useLanguage'
import { percent } from '../i18n/format'
import styles from './Summary.module.scss'

export function Summary(props: { score: number; total: number; working: boolean; notes: string[] }) {
  const { language, text } = useLanguage()
  return (
    <section>
      <div className={styles.result} role="status" aria-busy={props.working}>
        <p className={styles.score}>
          {percent(props.score, language)} <small>{text.score}</small>
        </p>
        <p>{props.working ? text.working : text.differences(props.total)}</p>
      </div>
      {props.notes.map((note) => (
        <p key={note} className={styles.note}>
          {note}
        </p>
      ))}
    </section>
  )
}
