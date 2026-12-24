import { documentToHtmlString } from '@contentful/rich-text-html-renderer'
import { slugify } from '../../server/lib/categories'
import { sanitizeDescription } from '../../server/lib/products'
import { CUSTOMIZATION_HINTS, fixDescription, fixName, fixTitle, SLUG_FIXES } from './content-fixes'

export type ContentfulEntry = { sys: { id: string }, fields: Record<string, unknown> }

function assetUrl(asset: unknown): string | null {
  const url = (asset as { fields?: { file?: { url?: unknown } } } | null | undefined)?.fields?.file?.url
  if (typeof url !== 'string' || !url) return null
  return url.startsWith('//') ? `https:${url}` : url
}

export function mapContentfulCategory(entry: ContentfulEntry) {
  return { name: fixName(String(entry.fields.nombre ?? '')), slug: String(entry.fields.slug ?? '') }
}

export function mapContentfulProduct(entry: ContentfulEntry) {
  const f = entry.fields
  const gallery = Array.isArray(f.galeria_imagenes) ? f.galeria_imagenes : []
  const category = (f.categoria as ContentfulEntry | undefined)?.fields?.slug
  const slug = String(f.slug ?? '')
  return {
    product: {
      title: fixTitle(slug, String(f.titulo ?? '')),
      slug: SLUG_FIXES[slug] ?? (slug.startsWith('untitled-entry') ? slugify(String(f.titulo ?? '')) : slug),
      priceCents: Math.round(Number(f.precio) * 100),
      descriptionHtml: f.descripcion && typeof f.descripcion === 'object'
        ? fixDescription(slug, sanitizeDescription(documentToHtmlString(f.descripcion as Parameters<typeof documentToHtmlString>[0])))
        : '',
      isCustomizable: Boolean(f.es_personalizable),
      customizationHint: CUSTOMIZATION_HINTS[slug] ?? null,
      minQuantity: typeof f.cantidad_minima === 'number' ? f.cantidad_minima : 1,
      maxQuantity: typeof f.cantidad_maxima === 'number' ? f.cantidad_maxima : null,
    },
    categorySlug: category ? String(category) : null,
    imageUrls: [f.imagen_principal, ...gallery].map(assetUrl).filter((u): u is string => u !== null),
  }
}
