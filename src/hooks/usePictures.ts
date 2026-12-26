import { useRef, useState } from 'react'
import type { Messages } from '../i18n'
import { loadExample } from '../lib/example'
import { slotsFor } from '../lib/intake'
import { readPicture, type Picture, type Pictures, type Slot } from '../lib/pictures'

const NONE: Pictures = { before: null, after: null }
const withoutExample = (picture: Picture | null) => (picture?.example ? null : picture)

export function usePictures(onReplace: () => void) {
  const [pictures, setPictures] = useState(NONE)
  const [unreadable, setUnreadable] = useState<string | null>(null)
  const latest = useRef(NONE)
  const loading = useRef(Promise.resolve())
  const generation = useRef(0)

  const show = (next: Pictures) => {
    latest.current = next
    setPictures(next)
    onReplace()
  }

  const enqueue = <Loaded>(load: () => Promise<Loaded>, apply: (loaded: Loaded) => void) => {
    const started = generation.current
    const isCurrent = () => started === generation.current
    loading.current = loading.current.then(async () => {
      if (!isCurrent()) return
      const loaded = await load()
      if (isCurrent()) apply(loaded)
    })
  }

  const addFiles = (files: File[], target: Slot | null) => {
    if (!files.length) return
    enqueue(
      async () => {
        const own = { before: withoutExample(latest.current.before), after: withoutExample(latest.current.after) }
        const slots = slotsFor(files.length, target, { before: Boolean(own.before), after: Boolean(own.after) })
        const outcomes = await Promise.allSettled(slots.map((_, index) => readPicture(files[index])))
        return { own, slots, outcomes }
      },
      ({ own, slots, outcomes }) => {
        const failed = outcomes.findIndex(({ status }) => status === 'rejected')
        setUnreadable(failed < 0 ? null : files[failed].name)
        const added: Partial<Pictures> = {}
        outcomes.forEach((outcome, index) => {
          if (outcome.status === 'fulfilled') added[slots[index]] = outcome.value
        })
        if (Object.keys(added).length) show({ ...own, ...added })
      },
    )
  }

  const showExample = (content: Messages['example']) => {
    generation.current++
    enqueue(
      () => loadExample(content),
      (example) => {
        setUnreadable(null)
        show(example)
      },
    )
  }

  const clear = () => {
    generation.current++
    setUnreadable(null)
    show(NONE)
  }

  return { pictures, unreadable, addFiles, showExample, clear }
}
