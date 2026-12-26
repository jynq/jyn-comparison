import type { Slot } from './pictures'

export function slotsFor(fileCount: number, target: Slot | null, filled: Record<Slot, boolean>): Slot[] {
  if (fileCount === 0) return []
  if (fileCount > 1) return ['before', 'after']
  return [target ?? (filled.before ? 'after' : 'before')]
}
