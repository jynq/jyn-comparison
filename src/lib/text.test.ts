import { describe, expect, it } from 'vitest'
import { differences, notes, percent } from './text'

describe('percent', () => {
  it('shows 100% only for a perfect match', () => {
    expect(percent(1)).toBe('100,0%')
    expect(percent(0.99999)).toBe('99,9%')
    expect(percent(0.9574)).toBe('95,7%')
    expect(percent(0)).toBe('0,0%')
  })
})

describe('differences', () => {
  it.each([
    [0, '0 różnic'],
    [1, '1 różnica'],
    [3, '3 różnice'],
    [5, '5 różnic'],
    [12, '12 różnic'],
    [22, '22 różnice'],
    [112, '112 różnic'],
  ])('%i', (n, expected) => expect(differences(n)).toBe(expected))
})

describe('notes', () => {
  const rect = { x: 0, y: 0, w: 1, h: 1 }
  const plain = { w: 1, h: 1, a: rect, b: rect, overlap: rect, ratio: 1, heightGap: 0, reduced: false }

  it('says nothing about matching images', () => expect(notes(plain, false)).toEqual([]))
  it('names the wider image', () => {
    expect(notes({ ...plain, ratio: 2 }, false)[0]).toMatch(/^Strona: obraz 2× szerszy/)
    expect(notes({ ...plain, ratio: 0.5 }, false)[0]).toMatch(/^Projekt: obraz 2× szerszy/)
  })
  it('explains the height gap, the reduction and JPG', () => {
    expect(notes({ ...plain, heightGap: 40, reduced: true }, true)).toHaveLength(3)
  })
})
