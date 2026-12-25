export type Picture = {
  name: string
  source: HTMLCanvasElement | ImageBitmap
  width: number
  height: number
  lossy: boolean
  example: boolean
}

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export async function readPicture(file: File): Promise<Picture> {
  const source = await createImageBitmap(file)
  const { width, height } = source
  return { name: file.name, source, width, height, lossy: file.type === 'image/jpeg', example: false }
}
