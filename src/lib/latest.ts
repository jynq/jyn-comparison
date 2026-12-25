export function latestOnly<Job, Result>(work: (job: Job) => Promise<Result>, done: (result: Result) => void) {
  let running = false
  let next: { job: Job } | null = null
  let current = 0

  const start = async (job: Job) => {
    running = true
    const ticket = ++current
    const result = await work(job)
    if (ticket === current && !next) done(result)
    running = false
    if (next) {
      const { job: waiting } = next
      next = null
      void start(waiting)
    }
  }

  return {
    push(job: Job) {
      if (running) next = { job }
      else void start(job)
    },
    cancel() {
      next = null
      current++
    },
  }
}
