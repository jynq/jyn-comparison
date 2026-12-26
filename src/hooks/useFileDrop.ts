import { useEffect, useEffectEvent, useState } from 'react'
import type { Slot } from '../lib/pictures'

export function useFileDrop(onFiles: (files: File[], target: Slot | null) => void) {
  const [dragging, setDragging] = useState(false)
  const receive = useEffectEvent(onFiles)

  useEffect(() => {
    const listeners = new AbortController()
    const { signal } = listeners
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files')

    window.addEventListener(
      'dragover',
      (event) => {
        if (!hasFiles(event)) return
        event.preventDefault()
        setDragging(true)
      },
      { signal },
    )
    window.addEventListener('dragleave', (event) => !event.relatedTarget && setDragging(false), { signal })
    window.addEventListener(
      'drop',
      (event) => {
        if (!hasFiles(event)) return
        event.preventDefault()
        setDragging(false)
        const slot =
          event.target instanceof Element ? event.target.closest<HTMLElement>('[data-slot]')?.dataset.slot : undefined
        receive([...event.dataTransfer!.files], (slot as Slot | undefined) ?? null)
      },
      { signal },
    )
    window.addEventListener(
      'paste',
      (event) => {
        const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith('image/'))
        if (files.length) receive(files, null)
      },
      { signal },
    )
    return () => listeners.abort()
  }, [])

  return dragging
}
