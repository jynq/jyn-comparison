import type { ReactNode } from 'react'
import styles from './Button.module.scss'

export function Button(props: { primary?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className={`${styles.button} ${props.primary ? styles.primary : ''}`}
      onClick={() => props.onClick()}
    >
      {props.children}
    </button>
  )
}
