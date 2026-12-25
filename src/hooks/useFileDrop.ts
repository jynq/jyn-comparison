import { useEffect, useEffectEvent, useState } from 'react'
import type { Slot } from '../lib/text'

export function useFileDrop(onFiles: (files: File[], target: Slot | null) => void) {
  const [dragging, setDragging] = useState(false)
  const receive = useEffectEvent(onFiles)

  useEffect(() => {
    const listeners = new AbortController()
    const { signal } = listeners
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files')

    window.addEventListener(
      'dragover',
      (e) => {
        if (!hasFiles(e)) return
        e.preventDefault()
        setDragging(true)
      },
      { signal },
    )
    window.addEventListener('dragleave', (e) => !e.relatedTarget && setDragging(false), { signal })
    window.addEventListener(
      'drop',
      (e) => {
        if (!hasFiles(e)) return
        e.preventDefault()
        setDragging(false)
        const slot = (e.target as Element).closest<HTMLElement>('[data-slot]')?.dataset.slot
        receive([...e.dataTransfer!.files], (slot as Slot | undefined) ?? null)
      },
      { signal },
    )
    window.addEventListener(
      'paste',
      (e) => {
        const files = [...(e.clipboardData?.files ?? [])].filter((file) => file.type.startsWith('image/'))
        if (files.length) receive(files, null)
      },
      { signal },
    )
    return () => listeners.abort()
  }, [])

  return dragging
}
