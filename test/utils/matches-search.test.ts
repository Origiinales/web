import { describe, expect, it } from 'vitest'
import { matchesSearch } from '../../app/utils/matches-search'

describe('matchesSearch', () => {
  it.each([
    ['Pack de cumpleaños', 'cumpleanos'],
    ['Pack de cumpleaños', 'CUMPLEAÑOS'],
    ['Camisetas de Hellín', 'hellin'],
    ['Camisetas de Hellin', 'hellín'],
    ['Llavero de madera', ' llavero '],
  ])('finds "%s" with "%s"', (text, query) => {
    expect(matchesSearch(text, query)).toBe(true)
  })
  it('does not find other words', () => {
    expect(matchesSearch('Llavero de madera', 'taza')).toBe(false)
  })
})
