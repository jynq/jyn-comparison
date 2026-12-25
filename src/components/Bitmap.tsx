import { useEffect, useRef, type CSSProperties } from 'react'
import type { Rect } from '../engine/compare'

export function Bitmap(props: { source: HTMLCanvasElement; area?: Rect; className?: string; style?: CSSProperties }) {
  const { source } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const { x, y, w, h } = props.area ?? { x: 0, y: 0, w: source.width, h: source.height }

  useEffect(() => {
    const target = canvas.current!
    target.width = w
    target.height = h
    target.getContext('2d')?.drawImage(source, x, y, w, h, 0, 0, w, h)
  }, [source, x, y, w, h])

  return <canvas ref={canvas} className={props.className} style={props.style} aria-hidden />
}
