import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import type { Job, Result } from './lib/comparer'
import { makeCanvas, readPicture } from './lib/pictures'

const run = vi.hoisted(() => vi.fn())
vi.mock('./lib/comparer', () => ({ createComparer: () => ({ run, close: () => {} }) }))
vi.mock('./lib/pictures', async (original) => ({
  ...(await original<typeof import('./lib/pictures')>()),
  readPicture: vi.fn(),
}))

const rect = { x: 0, y: 0, w: 100, h: 80 }
const region = (id: number) => ({ id, x: 10 * id, y: 10, w: 8, h: 6, pixels: 40 })

function result(): Result {
  const canvas = makeCanvas(100, 80)
  return {
    before: canvas,
    after: canvas,
    mask: canvas,
    layout: { w: 100, h: 80, a: rect, b: rect, overlap: rect, ratio: 1, heightGap: 0, reduced: false },
    regions: [region(1), region(2)],
    total: 2,
    score: 0.957,
  }
}

const file = (name: string, type = 'image/png') => new File(['x'], name, { type })
const lastJob = () => run.mock.lastCall![0] as Job

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null)
  Element.prototype.scrollTo = vi.fn() as never
  Element.prototype.scrollIntoView = vi.fn()
  run.mockReset().mockImplementation(async () => result())
  vi.mocked(readPicture)
    .mockReset()
    .mockImplementation(async ({ name, type }) => {
      if (name.startsWith('zly')) throw new Error('unreadable')
      const canvas = makeCanvas(100, 80)
      return { name, source: canvas, width: 100, height: 80, lossy: type === 'image/jpeg', example: false }
    })
})

async function compareTwo(type?: string) {
  render(<App />)
  await userEvent.upload(screen.getByLabelText(/Projekt/), file('a.png', type))
  expect(await screen.findByText(/Jeszcze zrzut strony/)).toBeVisible()
  await userEvent.upload(screen.getByLabelText(/^Strona/), file('b.png'))
  await screen.findByText('2 różnice')
}

describe('App', () => {
  it('compares two uploaded images and lists the differences', async () => {
    await compareTwo()
    expect(screen.getByText('95,7%')).toBeVisible()
    expect(screen.getByText('x 10, y 10')).toBeVisible()
    expect(lastJob()).toMatchObject({ before: { name: 'a.png' }, after: { name: 'b.png' }, sensitivity: 30 })
  })

  it('selects the same difference on the list and on the image', async () => {
    await compareTwo()
    await userEvent.click(screen.getByRole('button', { name: /x 20, y 10/ }))
    expect(screen.getByRole('button', { name: 'Różnica 2' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('accepts images from the clipboard', async () => {
    render(<App />)
    fireEvent.paste(window, { clipboardData: { files: [file('a.png')] } })
    await screen.findByText('a.png')
    fireEvent.paste(window, { clipboardData: { files: [file('b.png')] } })
    await screen.findByText('2 różnice')
  })

  it('accepts two dropped images at once', async () => {
    render(<App />)
    fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [file('a.png'), file('b.png')] } })
    await screen.findByText('2 różnice')
    expect(lastJob()).toMatchObject({ before: { name: 'a.png' }, after: { name: 'b.png' } })
  })

  it('explains an unreadable file and keeps the other images', async () => {
    await compareTwo()
    fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [file('zly.png')] } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie umiem otworzyć pliku zly.png')
    expect(screen.getByText('2 różnice')).toBeVisible()
  })

  it('starts lower for JPG until the sensitivity is changed by hand', async () => {
    await compareTwo('image/jpeg')
    expect(lastJob().sensitivity).toBe(5)
    expect(screen.getByText(/JPG dodaje własny szum/)).toBeVisible()
    fireEvent.change(screen.getByLabelText('Czułość'), { target: { value: '70' } })
    await waitFor(() => expect(lastJob().sensitivity).toBe(70))
  })

  it('passes the manual shift to the comparison', async () => {
    await compareTwo()
    fireEvent.change(screen.getByLabelText('w dół'), { target: { value: '-24' } })
    await waitFor(() => expect(lastJob()).toMatchObject({ dx: 0, dy: -24 }))
  })

  it('reports a failed comparison', async () => {
    run.mockRejectedValue(new Error('too large'))
    render(<App />)
    fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [file('a.png'), file('b.png')] } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się porównać')
  })

  it('goes back to the start after clearing', async () => {
    await compareTwo()
    await userEvent.click(screen.getByRole('button', { name: 'Wyczyść' }))
    expect(screen.getByRole('button', { name: 'Pokaż przykład' })).toBeVisible()
    expect(screen.queryByText('2 różnice')).not.toBeInTheDocument()
  })
})
