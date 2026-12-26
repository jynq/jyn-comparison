import { describe, expect, it, vi } from 'vitest'
import { latestOnly } from './latest'

function setup() {
  const pending: { job: number; resolve: (result: string) => void }[] = []
  const work = vi.fn((job: number) => new Promise<string>((resolve) => pending.push({ job, resolve })))
  const done = vi.fn()
  const flush = () => new Promise((resolve) => setTimeout(resolve))
  return { queue: latestOnly(work, done), pending, work, done, flush }
}

describe('latestOnly', () => {
  it('delivers the result of a single job', async () => {
    const { queue, pending, done, flush } = setup()
    queue.push(1)
    pending[0].resolve('one')
    await flush()
    expect(done.mock.calls).toEqual([['one']])
  })

  it('skips the jobs in between and never shows an outdated result', async () => {
    const { queue, pending, work, done, flush } = setup()
    queue.push(1)
    queue.push(2)
    queue.push(3)
    pending[0].resolve('one')
    await flush()
    expect(work.mock.calls).toEqual([[1], [3]])
    expect(done).not.toHaveBeenCalled()
    pending[1].resolve('three')
    await flush()
    expect(done.mock.calls).toEqual([['three']])
  })

  it('drops everything after cancel but accepts new jobs', async () => {
    const { queue, pending, done, flush } = setup()
    queue.push(1)
    queue.push(2)
    queue.cancel()
    pending[0].resolve('one')
    await flush()
    expect(done).not.toHaveBeenCalled()
    queue.push(3)
    pending[1].resolve('three')
    await flush()
    expect(done.mock.calls).toEqual([['three']])
  })
})
