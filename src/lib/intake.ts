import type { Slot } from './text'

export function slotsFor(files: number, target: Slot | null, filled: Record<Slot, boolean>): Slot[] {
  if (files === 0) return []
  if (files > 1) return ['before', 'after']
  return [target ?? (filled.before ? 'after' : 'before')]
}
