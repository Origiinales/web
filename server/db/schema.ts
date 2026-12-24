import { boolean, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const orderStatus = pgEnum('order_status', ['pagado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'])

export type ShippingAddress = {
  line1: string
  line2?: string
  city: string
  postalCode: string
  state?: string
  country: string
}

export const categories = pgTable('categories', {
  id: serial().primaryKey(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  position: integer().notNull().default(0),
})

export const products = pgTable('products', {
  id: serial().primaryKey(),
  title: text().notNull(),
  slug: text().notNull().unique(),
  priceCents: integer('price_cents').notNull(),
  descriptionHtml: text('description_html').notNull().default(''),
  isCustomizable: boolean('is_customizable').notNull().default(false),
  customizationHint: text('customization_hint'),
  minQuantity: integer('min_quantity').notNull().default(1),
  maxQuantity: integer('max_quantity'),
  visible: boolean().notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const productCategories = pgTable('product_categories', {
  productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  categoryId: integer('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
}, t => [primaryKey({ columns: [t.productId, t.categoryId] })])

export const productImages = pgTable('product_images', {
  id: serial().primaryKey(),
  productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  blobKey: text('blob_key').notNull(),
  position: integer().notNull(),
})

export const orders = pgTable('orders', {
  id: serial().primaryKey(),
  status: orderStatus().notNull().default('pagado'),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone'),
  shippingAddress: jsonb('shipping_address').$type<ShippingAddress>().notNull(),
  subtotalCents: integer('subtotal_cents').notNull(),
  shippingCents: integer('shipping_cents').notNull(),
  discountCents: integer('discount_cents').notNull().default(0),
  discountCode: text('discount_code'),
  totalCents: integer('total_cents').notNull(),
  stripeSessionId: text('stripe_session_id').notNull().unique(),
  stripePaymentIntentId: text('stripe_payment_intent_id'),
  trackingNumber: text('tracking_number'),
  internalNotes: text('internal_notes').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const orderLines = pgTable('order_lines', {
  id: serial().primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  title: text().notNull(),
  unitPriceCents: integer('unit_price_cents').notNull(),
  quantity: integer().notNull(),
  customization: text(),
})

export const refunds = pgTable('refunds', {
  id: serial().primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id),
  amountCents: integer('amount_cents').notNull(),
  reason: text().notNull().default(''),
  stripeRefundId: text('stripe_refund_id').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const withdrawals = pgTable('withdrawals', {
  id: serial().primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id),
  name: text().notNull(),
  details: text().notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const unsentEmails = pgTable('unsent_emails', {
  id: serial().primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  to: text().notNull(),
  replyTo: text('reply_to'),
  subject: text().notNull(),
  html: text().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const rateLimits = pgTable('rate_limits', {
  key: text().primaryKey(),
  hits: integer().notNull().default(1),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
})

export const settings = pgTable('settings', {
  id: integer().primaryKey(),
  shippingCents: integer('shipping_cents').notNull().default(495),
  freeShippingThresholdCents: integer('free_shipping_threshold_cents').notNull().default(5000),
  whatsappNumber: text('whatsapp_number').notNull().default(''),
  notifyEmail: text('notify_email').notNull().default('origiinalcreaciones@gmail.com'),
})
