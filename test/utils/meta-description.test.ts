import { expect, it } from 'vitest'
import { metaDescription } from '../../app/utils/meta-description'

it('turns the description into plain text cut at a word', () => {
  expect(metaDescription('<p>Hola</p><ul><li><p>Ana &amp; Luis</p></li></ul>')).toBe('Hola Ana & Luis')
  expect(metaDescription('<p>Una pieza única de madera</p>', 14)).toBe('Una pieza…')
  expect(metaDescription('')).toBe('')
})
