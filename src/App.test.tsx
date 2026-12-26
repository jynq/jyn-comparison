import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { setLanguage } from './hooks/useLanguage'
import type { Job, Result } from './lib/comparer'
import { makeCanvas, readPicture } from './lib/pictures'

const run = vi.hoisted(() => vi.fn())
vi.mock('./lib/comparer', () => ({ createComparer: () => ({ run, close: () => {} }) }))
vi.mock('./lib/pictures', async (original) => ({
  ...(await original<typeof import('./lib/pictures')>()),
  readPicture: vi.fn(),
}))

const rect = { x: 0, y: 0, width: 100, height: 80 }
const region = (id: number) => ({ id, x: 10 * id, y: 10, width: 8, height: 6, pixels: 40 })

function result(): Result {
  const canvas = makeCanvas(100, 80)
  return {
    before: canvas,
    after: canvas,
    mask: canvas,
    layout: {
      width: 100,
      height: 80,
      before: rect,
      after: rect,
      overlap: rect,
      ratio: 1,
      heightGap: 0,
      reduced: false,
    },
    regions: [region(1), region(2)],
    total: 2,
    score: 0.957,
  }
}

const file = (name: string, type = 'image/png') => new File(['x'], name, { type })
const lastJob = () => run.mock.lastCall![0] as Job

beforeEach(() => {
  setLanguage('pl')
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null)
  Element.prototype.scrollTo = vi.fn() as never
  Element.prototype.scrollIntoView = vi.fn()
  run.mockReset().mockImplementation(async () => result())
  vi.mocked(readPicture)
    .mockReset()
    .mockImplementation(async ({ name, type }) => {
      if (name.startsWith('broken')) throw new Error('unreadable')
      const canvas = makeCanvas(100, 80)
      return { name, source: canvas, width: 100, height: 80, lossy: type === 'image/jpeg', example: false }
    })
})

function pause() {
  let resolve = () => {}
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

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
    fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [file('broken.png')] } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie umiem otworzyć pliku broken.png')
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
    await waitFor(() => expect(lastJob()).toMatchObject({ shift: { x: 0, y: -24 } }))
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

  it('keeps both images when the second arrives before the first has loaded', async () => {
    const { promise, resolve } = pause()
    const load = vi.mocked(readPicture).getMockImplementation()!
    vi.mocked(readPicture).mockImplementationOnce(async (picture) => {
      await promise
      return load(picture)
    })
    render(<App />)
    fireEvent.paste(window, { clipboardData: { files: [file('a.png')] } })
    fireEvent.paste(window, { clipboardData: { files: [file('b.png')] } })
    resolve()
    await screen.findByText('2 różnice')
    expect(lastJob()).toMatchObject({ before: { name: 'a.png' }, after: { name: 'b.png' } })
  })

  it('forgets an image that is still loading when everything is cleared', async () => {
    const { promise, resolve } = pause()
    await compareTwo()
    const load = vi.mocked(readPicture).getMockImplementation()!
    const loaded = vi.fn()
    vi.mocked(readPicture).mockImplementationOnce(async (picture) => {
      await promise
      loaded()
      return load(picture)
    })
    fireEvent.paste(window, { clipboardData: { files: [file('late.png')] } })
    await userEvent.click(screen.getByRole('button', { name: 'Wyczyść' }))
    resolve()
    await waitFor(() => expect(loaded).toHaveBeenCalled())
    await new Promise((settled) => setTimeout(settled))
    expect(screen.queryByText('late.png')).not.toBeInTheDocument()
  })

  it('lets a negative shift be typed', async () => {
    await compareTwo()
    const field = screen.getByLabelText<HTMLInputElement>('w dół')
    await userEvent.click(field)
    await userEvent.keyboard('-24')
    expect(field).toHaveValue(-24)
    await waitFor(() => expect(lastJob()).toMatchObject({ shift: { x: 0, y: -24 } }))
  })

  it('drops the selection when a new comparison replaces the list', async () => {
    await compareTwo()
    await userEvent.click(screen.getByRole('button', { name: 'Różnica 2' }))
    fireEvent.change(screen.getByLabelText('Czułość'), { target: { value: '70' } })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Różnica 2' })).toHaveAttribute('aria-pressed', 'false'),
    )
  })

  it('switches the whole interface to English', async () => {
    await compareTwo()
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByText('2 differences')).toBeVisible()
    expect(screen.getByText('95.7%')).toBeVisible()
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toMatch(/^Before and after/)
  })
})
