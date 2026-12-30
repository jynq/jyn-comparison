import { version } from '../../package.json'
import { useLanguage } from '../hooks/useLanguage'
import styles from './Rights.module.scss'

const YEAR = new Date().getFullYear()

export function Rights() {
  const { text } = useLanguage()
  return (
    <p className={styles.rights}>
      © {YEAR} Łukasz Filip Jyn. {text.rights} v{version}
    </p>
  )
}
