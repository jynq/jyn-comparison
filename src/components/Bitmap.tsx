import { useEffect, useRef, type CSSProperties } from 'react'
import type { Rect, Size } from '../engine/compare'

export function Bitmap(props: {
  source: HTMLCanvasElement
  area?: Rect
  maxSize?: Size
  className?: string
  style?: CSSProperties
}) {
  const { source, maxSize } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const { x, y, width, height } = props.area ?? { x: 0, y: 0, width: source.width, height: source.height }
  const scale = maxSize ? Math.min(1, maxSize.width / width, maxSize.height / height) : 1

  useEffect(() => {
    const target = canvas.current!
    target.width = Math.max(1, Math.round(width * scale))
    target.height = Math.max(1, Math.round(height * scale))
    const context = target.getContext('2d')
    if (!context) return
    context.imageSmoothingQuality = 'high'
    context.drawImage(source, x, y, width, height, 0, 0, target.width, target.height)
  }, [source, x, y, width, height, scale])

  return <canvas ref={canvas} className={props.className} style={props.style} aria-hidden />
}
