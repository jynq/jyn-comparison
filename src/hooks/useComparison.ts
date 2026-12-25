import { useEffect, useMemo, useRef, useState } from 'react'
import { createComparer, type Job, type Result } from '../lib/comparer'
import { latestOnly } from '../lib/latest'
import type { Picture } from '../lib/pictures'

type Settings = { dx: number; dy: number; sensitivity: number }
type Outcome = { job: Job; result: Result | null }

export function useComparison(before: Picture | null, after: Picture | null, { dx, dy, sensitivity }: Settings) {
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const queue = useRef<ReturnType<typeof latestOnly<Job, Outcome>> | null>(null)
  const job = useMemo(
    () => (before && after ? { before, after, dx, dy, sensitivity } : null),
    [before, after, dx, dy, sensitivity],
  )

  useEffect(() => {
    const comparer = createComparer()
    const jobs = latestOnly<Job, Outcome>(async (next) => {
      const result = await comparer.run(next).catch(() => null)
      return { job: next, result }
    }, setOutcome)
    queue.current = jobs
    return () => {
      jobs.cancel()
      comparer.close()
    }
  }, [])

  useEffect(() => {
    if (job) queue.current?.push(job)
    else queue.current?.cancel()
  }, [job])

  const working = job !== null && outcome?.job !== job
  const samePictures = job && outcome?.job.before === job.before && outcome.job.after === job.after
  return {
    result: samePictures ? outcome.result : null,
    working,
    failed: Boolean(samePictures) && !working && outcome?.result === null,
  }
}
