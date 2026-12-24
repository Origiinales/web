export type PublicCategory = { id: number, name: string, slug: string }

export type PublicProduct = {
  id: number
  title: string
  slug: string
  priceCents: number
  descriptionHtml: string
  isCustomizable: boolean
  customizationHint: string | null
  minQuantity: number
  maxQuantity: number | null
  categories: { name: string, slug: string }[]
  images: string[]
}

export type PublicSettings = {
  shippingCents: number
  freeShippingThresholdCents: number
  whatsappNumber: string
}
