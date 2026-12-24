import { describe, expect, it } from 'vitest'
import { mapContentfulCategory, mapContentfulProduct } from '../../scripts/lib/contentful-map'

const asset = (url: string) => ({ fields: { file: { url } } })
const richText = (text: string) => ({
  nodeType: 'document',
  data: {},
  content: [{ nodeType: 'paragraph', data: {}, content: [{ nodeType: 'text', value: text, marks: [], data: {} }] }],
})
const entry = (fields: Record<string, unknown> = {}) => ({
  sys: { id: 'x' },
  fields: { titulo: 'T', slug: 's', precio: 1, ...fields },
})

describe('mapContentfulProduct', () => {
  it.each([[12.9, 1290], [0.29, 29], [19.99, 1999], [2, 200]])('converts %s € to %s cents', (precio, cents) => {
    expect(mapContentfulProduct(entry({ precio })).product.priceCents).toBe(cents)
  })
  it('keeps the main image first, then the gallery', () => {
    expect(mapContentfulProduct(entry({ imagen_principal: asset('//a.jpg'), galeria_imagenes: [asset('//b.jpg')] })).imageUrls).toEqual(['https://a.jpg', 'https://b.jpg'])
  })
  it('renders rich text to HTML and defaults the quantities', () => {
    const r = mapContentfulProduct(entry({ descripcion: richText('Hola') }))
    expect(r.product.descriptionHtml).toBe('<p>Hola</p>')
    expect(r.product).toMatchObject({ minQuantity: 1, maxQuantity: null })
  })
  it('sanitizes the rendered description', () => {
    const text = { nodeType: 'text', value: 'x', marks: [], data: {} }
    const link = { nodeType: 'hyperlink', data: { uri: 'javascript:alert(1)' }, content: [text] }
    const descripcion = { nodeType: 'document', data: {}, content: [{ nodeType: 'paragraph', data: {}, content: [link] }] }
    expect(mapContentfulProduct(entry({ descripcion })).product.descriptionHtml).not.toContain('javascript:')
  })
  it('returns a null category when the product has none', () => {
    expect(mapContentfulProduct(entry()).categorySlug).toBeNull()
  })
  it('adds the accent to Hellín in titles and category names', () => {
    expect(mapContentfulProduct(entry({ titulo: 'Mochila de Hellin' })).product.title).toBe('Mochila de Hellín')
    expect(mapContentfulProduct(entry({ titulo: 'Tote Bag Hellinera' })).product.title).toBe('Tote Bag Hellinera')
    expect(mapContentfulCategory({ sys: { id: 'c' }, fields: { nombre: 'Hellin', slug: 'hellin' } })).toEqual({ name: 'Hellín', slug: 'hellin' })
  })

  it('removes the leftover AI text from the Puzle Padrino description', () => {
    const node = (nodeType: string, value: string) => ({ nodeType, data: {}, content: [{ nodeType: 'text', value, marks: [], data: {} }] })
    const descripcion = { nodeType: 'document', data: {}, content: [
      node('paragraph', 'Aquí tienes las opciones de descripción para el puzzle.'),
      node('heading-3', 'Opción 1: Enfoque "El Mensaje Sorpresa" (Emocional)'),
      node('paragraph', 'Título: Una pregunta inolvidable'),
      node('paragraph', 'Hay noticias que no se pueden dar de cualquier manera.'),
    ] }
    expect(mapContentfulProduct(entry({ slug: 'puzle-padrino', descripcion })).product.descriptionHtml)
      .toBe('<p>Una pregunta inolvidable</p><p>Hay noticias que no se pueden dar de cualquier manera.</p>')
  })

  it('replaces the default Contentful slug with one from the title', () => {
    expect(mapContentfulProduct(entry({ titulo: 'Marca  Silla Comunión ', slug: 'untitled-entry-2026-02-22-at-07-20-51' })).product.slug).toBe('marca-silla-comunion')
  })

  it('adds the customization hint by Contentful slug', () => {
    expect(mapContentfulProduct(entry({ slug: 'cono-de-arroz' })).product.customizationHint).toMatch(/fecha de la boda/)
    expect(mapContentfulProduct(entry()).product.customizationHint).toBeNull()
  })

  it('returns the category slug when present', () => {
    expect(mapContentfulProduct(entry({ categoria: { fields: { slug: 'velas' } } })).categorySlug).toBe('velas')
  })
})

describe('mapContentfulCategory', () => {
  it('maps name and slug', () => {
    expect(mapContentfulCategory({ sys: { id: 'c' }, fields: { nombre: 'Velas', slug: 'velas' } })).toEqual({ name: 'Velas', slug: 'velas' })
  })
})
