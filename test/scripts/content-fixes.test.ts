import { describe, expect, it } from 'vitest'
import { fixDescription, fixName, fixTitle } from '../../scripts/lib/content-fixes'

describe('content fixes', () => {
  it('tidies spacing and punctuation in descriptions', () => {
    expect(fixDescription('x', '<p>¿ Quieres ser mi Madrina ? </p><p></p><p>-Huesito , nombre ,fecha  y laser .</p>'))
      .toBe('<p>¿Quieres ser mi Madrina?</p><p>- Huesito, nombre, fecha y láser.</p>')
  })

  it('ends list items with a full stop', () => {
    expect(fixDescription('x', '<ul><li><p>Uno</p></li><li><p>Dos.</p></li></ul><p>- Tres</p><p>- Cuatro:</p><p>Título</p>'))
      .toBe('<ul><li><p>Uno.</p></li><li><p>Dos.</p></li></ul><p>- Tres.</p><p>- Cuatro:</p><p>Título</p>')
  })

  it('applies the fixes of each product', () => {
    expect(fixDescription('manualidad-de-san-valentin-gnomos', '<li><p>Set de 6 botes de pintura acrílica (colores: negro, rojo, rosa, blanco, verde y cola).</p></li>'))
      .toBe('<li><p>Set de 6 botes: pintura acrílica (negro, rojo, rosa, blanco y verde) y cola.</p></li>')
    expect(fixTitle('llavero', 'Llavero Metracrilato ')).toBe('Llavero de metacrilato')
    expect(fixName('Regalos Especiales')).toBe('Regalos especiales')
  })

  it('fixes names without touching correct words', () => {
    expect(fixName(' Puzzle  Madrina ')).toBe('Puzle Madrina')
    expect(fixName('Tote Bag Hellinera')).toBe('Tote Bag Hellinera')
  })
})
