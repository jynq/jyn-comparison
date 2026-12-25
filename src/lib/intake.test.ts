import { describe, expect, it } from 'vitest'
import { slotsFor } from './intake'

describe('slotsFor', () => {
  it('fills the design first, then the page', () => {
    expect(slotsFor(1, null, { before: false, after: false })).toEqual(['before'])
    expect(slotsFor(1, null, { before: true, after: false })).toEqual(['after'])
    expect(slotsFor(1, null, { before: false, after: true })).toEqual(['before'])
  })
  it('replaces the page when both are there', () => {
    expect(slotsFor(1, null, { before: true, after: true })).toEqual(['after'])
  })
  it('respects the slot under the cursor', () => {
    expect(slotsFor(1, 'before', { before: true, after: false })).toEqual(['before'])
  })
  it('puts two files in both slots', () => {
    expect(slotsFor(3, 'after', { before: true, after: true })).toEqual(['before', 'after'])
  })
  it('does nothing without files', () => {
    expect(slotsFor(0, null, { before: false, after: false })).toEqual([])
  })
})
