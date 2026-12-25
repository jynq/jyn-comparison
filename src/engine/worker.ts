import { compare, type Pixels } from './compare'

export type Request = { pixels: Pixels | null; sensitivity: number }
export type Response = { ok: true; result: ReturnType<typeof compare> } | { ok: false }

const scope = self as unknown as {
  onmessage: (e: MessageEvent<Request>) => void
  postMessage: (message: Response, transfer?: Transferable[]) => void
}
let pixels: Pixels | null = null

scope.onmessage = ({ data }) => {
  pixels = data.pixels ?? pixels
  try {
    if (!pixels) throw new Error('No images to compare')
    const result = compare(pixels, data.sensitivity)
    scope.postMessage({ ok: true, result }, [result.mask.buffer])
  } catch {
    scope.postMessage({ ok: false })
  }
}
