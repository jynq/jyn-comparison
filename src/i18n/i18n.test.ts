import { describe, expect, it } from 'vitest'
import { chooseLanguage, messages } from '.'
import { notes, percent } from './format'

describe('chooseLanguage', () => {
  it('prefers the saved language', () => expect(chooseLanguage('en', ['pl-PL'])).toBe('en'))
  it('follows the browser', () => expect(chooseLanguage(null, ['de-DE', 'pl-PL', 'en-GB'])).toBe('pl'))
  it('falls back to English', () => expect(chooseLanguage('xx', ['de-DE'])).toBe('en'))
})

describe('percent', () => {
  it('shows 100% only for a perfect match', () => {
    expect(percent(1, 'pl')).toBe('100,0%')
    expect(percent(0.99999, 'pl')).toBe('99,9%')
    expect(percent(0.9574, 'pl')).toBe('95,7%')
    expect(percent(0, 'pl')).toBe('0,0%')
    expect(percent(0.9574, 'en')).toBe('95.7%')
  })
})

describe('differences', () => {
  it.each([
    [0, '0 różnic', '0 differences'],
    [1, '1 różnica', '1 difference'],
    [3, '3 różnice', '3 differences'],
    [5, '5 różnic', '5 differences'],
    [12, '12 różnic', '12 differences'],
    [21, '21 różnic', '21 differences'],
    [22, '22 różnice', '22 differences'],
    [112, '112 różnic', '112 differences'],
  ])('%i', (count, polish, english) => {
    expect(messages.pl.differences(count)).toBe(polish)
    expect(messages.en.differences(count)).toBe(english)
  })
})

describe('notes', () => {
  const rect = { x: 0, y: 0, width: 1, height: 1 }
  const plain = {
    width: 1,
    height: 1,
    before: rect,
    after: rect,
    overlap: rect,
    ratio: 1,
    heightGap: 0,
    reduced: false,
  }

  it('says nothing about matching images', () => expect(notes(plain, false, 'pl')).toEqual([]))
  it('names the wider image', () => {
    expect(notes({ ...plain, ratio: 2 }, false, 'pl')[0]).toMatch(/^Strona: obraz 2× szerszy/)
    expect(notes({ ...plain, ratio: 1 / 1.5 }, false, 'pl')[0]).toMatch(/^Projekt: obraz 1,5× szerszy/)
    expect(notes({ ...plain, ratio: 1.5 }, false, 'en')[0]).toMatch(/^Page: image 1.5× wider/)
  })
  it('does not call an image 1× wider', () => {
    expect(notes({ ...plain, ratio: 1201 / 1200 }, false, 'pl')[0]).toMatch(/^Strona: obraz minimalnie szerszy/)
  })
  it('explains the height gap, the reduction and JPG', () => {
    expect(notes({ ...plain, heightGap: 40, reduced: true }, true, 'en')).toHaveLength(3)
  })
})
