# Tienda propia: plan de implementación

> **Estado (24-12-2026): terminado.** Las 16 tareas están en `main` (PR #1) y desplegadas en https://web-origiinales.netlify.app, con Stripe en modo de pruebas. Contentful y Snipcart ya no están en el proyecto (PR #2). No hay que volver a ejecutar este plan: lo que queda para abrir está en `docs/apertura.md`.
>
> Los pasos "Verificar" están marcados como parte del plan terminado, no como prueba de que todo funcione hoy: el 24-12-2026 el pago fallaba en la web publicada porque falta la URL de condiciones en Stripe. Lo comprobado de verdad, punto por punto, está en `docs/apertura.md`.

## Cambios respecto al plan

El detalle de las tareas se deja como se escribió. Esto es lo que ha cambiado después:

- **Migración (Tarea 3):** el catálogo está en producción (8 categorías, 29 productos y 54 fotos). El script, sus tests y sus dependencias se han borrado.
- **Personalización (Tareas 7 y 12):** cada producto puede llevar una explicación de qué tiene que escribir el cliente (`products.customization_hint`), y el texto admite 500 caracteres en vez de 200.
- **Pedidos (Tareas 1 y 8):** `orders.stripe_payment_intent_id` admite nulo, para los pedidos que un código deja a 0 €.
- **Devoluciones (Tareas 1 y 13):** `refunds.stripe_refund_id` es único, para poder reintentar sin duplicar.
- **Diseño:** la tienda y el panel se han rediseñado (EB Garamond y campos de color), aunque el plan pedía mantener la estética anterior.
- **Añadido:** editor para recortar y girar fotos en el panel, entrada al panel sin Google solo en local (`NUXT_PUBLIC_DEV_LOGIN`), Node 26 y CI con lint, typecheck y tests en cada PR.

**Goal:** Cambiar Contentful + Snipcart + Netlify Forms por un catálogo, un carrito, unos pedidos y un panel `/admin` propios, cobrando con Stripe Checkout (modo de pruebas) y renderizando en servidor sobre Netlify.

**Architecture:** Nuxt 4 con SSR en Netlify. Datos en Netlify Database (Postgres) con Drizzle y fotos en Netlify Blobs. La lógica delicada (reglas del carrito, precios, envío, pedido desde el webhook, acceso al panel, devoluciones y descuentos) vive en módulos puros de `shared/utils/` y `server/lib/`, con imports explícitos y sin auto-imports de Nuxt, para poder probarlos con Vitest y PGlite sin arrancar Nuxt. Los endpoints de `server/api/` son finos: validan la entrada con zod, llaman a esos módulos y devuelven el resultado.

**Tech Stack:** Nuxt 4, Vue 3, Tailwind 4, TypeScript, pnpm, Drizzle ORM + drizzle-kit, `@netlify/database`, `@netlify/blobs`, `stripe`, `nuxt-auth-utils`, `nodemailer`, `zod`, `sanitize-html`, Tiptap (`@tiptap/vue-3`, `@tiptap/starter-kit`), Vitest + `@electric-sql/pglite`.

**Spec:** `docs/superpowers/specs/2026-12-21-tienda-propia-design.md`. Leedla antes de empezar cualquier tarea: el plan da por sabido lo que dice.

## Global Constraints

- pnpm como gestor de paquetes. Nuxt 4, Vue 3, Tailwind 4 y TypeScript; no se cambia de stack.
- Importes de dinero en céntimos (`integer`) en la base de datos, en el código y en Stripe. Moneda `eur`. Solo España (`allowed_countries: ['ES']`).
- Del navegador solo se aceptan `productId`, `quantity` y `customization`. Precios, títulos y reglas salen siempre de la base de datos en el servidor.
- El pedido se crea **solo** en el webhook y **una sola vez**: clave única `orders.stripe_session_id`.
- Nada secreto en `runtimeConfig.public`. Toda la configuración sensible va en variables de entorno, documentadas en `.env.example`.
- Textos visibles en español. Identificadores de código en inglés.
- Se mantiene la estética actual: clases `brand-*` de `app/assets/css/main.css`, `font-serif` en títulos, botones redondeados como en `app/pages/tienda/[slug].vue`. El panel tiene que poder usarse en el móvil (diseño de una columna por debajo de `sm`).
- Comentarios en el código solo cuando sean imprescindibles.
- Los ficheros de `shared/utils/` y `server/lib/` importan todo de forma explícita (`h3`, `drizzle-orm`, `zod`, `stripe`…) y no usan `useRuntimeConfig`, `useDb` ni otros auto-imports. Reciben `db`, `stripe` o la configuración como parámetros.
- Consultas con el *query builder* de Drizzle (`select`, `insert`, `update`, `delete`), no con la API relacional (`db.query.*`), que cambia entre la versión estable y la beta.
- Estados de pedido, exactamente: `pagado`, `en_preparacion`, `enviado`, `entregado`, `cancelado`. Cancelar no devuelve dinero.
- Commits en inglés con Conventional Commits y sin trailer `Co-authored-by`. **No se hace commit sin permiso de Gloria**: si al empezar la ejecución autoriza los commits por tarea, se usan los mensajes de cada tarea; si no, se deja el trabajo sin commitear.

## Review Focus

1. **Un producto del carrito se oculta o se borra antes de pagar.** El pago se rechaza con un mensaje que nombra el producto, y el carrito lo marca para quitarlo. No se cobra ni se crea una sesión con lo demás. Test en la Tarea 7 (`priceCart` con producto oculto).
2. **Pago todavía no confirmado al terminar el Checkout** (Bizum, o cualquier método asíncrono que active Laura): `checkout.session.completed` llega con `payment_status: 'unpaid'`. No se crea el pedido hasta `checkout.session.async_payment_succeeded`. Test en la Tarea 8 (`orderFromSession` devuelve `null` si no está pagado).
3. **Precios con decimales en Contentful** (`12.9`, `0.29`, `19.99`): se pasan a céntimos sin errores de coma flotante (`1290`, `29`, `1999`). Test en la Tarea 3.
4. **HTML en textos del cliente** (personalización `<b>Ana</b>`, mensaje de contacto con `<script>`): en los emails sale como texto y no se interpreta. Test en la Tarea 9.
5. **Devolver más de lo que queda** (dos devoluciones parciales que suman más que el total): el servidor lo rechaza antes de llamar a Stripe. Test en la Tarea 13.

## Mapa de ficheros

```
nuxt.config.ts                      SSR, módulos, runtimeConfig privado
drizzle.config.ts                   drizzle-kit
vitest.config.ts
.env.example
server/db/schema.ts                 tablas y enum de estados
server/db/client.ts                 type Db, createDb()
server/utils/db.ts                  useDb() (auto-import en endpoints)
server/utils/stripe.ts              useStripe()
server/utils/mail.ts                sendMail()
server/lib/images.ts                Blobs: saveImage, deleteImages, readImage, checkImageUpload
server/lib/catalog.ts               lecturas públicas del catálogo
server/lib/settings.ts              getSettings, updateSettings
server/lib/checkout.ts              checkoutBodySchema, priceCart, buildSessionParams
server/lib/orders.ts                orderFromSession, createOrder, getOrder, listOrders, updateOrder
server/lib/emails.ts                plantillas de email
server/lib/admin-access.ts          parseAdminEmails, adminAccess
server/lib/products.ts              productInputSchema, slugify, sanitizeDescription, CRUD
server/lib/categories.ts            CRUD de categorías
server/lib/refunds.ts               refundableCents, validateRefund
server/lib/discounts.ts             discountInputSchema, toStripeParams, toDiscountView
server/middleware/admin.ts          protege /api/admin/**
server/routes/img/[...key].get.ts   sirve fotos desde Blobs
server/routes/auth/google.get.ts    login con Google
server/api/…                        endpoints (ver cada tarea)
shared/types/store.ts               PublicProduct, PublicCategory, PublicSettings
shared/utils/money.ts               formatPrice, parseEuros
shared/utils/cart.ts                reglas del carrito y envío
shared/utils/orders.ts              ORDER_STATUSES, etiquetas, número de pedido, zona remota
shared/utils/images.ts              imageUrl
scripts/migrate-contentful.ts       migración única
scripts/lib/contentful-map.ts       mapeo puro de entradas de Contentful
app/composables/useCart.ts
app/pages/carrito.vue, pedido/recibido.vue, legal/*.vue
app/layouts/admin.vue, app/middleware/admin.ts, app/pages/admin/**
app/components/admin/RichTextEditor.vue, ProductImages.vue
test/helpers/db.ts                  createTestDb() con PGlite
test/**/*.test.ts
docs/apertura.md                    lista de apertura
```

---

### Task 1: SSR en Netlify, base de datos, configuración y tests

**Files:**
- Modify: `nuxt.config.ts`, `package.json`
- Create: `drizzle.config.ts`, `vitest.config.ts`, `.env.example`, `server/db/schema.ts`, `server/db/client.ts`, `server/utils/db.ts`, `test/helpers/db.ts`, `test/db/schema.test.ts`, migración generada por drizzle-kit

**Interfaces:**
- Produces:
  - `server/db/schema.ts`: `orderStatus` (pgEnum `order_status` con los cinco estados), tablas `categories`, `products`, `productCategories`, `productImages`, `orders`, `orderLines`, `refunds`, `settings`.
  - `server/db/client.ts`: `type Db = PgDatabase<any, typeof schema>`; `createDb(): Db`.
  - `server/utils/db.ts`: `useDb(): Db` (instancia única perezosa).
  - `test/helpers/db.ts`: `createTestDb(): Promise<Db>` (PGlite en memoria con las migraciones aplicadas).
  - Scripts: `pnpm test` (`vitest run`), `pnpm typecheck` (`nuxt typecheck`), `pnpm lint` (`eslint .`), `pnpm db:generate` (`drizzle-kit generate`).

Columnas (snake_case en Postgres, camelCase en TS):

| Tabla | Columnas |
|---|---|
| `categories` | `id` serial pk, `name` text not null, `slug` text unique not null, `position` int not null default 0 |
| `products` | `id` serial pk, `title`, `slug` unique, `price_cents` int not null, `description_html` text not null default '', `is_customizable` bool default false, `min_quantity` int default 1, `max_quantity` int null, `visible` bool default true, `created_at`, `updated_at` timestamptz default now() |
| `product_categories` | `product_id` → products **on delete cascade**, `category_id` → categories **on delete cascade**, pk compuesta |
| `product_images` | `id` serial pk, `product_id` → products on delete cascade, `blob_key` text not null, `position` int not null |
| `orders` | `id` serial pk, `status` order_status default 'pagado', `customer_name`, `customer_email`, `customer_phone` (text, phone nullable), `shipping_address` jsonb `{ line1, line2, city, postalCode, state, country }`, `subtotal_cents`, `shipping_cents`, `discount_cents` default 0, `discount_code` text null, `total_cents`, `stripe_session_id` text **unique** not null, `stripe_payment_intent_id` text not null, `tracking_number` text null, `internal_notes` text default '', `created_at` |
| `order_lines` | `id` serial pk, `order_id` → orders on delete cascade, `product_id` → products **on delete set null** (nullable), `title`, `unit_price_cents`, `quantity`, `customization` text null |
| `refunds` | `id` serial pk, `order_id` → orders, `amount_cents`, `reason` text default '', `stripe_refund_id` text not null, `created_at` |
| `settings` | `id` int pk (siempre 1), `shipping_cents` default 495, `free_shipping_threshold_cents` default 5000, `whatsapp_number` text default '', `notify_email` text default 'origiinalcreaciones@gmail.com' |

El número de pedido no se guarda: se deriva del `id` (Tarea 8). Variantes, stock y más campos de personalización caben más adelante como tablas o columnas nuevas sin tocar estas.

- [x] **Step 1: Instalar dependencias**

Leed antes https://docs.netlify.com/build/data-and-storage/netlify-database/tooling/ y usad el adaptador que indique para Drizzle (a fecha de este plan: `drizzle-orm/netlify-db`, que puede exigir `drizzle-orm@beta`; en ese caso, `drizzle-kit@beta` también). Apuntad en `drizzle.config.ts` (`out`) la carpeta de migraciones que Netlify aplica al desplegar. **No ejecutéis `drizzle-kit push` ni `migrate` contra la base de datos de Netlify.**

```bash
pnpm add drizzle-orm @netlify/database zod
pnpm add -D drizzle-kit vitest @electric-sql/pglite
```

- [x] **Step 2: Escribir el test que falla** — `test/db/schema.test.ts`

```ts
it('applies migrations and links a product to several categories', async () => {
  const db = await createTestDb()
  const [a, b] = await db.insert(categories).values([{ name: 'Bodas', slug: 'bodas' }, { name: 'Bautizos', slug: 'bautizos' }]).returning()
  const [p] = await db.insert(products).values({ title: 'Abanico', slug: 'abanico', priceCents: 290 }).returning()
  await db.insert(productCategories).values([{ productId: p.id, categoryId: a.id }, { productId: p.id, categoryId: b.id }])
  await db.delete(categories).where(eq(categories.id, a.id))
  expect(await db.select().from(productCategories)).toHaveLength(1)
  expect(await db.select().from(products)).toHaveLength(1)
})

it('rejects a second order with the same stripe session id', async () => { /* dos inserts con stripeSessionId 'cs_1' → el segundo lanza */ })

it('seeds the settings row', async () => {
  const [s] = await (await createTestDb()).select().from(settings)
  expect(s).toMatchObject({ id: 1, shippingCents: 495, freeShippingThresholdCents: 5000 })
})
```

- [x] **Step 3: Ejecutar y ver que falla**

Run: `pnpm vitest run test/db` · Expected: FAIL (no existen `createTestDb` ni el esquema).

- [x] **Step 4: Implementar el esquema, el cliente, `useDb`, el helper de tests y generar la migración**

`pnpm db:generate` y añadir a mano al final del SQL generado `INSERT INTO settings (id) VALUES (1) ON CONFLICT DO NOTHING;`. `createTestDb` crea `new PGlite()`, `drizzle(pglite, { schema })` desde `drizzle-orm/pglite` y aplica la carpeta `out` con `migrate` de `drizzle-orm/pglite/migrator`. `vitest.config.ts`: entorno `node`, `include: ['test/**/*.test.ts']`.

- [x] **Step 5: Configuración de Nuxt y entorno**

En `nuxt.config.ts`: `ssr` activo (por defecto) y `nitro.preset: 'netlify'`. Quitar el script `generate` de `package.json`. Añadir `runtimeConfig` privado (los valores vienen de las variables `NUXT_*`): `siteUrl`, `adminEmails`, `stripeSecretKey`, `stripeWebhookSecret`, `smtp: { host, port, user, pass, from }`. Snipcart y Contentful se quedan hasta la Tarea 16. `.env.example` con todas las variables del proyecto y una línea de explicación cada una: `NUXT_SITE_URL`, `NUXT_ADMIN_EMAILS=origiinalcreaciones@gmail.com`, `NUXT_SESSION_PASSWORD` (mínimo 32 caracteres), `NUXT_OAUTH_GOOGLE_CLIENT_ID`, `NUXT_OAUTH_GOOGLE_CLIENT_SECRET`, `NUXT_STRIPE_SECRET_KEY`, `NUXT_STRIPE_WEBHOOK_SECRET`, `NUXT_SMTP_HOST=smtp.gmail.com`, `NUXT_SMTP_PORT=465`, `NUXT_SMTP_USER`, `NUXT_SMTP_PASS` (contraseña de aplicación), `NUXT_SMTP_FROM`, `NUXT_CONTENTFUL_SPACE_ID`, `NUXT_CONTENTFUL_ACCESS_TOKEN`, `NETLIFY_SITE_ID` y `NETLIFY_AUTH_TOKEN` (solo para el script de migración).

- [x] **Step 6: Verificar**

Run: `pnpm test && pnpm typecheck && pnpm build` · Expected: tests en verde, sin errores de tipos, build con preset Netlify (`.netlify/` o `.output/` según el preset). Comprobad con `netlify dev` que la web arranca y que `useDb()` conecta (una consulta a `settings` desde un endpoint temporal o desde la consola de Nitro; no lo dejéis en el código).

- [x] **Step 7: Commit** — `feat: switch to SSR on Netlify and add database schema`

---

### Task 2: Fotos en Netlify Blobs

**Files:**
- Create: `server/lib/images.ts`, `server/routes/img/[...key].get.ts`, `shared/utils/images.ts`, `test/lib/images.test.ts`

**Interfaces:**
- Produces:
  - `server/lib/images.ts`: `IMAGE_STORE = 'product-images'`; `checkImageUpload(file: { type?: string; size: number }): string | null` (mensaje de error en español o `null`); `saveImage(productId: number, data: ArrayBuffer | Uint8Array, contentType: string): Promise<string>` (devuelve la clave `${productId}/${randomUUID()}`); `readImage(key: string): Promise<{ data: ArrayBuffer; contentType: string } | null>`; `deleteImages(keys: string[]): Promise<void>`.
  - `shared/utils/images.ts`: `imageUrl(key: string, width?: number): string`.

- [x] **Step 1: Tests que fallan** — `test/lib/images.test.ts`

```ts
expect(checkImageUpload({ type: 'image/jpeg', size: 2_000_000 })).toBeNull()
expect(checkImageUpload({ type: 'image/webp', size: 1 })).toBeNull()
expect(checkImageUpload({ type: 'application/pdf', size: 1 })).toBe('Solo se admiten fotos JPG, PNG o WebP.')
expect(checkImageUpload({ type: 'image/png', size: 10 * 1024 * 1024 + 1 })).toBe('La foto no puede pasar de 10 MB.')
expect(imageUrl('3/abc', 600)).toBe('/.netlify/images?url=%2Fimg%2F3%2Fabc&w=600')
expect(imageUrl('3/abc')).toBe('/.netlify/images?url=%2Fimg%2F3%2Fabc')
```

- [x] **Step 2: Ejecutar y ver que falla** — `pnpm vitest run test/lib/images.test.ts` · FAIL.

- [x] **Step 3: Implementar**

`getStore(IMAGE_STORE)` de `@netlify/blobs`; guardar el tipo en los metadatos del blob. La ruta `/img/**` devuelve el blob con su `Content-Type` y `Cache-Control: public, max-age=31536000, immutable` (las claves no se reutilizan), o 404. `imageUrl` usa siempre el Image CDN; en local funciona con `netlify dev`.

- [x] **Step 4: Verificar** — `pnpm vitest run test/lib/images.test.ts` · PASS. Con `netlify dev`, guardar un blob de prueba desde un script de un solo uso y abrir `/.netlify/images?url=/img/<clave>&w=200`: se ve la foto redimensionada.

- [x] **Step 5: Commit** — `feat: store product images in Netlify Blobs`

---

### Task 3: Migración desde Contentful

**Files:**
- Create: `scripts/lib/contentful-map.ts`, `scripts/migrate-contentful.ts`, `test/scripts/contentful-map.test.ts`
- Modify: `package.json` (script `migrate:contentful`)

**Interfaces:**
- Consumes: esquema (Tarea 1), `saveImage` (Tarea 2).
- Produces: `mapContentfulCategory(entry) → { name, slug }`; `mapContentfulProduct(entry) → { product: { title, slug, priceCents, descriptionHtml, isCustomizable, minQuantity, maxQuantity }, categorySlug: string | null, imageUrls: string[] }`.

Campos de Contentful (los mismos que lee hoy `app/composables/useProducts.ts`): `categoria` → `nombre`, `slug`; `producto` → `titulo`, `slug`, `precio` (euros, número decimal), `descripcion` (rich text), `es_personalizable`, `categoria` (referencia), `imagen_principal`, `galeria_imagenes`, `cantidad_minima`, `cantidad_maxima`. Las URL de los assets empiezan por `//`: se les pone `https:`.

- [x] **Step 1: Tests que fallan** — fixtures mínimas con la forma `{ sys: { id }, fields: {…} }`:

```ts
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
it('returns a null category when the product has none', () => { /* categorySlug === null */ })
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.

- [x] **Step 3: Implementar el mapeo** — `priceCents = Math.round(precio * 100)`; HTML con `documentToHtmlString` de `@contentful/rich-text-html-renderer`, pasado después por `sanitizeDescription` cuando exista (Tarea 12): hasta entonces, tal cual.

- [x] **Step 4: Tests en verde** — PASS.

- [x] **Step 5: Implementar `scripts/migrate-contentful.ts`**

Se ejecuta con `node scripts/migrate-contentful.ts` (Node 26 ejecuta TypeScript directamente; si algún import lo impide, usad `pnpm dlx tsx`). Lee `NUXT_CONTENTFUL_SPACE_ID` y `NUXT_CONTENTFUL_ACCESS_TOKEN` del `.env` (`process.loadEnvFile()`), la cadena de conexión con `getConnectionString()` de `@netlify/database` y Blobs con `getStore({ name: IMAGE_STORE, siteID, token })` a partir de `NETLIFY_SITE_ID` y `NETLIFY_AUTH_TOKEN`. Recorre todas las páginas de `getEntries` (`limit: 100`, `skip`). Repetible sin duplicar:
- categorías: insert con `onConflictDoUpdate` por `slug` (nombre); `position` en el orden de Contentful;
- productos: insert con `onConflictDoUpdate` por `slug` (todos los campos);
- su categoría: borrar las del producto y volver a insertar la de Contentful;
- fotos: solo si el producto no tiene ninguna en `product_images`; se descargan con `fetch` y se suben en orden (`position` 0, 1, 2…).
Al final imprime `N categorías, N productos, N fotos nuevas`.

- [x] **Step 6: Verificar** — ejecutar dos veces contra la base de datos de desarrollo: la segunda vez imprime `0 fotos nuevas` y las cuentas de `products` y `product_images` no cambian.

- [x] **Step 7: Commit** — `feat: add one-off Contentful migration script`

---

### Task 4: La tienda pública lee de la base de datos

**Files:**
- Create: `shared/types/store.ts`, `shared/utils/money.ts`, `server/lib/catalog.ts`, `server/lib/settings.ts`, `server/api/products/index.get.ts`, `server/api/products/[slug].get.ts`, `server/api/categories.get.ts`, `server/api/settings.get.ts`, `test/lib/catalog.test.ts`, `test/utils/money.test.ts`
- Modify: `app/pages/tienda/index.vue`, `app/pages/tienda/[slug].vue`, `app/pages/contacto.vue` (solo el enlace de WhatsApp)
- Delete: `app/composables/useProducts.ts`, `app/utils/contentful.ts`

**Interfaces:**
- Produces:
  - `shared/types/store.ts`: `PublicCategory = { id: number; name: string; slug: string }`; `PublicProduct = { id: number; title: string; slug: string; priceCents: number; descriptionHtml: string; isCustomizable: boolean; minQuantity: number; maxQuantity: number | null; categories: { name: string; slug: string }[]; images: string[] /* claves de blob, la primera es la principal */ }`; `PublicSettings = { shippingCents: number; freeShippingThresholdCents: number; whatsappNumber: string }`.
  - `shared/utils/money.ts`: `formatPrice(cents: number): string` (`Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })`); `parseEuros(input: string): number | null`.
  - `server/lib/catalog.ts`: `listCategories(db): Promise<PublicCategory[]>` (por `position`, luego `name`); `listVisibleProducts(db): Promise<PublicProduct[]>`; `getVisibleProduct(db, slug: string): Promise<PublicProduct | null>`.
  - `server/lib/settings.ts`: `type Settings` (fila de `settings`); `getSettings(db): Promise<Settings>`; `updateSettings(db, patch: Partial<Omit<Settings, 'id'>>): Promise<Settings>`.
  - API: `GET /api/products`, `GET /api/products/:slug` (404 si no existe o no es visible), `GET /api/categories`, `GET /api/settings` (`PublicSettings`).

- [x] **Step 1: Tests que fallan**

```ts
// money
expect(formatPrice(1290)).toBe('12,90 €')   // con espacio duro: comparad con .replace(/\s/g, ' ')
expect(parseEuros('12,90')).toBe(1290)
expect(parseEuros('12.9')).toBe(1290)
expect(parseEuros('0,29')).toBe(29)
expect(parseEuros('abc')).toBeNull()
expect(parseEuros('-1')).toBeNull()
// catalog (con createTestDb)
it('hides invisible products from the list and the detail', async () => { /* visible:false → no está en listVisibleProducts y getVisibleProduct devuelve null */ })
it('returns every category of a product and images in position order', async () => { /* categories con dos entradas; images ['k0','k1'] aunque se insertaran al revés */ })
it('returns an empty category list for a product without categories', async () => {})
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.

- [x] **Step 3: Implementar `money`, `catalog`, `settings` y los cuatro endpoints**

Fotos y categorías de los productos en dos consultas adicionales agrupadas por `productId` (no una por producto).

- [x] **Step 4: Tests en verde** — PASS.

- [x] **Step 5: Adaptar las páginas**

`tienda/index.vue`: `useFetch('/api/products')` y `useFetch('/api/categories')`; el filtro usa `p.categories.some(c => c.slug === selected)` ("Todos" los muestra todos, también los que no tienen categoría); la etiqueta encima del título es el nombre de la primera categoría (nada si no tiene); `imageUrl(p.images[0], 600)`; `formatPrice(p.priceCents)`. `tienda/[slug].vue`: `useFetch(`/api/products/${slug}`)` y 404 con `createError` si falla; galería con `imageUrl(key, 1200)` y miniaturas con `imageUrl(key, 160)`; el botón de Snipcart se queda hasta la Tarea 6, con el precio en euros (`priceCents / 100`). El texto "Envío gratuito…" sale de `/api/settings`: `Envío gratuito en pedidos desde ${formatPrice(threshold)}`. WhatsApp (ficha y contacto): `https://wa.me/${whatsappNumber}?text=…` si hay número; si no, el aviso de volumen enlaza a `/contacto` y en contacto se oculta el botón de WhatsApp.

- [x] **Step 6: Verificar** — `pnpm test && pnpm typecheck`; con `netlify dev` y los datos migrados: `/tienda` lista los productos, el filtro y la búsqueda funcionan, un producto con `visible = false` no sale y su ficha da 404.

- [x] **Step 7: Commit** — `feat: read the catalog from the database`

---

### Task 5: Reglas del carrito y del envío

**Files:**
- Create: `shared/utils/cart.ts`, `test/utils/cart.test.ts`

**Interfaces:**
- Produces (`shared/utils/cart.ts`):
  - `type CartLineInput = { productId: number; quantity: number; customization: string }`
  - `type CartRules = { title: string; minQuantity: number; maxQuantity: number | null; isCustomizable: boolean }`
  - `type CartProblem = { productId: number; message: string }`
  - `cartProblems(lines: CartLineInput[], rules: Map<number, CartRules>): CartProblem[]`
  - `addableRange(rules: CartRules, inCart: number): { min: number; max: number | null }` (`max` 0 = no se puede añadir más)
  - `shippingCents(subtotalCents: number, s: { shippingCents: number; freeShippingThresholdCents: number }): number`

Mensajes, exactos:
- producto que no está en `rules`: `Uno de los productos ya no está disponible. Quítalo del carrito para continuar.`
- por debajo del mínimo: `${title}: el mínimo son ${min} unidades en total.`
- por encima del máximo: `${title}: el máximo son ${max} unidades en total. Para más, pide presupuesto.`
- personalización vacía: `${title}: falta el texto de personalización.`
- carrito vacío: `[{ productId: 0, message: 'El carrito está vacío.' }]`

- [x] **Step 1: Tests que fallan**

```ts
const rules = new Map([[1, { title: 'Abanico', minQuantity: 25, maxQuantity: 100, isCustomizable: true }]])
it('applies the minimum to the sum of all lines of a product', () => {
  expect(cartProblems([{ productId: 1, quantity: 10, customization: 'Ana' }, { productId: 1, quantity: 15, customization: 'Luis' }], rules)).toEqual([])
  expect(cartProblems([{ productId: 1, quantity: 10, customization: 'Ana' }], rules)[0].message).toBe('Abanico: el mínimo son 25 unidades en total.')
})
it('applies the maximum to the sum, so splitting lines does not skip it', () => { /* 60 + 60 → un problema de máximo */ })
it('requires a non-blank customization on every line of a customizable product', () => { /* '  ' → problema */ })
it('reports products missing from the rules', () => {})
it('reports an empty cart', () => {})
it('reports each product once even with several bad lines', () => {})
it('computes what can still be added', () => {
  expect(addableRange(rules.get(1)!, 0)).toEqual({ min: 25, max: 100 })
  expect(addableRange(rules.get(1)!, 30)).toEqual({ min: 1, max: 70 })
  expect(addableRange(rules.get(1)!, 100)).toEqual({ min: 1, max: 0 })
  expect(addableRange({ ...rules.get(1)!, maxQuantity: null }, 10)).toEqual({ min: 15, max: null })
})
it('charges shipping below the threshold and not from it', () => {
  const s = { shippingCents: 495, freeShippingThresholdCents: 5000 }
  expect(shippingCents(4999, s)).toBe(495)
  expect(shippingCents(5000, s)).toBe(0)
})
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar** — sin dependencias; el mismo módulo lo usan el navegador y el servidor.
- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Commit** — `feat: add shared cart and shipping rules`

---

### Task 6: Carrito propio

**Files:**
- Create: `app/composables/useCart.ts`, `app/pages/carrito.vue`
- Modify: `app/layouts/default.vue` (icono del carrito), `app/pages/tienda/[slug].vue` (añadir al carrito)

**Interfaces:**
- Consumes: `cartProblems`, `addableRange`, `shippingCents` (Tarea 5); `formatPrice`, `imageUrl`, `PublicProduct`.
- Produces: `useCart()` → `{ lines: Ref<CartLine[]>, count: ComputedRef<number>, subtotalCents: ComputedRef<number>, quantityOf(productId: number): number, add(product: PublicProduct, quantity: number, customization: string): void, setQuantity(index: number, quantity: number): void, remove(index: number): void, clear(): void }`, con `CartLine = CartLineInput & { slug: string; title: string; priceCents: number; image: string | null; minQuantity: number; maxQuantity: number | null; isCustomizable: boolean }`. Los datos extra son una copia solo para mostrar; el servidor no los lee.

- [x] **Step 1: Implementar `useCart`**

Estado con `useState('cart')`; se carga de `localStorage['origiinales-cart']` en el cliente (en `onMounted` del layout, para no romper la hidratación) y se guarda con un `watch` profundo. Si lo guardado no se puede leer, se empieza vacío. `add` suma la cantidad si ya hay una línea del mismo producto con la misma personalización (comparada tras `trim()`) y, si no, crea una línea nueva.

- [x] **Step 2: Cabecera** — el botón de Snipcart pasa a ser un `NuxtLink` a `/carrito` con el mismo icono, el contador `count` (oculto si es 0) y `aria-label="Ver carrito (N artículos)"`.

- [x] **Step 3: Ficha de producto**

Quitar los atributos `data-item-*` y la clase `snipcart-add-item`. El selector de cantidad usa `addableRange(product, quantityOf(product.id))`: empieza en `min` y no pasa de `max`. Si `max === 0`, el botón se desactiva y se ve el aviso de volumen. El aviso de volumen sale cuando `quantity === max` (como ahora), con el máximo del producto en el texto. Al añadir: `add(...)`, mensaje "Añadido al carrito" con enlace a `/carrito`, y se vacía la personalización.

- [x] **Step 4: Página `/carrito`**

Líneas con foto, título (enlace a la ficha), personalización, precio unitario, selector de cantidad (mínimo 1) y botón quitar. Debajo, los problemas de `cartProblems(lines, reglasDeLasLíneas)`, subtotal, envío según `/api/settings` y total. Botón "Pagar" desactivado si hay problemas (envío final y descuentos: "se calculan en el pago"). Con `?cancelado=1`, aviso: "El pago se ha cancelado. Tu carrito sigue aquí." Carrito vacío: mensaje y enlace a `/tienda`. El botón "Pagar" se conecta en la Tarea 7.

- [x] **Step 5: Verificar** — `pnpm typecheck && pnpm lint`; a mano: añadir 10 "Ana" y 15 "Luis" de un producto con mínimo 25 → sin problemas; quitar la línea de 15 → aparece el aviso del mínimo; recargar la página → el carrito sigue; el contador de la cabecera cuadra; en una ficha con 100 en el carrito y máximo 100 → botón desactivado y aviso de volumen.

- [x] **Step 6: Commit** — `feat: add in-house cart`

---

### Task 7: Pago con Stripe Checkout

**Files:**
- Create: `server/utils/stripe.ts`, `server/lib/checkout.ts`, `server/api/checkout.post.ts`, `app/pages/pedido/recibido.vue`, `test/lib/checkout.test.ts`
- Modify: `app/pages/carrito.vue` (botón "Pagar")

**Interfaces:**
- Consumes: `cartProblems`, `shippingCents`, `CartLineInput`, `CartProblem` (Tarea 5); `getSettings` (Tarea 4).
- Produces:
  - `server/utils/stripe.ts`: `useStripe(): Stripe` (con `stripeSecretKey`; sin fijar `apiVersion`, se usa la que trae el SDK).
  - `server/lib/checkout.ts`: `checkoutBodySchema` (zod: `{ lines: { productId: int > 0, quantity: int 1–10000, customization: string ≤ 200, trim, default '' }[] }` con 1–50 líneas); `type PricedItem = { productId: number; title: string; unitPriceCents: number; quantity: number; customization: string | null }`; `priceCart(db, lines: CartLineInput[]): Promise<{ ok: false; problems: CartProblem[] } | { ok: true; items: PricedItem[]; subtotalCents: number; shippingCents: number }>`; `buildSessionParams(cart: { items, shippingCents }, siteUrl: string): Stripe.Checkout.SessionCreateParams`.
  - `POST /api/checkout` → `{ url: string }`, o 400 con `data: { problems: CartProblem[] }`.

- [x] **Step 1: Tests que fallan** (`createTestDb` + producto `Abanico` a 290 céntimos, personalizable, mínimo 25, visible)

```ts
it('prices from the database, whatever the browser says', async () => {
  const r = await priceCart(db, [{ productId: p.id, quantity: 25, customization: 'Ana', priceCents: 1 } as any])
  expect(r).toMatchObject({ ok: true, subtotalCents: 7250, shippingCents: 0 })
})
it('rejects a hidden product with a message naming it', async () => {
  // visible = false → ok: false y un problema con productId === p.id
})
it('rejects a deleted product', async () => {})
it('drops the customization of non-customizable products', async () => { /* customization null */ })
it('charges shipping below the threshold', async () => { /* 10 × 290 = 2900 → shippingCents 495 */ })
it('builds the session with database prices, the line customization and Spain-only shipping', () => {
  const params = buildSessionParams({ items: [{ productId: 7, title: 'Abanico', unitPriceCents: 290, quantity: 25, customization: 'Ana' }], shippingCents: 495 }, 'https://x.test')
  expect(params.line_items![0]).toMatchObject({ quantity: 25, price_data: { currency: 'eur', unit_amount: 290, product_data: { name: 'Abanico', description: 'Personalización: Ana', metadata: { productId: '7', customization: 'Ana' } } } })
  expect(params).toMatchObject({ mode: 'payment', allow_promotion_codes: true, phone_number_collection: { enabled: true }, shipping_address_collection: { allowed_countries: ['ES'] }, consent_collection: { terms_of_service: 'required' } })
  expect(params.shipping_options![0]).toMatchObject({ shipping_rate_data: { type: 'fixed_amount', fixed_amount: { amount: 495, currency: 'eur' } } })
  expect(params.success_url).toBe('https://x.test/pedido/recibido?session_id={CHECKOUT_SESSION_ID}')
  expect(params.cancel_url).toBe('https://x.test/carrito?cancelado=1')
})
```

El nombre de la opción de envío: `Envío gratuito` si es 0 y `Envío estándar` si no.

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar `priceCart`, `buildSessionParams`, `useStripe` y el endpoint** — el endpoint valida con `readValidatedBody(event, checkoutBodySchema.parse)`; si `priceCart` da problemas responde 400 sin llamar a Stripe; si no, `stripe.checkout.sessions.create(buildSessionParams(...))` y devuelve `{ url }`.
- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Front** — "Pagar" hace `$fetch('/api/checkout', { method: 'POST', body: { lines } })` solo con `productId`, `quantity` y `customization`, y redirige a `url`. Si responde 400, enseña los problemas y marca las líneas afectadas. Botón desactivado mientras espera. `/pedido/recibido`: vacía el carrito en `onMounted` y muestra "¡Gracias! Hemos recibido tu pedido. Te llegará un email con el resumen." No consulta ni crea nada.
- [x] **Step 6: Verificar** — en Stripe (modo pruebas) poner la URL de condiciones (`${siteUrl}/legal/condiciones-de-venta`) en *Settings → Public details*, que `consent_collection` necesita. Con `netlify dev`: pagar con `4242 4242 4242 4242`; Stripe pide dirección y teléfono y aplica el envío; cancelar vuelve a `/carrito?cancelado=1` con el aviso; cambiar a mano en DevTools el `priceCents` guardado en `localStorage` no cambia el importe en Stripe.
- [x] **Step 7: Commit** — `feat: pay with Stripe Checkout`

---

### Task 8: Webhook de Stripe y creación del pedido

**Files:**
- Create: `shared/utils/orders.ts`, `server/lib/orders.ts`, `server/api/stripe/webhook.post.ts`, `test/lib/orders.test.ts`, `test/fixtures/checkout-session.ts`

**Interfaces:**
- Consumes: `useStripe` (Tarea 7), `getSettings` (Tarea 4).
- Produces:
  - `shared/utils/orders.ts`: `ORDER_STATUSES = ['pagado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'] as const`; `type OrderStatus`; `ORDER_STATUS_LABELS: Record<OrderStatus, string>` (`Pagado`, `En preparación`, `Enviado`, `Entregado`, `Cancelado`); `formatOrderNumber(id: number): string` (`ORI-00042`); `isRemoteZone(postalCode: string | null | undefined): boolean` (empieza por `35`, `38`, `51` o `52`).
  - `server/lib/orders.ts`: `type NewOrderWithLines = { order: typeof orders.$inferInsert; lines: Omit<typeof orderLines.$inferInsert, 'orderId'>[] }`; `type OrderWithLines = typeof orders.$inferSelect & { lines: (typeof orderLines.$inferSelect)[] }`; `orderFromSession(session: Stripe.Checkout.Session): NewOrderWithLines | null`; `createOrder(db, data: NewOrderWithLines): Promise<OrderWithLines | null>` (`null` si ya existía); `getOrder(db, id: number): Promise<OrderWithLines | null>`.
  - `POST /api/stripe/webhook`.

`orderFromSession` recibe la sesión recuperada con `expand: ['line_items.data.price.product', 'discounts.promotion_code', 'payment_intent']`. Devuelve `null` si `payment_status !== 'paid'`. Toma cliente de `customer_details` (nombre, email, teléfono), dirección de los datos de envío de la sesión (en las versiones recientes de la API: `collected_information.shipping_details`; usad la que marquen los tipos del SDK instalado), envío de `shipping_cost.amount_total`, descuento de `total_details.amount_discount` y el código de `discounts[0].promotion_code.code`, total de `amount_total`, subtotal de `amount_subtotal`, y cada línea de `line_items` (título, `price.unit_amount`, cantidad, `metadata.productId` y `metadata.customization` del producto de la línea).

- [x] **Step 1: Fixture y tests que fallan** — `test/fixtures/checkout-session.ts` exporta `paidSession(overrides?)` con dos líneas (`Abanico` ×10 "Ana" y ×15 "Luis"), envío 0, descuento 500 con código `BODA10` y dirección de Madrid.

```ts
it('maps a paid session to an order with its lines', () => {
  const r = orderFromSession(paidSession())!
  expect(r.order).toMatchObject({ stripeSessionId: 'cs_test_1', customerEmail: 'ana@example.com', discountCode: 'BODA10', discountCents: 500 })
  expect(r.lines.map(l => [l.quantity, l.customization])).toEqual([[10, 'Ana'], [15, 'Luis']])
})
it('returns null while the payment is not confirmed', () => {
  expect(orderFromSession(paidSession({ payment_status: 'unpaid' }))).toBeNull()
})
it('creates the order only once for the same session', async () => {
  const db = await createTestDb()
  expect(await createOrder(db, orderFromSession(paidSession())!)).not.toBeNull()
  expect(await createOrder(db, orderFromSession(paidSession())!)).toBeNull()
  expect(await db.select().from(orders)).toHaveLength(1)
  expect(await db.select().from(orderLines)).toHaveLength(2)
})
it('formats order numbers and flags remote zones', () => {
  expect(formatOrderNumber(42)).toBe('ORI-00042')
  expect(['35001', '38200', '51001', '52001'].every(isRemoteZone)).toBe(true)
  expect(isRemoteZone('28001')).toBe(false)
  expect(isRemoteZone(null)).toBe(false)
})
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar**

`createOrder` en una transacción: insert de `orders` con `onConflictDoNothing({ target: orders.stripeSessionId }).returning()`; si no devuelve fila, `null` y no inserta líneas. El endpoint lee el cuerpo con `readRawBody(event, false)`, verifica con `stripe.webhooks.constructEvent(raw, header 'stripe-signature', stripeWebhookSecret)` (400 si falla) y atiende `checkout.session.completed` y `checkout.session.async_payment_succeeded`: recupera la sesión con los `expand` de arriba, llama a `orderFromSession` y a `createOrder`. Si el pedido es nuevo, envía los emails (Tarea 9: hasta entonces, nada). Responde 200 a cualquier otro evento. Un fallo al enviar emails se registra en el log y no cambia la respuesta (el pedido ya está guardado; un reintento de Stripe no lo duplicaría ni reenviaría los emails).

- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Verificar** — `stripe listen --forward-to localhost:8888/api/stripe/webhook` (poner el secreto que imprime en `NUXT_STRIPE_WEBHOOK_SECRET`), pagar un carrito y comprobar una fila en `orders` con sus líneas. `stripe events resend <evt_id>` → sigue habiendo una. Un POST sin firma → 400.
- [x] **Step 6: Commit** — `feat: create orders from the Stripe webhook`

---

### Task 9: Emails y formulario de contacto

**Files:**
- Create: `server/utils/mail.ts`, `server/lib/emails.ts`, `server/api/contact.post.ts`, `test/lib/emails.test.ts`
- Modify: `server/api/stripe/webhook.post.ts`, `app/pages/contacto.vue`, `package.json`

**Interfaces:**
- Consumes: `OrderWithLines`, `formatOrderNumber` (Tarea 8), `formatPrice`, `getSettings`.
- Produces:
  - `server/utils/mail.ts`: `sendMail(msg: { to: string; subject: string; html: string; replyTo?: string }): Promise<void>` (transporte `nodemailer` con `smtp.*` de `runtimeConfig`, `secure: port === 465`, `from` = `smtp.from`).
  - `server/lib/emails.ts`: `escapeHtml(s: string): string`; `type ContactMessage = { name: string; email: string; eventType: string; date: string; message: string }`; `orderReceivedEmail(order: OrderWithLines)`, `orderShippedEmail(order: OrderWithLines)`, `newOrderAdminEmail(order: OrderWithLines, adminUrl: string)`, `contactEmail(msg: ContactMessage)`, todas → `{ subject: string; html: string }`; `contactBodySchema` (zod: nombre 1–100, email válido, tipo ≤ 50, fecha ≤ 20, mensaje ≤ 5000, `botField` opcional).
  - `POST /api/contact` → `{ ok: true }`.

Asuntos, exactos: `Hemos recibido tu pedido ${num}`, `Tu pedido ${num} va de camino`, `Pedido nuevo ${num} (${formatPrice(total)})` y `Mensaje de ${name} desde la web`.

- [x] **Step 1: Tests que fallan**

```ts
it('escapes customer text in the order email', () => {
  const { html } = orderReceivedEmail(order({ lines: [line({ customization: '<b>Ana</b>' })] }))
  expect(html).toContain('&lt;b&gt;Ana&lt;/b&gt;')
  expect(html).not.toContain('<b>Ana</b>')
})
it('escapes the contact message', () => { /* '<script>x</script>' no aparece tal cual */ })
it('lists lines with customization, shipping, discount, total and address in the receipt', () => {})
it('includes the tracking number in the shipped email only when there is one', () => {})
it('links to the order in the admin email', () => { /* contiene 'https://x.test/admin/pedidos/42' */ })
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar** — `pnpm add nodemailer && pnpm add -D @types/nodemailer`. HTML sencillo con estilos en línea y los colores de la marca; sin dependencias de plantillas. Todo texto que venga del cliente pasa por `escapeHtml`.
- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Conectar**
  - Webhook: con un pedido nuevo, `orderReceivedEmail` al cliente y `newOrderAdminEmail` a `settings.notifyEmail` con `${siteUrl}/admin/pedidos/${id}`.
  - `POST /api/contact`: si `botField` trae algo, responde `{ ok: true }` sin enviar; si no, `contactEmail` a `settings.notifyEmail` con `replyTo` = email del cliente.
  - `contacto.vue`: fuera `data-netlify`, `netlify-honeypot` y `form-name`. Envío con `$fetch` y mensajes de enviando, enviado y error. El campo trampa sigue oculto (`bot-field` → `botField`).
- [x] **Step 6: Verificar** — con las credenciales SMTP reales en `.env`: un pago de prueba manda dos emails (cliente y Laura) desde `origiinalcreaciones@gmail.com`; el formulario de contacto llega con "responder a" el cliente; con el campo trampa relleno no llega nada. En Stripe, desactivar los recibos automáticos (*Settings → Customer emails*).
- [x] **Step 7: Commit** — `feat: send store emails over SMTP and own the contact form`

---

### Task 10: Acceso al panel con Google

**Files:**
- Create: `server/lib/admin-access.ts`, `server/middleware/admin.ts`, `server/routes/auth/google.get.ts`, `app/middleware/admin.ts`, `app/layouts/admin.vue`, `app/pages/admin/login.vue`, `app/pages/admin/index.vue`, `test/lib/admin-access.test.ts`
- Modify: `nuxt.config.ts`, `package.json`

**Interfaces:**
- Produces:
  - `parseAdminEmails(raw: string): string[]` (separadas por comas, `trim`, minúsculas, sin vacías).
  - `adminAccess(path: string, email: string | null, allowed: string[]): 'public' | 'allow' | 'unauthorized' | 'forbidden'` (`public` si la ruta no empieza por `/api/admin`).
  - Sesión de `nuxt-auth-utils`: `user: { email: string; name: string }`.
  - Páginas del panel: `definePageMeta({ layout: 'admin', middleware: 'admin' })`.

- [x] **Step 1: Tests que fallan**

```ts
const allowed = parseAdminEmails(' Origiinalcreaciones@gmail.com , ')
expect(allowed).toEqual(['origiinalcreaciones@gmail.com'])
expect(adminAccess('/api/products', null, allowed)).toBe('public')
expect(adminAccess('/api/admin/orders', null, allowed)).toBe('unauthorized')
expect(adminAccess('/api/admin/orders', 'otra@gmail.com', allowed)).toBe('forbidden')
expect(adminAccess('/api/admin/orders', 'OrigiinalCreaciones@gmail.com', allowed)).toBe('allow')
expect(adminAccess('/api/administrar', null, allowed)).toBe('public')
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar**

`pnpm add nuxt-auth-utils` y añadirlo a `modules`. `server/routes/auth/google.get.ts` con `defineOAuthGoogleEventHandler`: si `user.email_verified` y el email está en la lista → `setUserSession` y redirige a `/admin`; si no → no crea sesión y redirige a `/admin/login?error=1`. `server/middleware/admin.ts`: `getUserSession(event)`, `adminAccess(...)` con la lista de `runtimeConfig.adminEmails` en cada petición (quitar a alguien de la lista le quita el acceso sin esperar a que caduque su sesión); `unauthorized` → 401, `forbidden` → 403. `app/middleware/admin.ts`: sin `loggedIn` → `/admin/login`. Login: botón "Entrar con Google" a `/auth/google` y el error "Esta cuenta no tiene acceso al panel." si `?error=1`. Layout del panel: cabecera con "Origiinales · Panel", enlaces Pedidos, Productos, Categorías, Descuentos y Ajustes (menú desplegable en móvil, como en `default.vue`) y "Salir" (`useUserSession().clear()` y a `/admin/login`). `/admin` redirige a `/admin/pedidos`.

- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Verificar** — con el cliente OAuth de pruebas (URI de redirección `http://localhost:8888/auth/google`): entrar con la cuenta de la lista → panel; con otra cuenta → mensaje de error; `curl -i localhost:8888/api/admin/orders` → 401; `/admin/pedidos` sin sesión → `/admin/login`.
- [x] **Step 6: Commit** — `feat: protect the admin panel with Google sign-in`

---

### Task 11: Panel — categorías y ajustes

**Files:**
- Create: `server/lib/categories.ts`, `server/api/admin/categories/index.get.ts`, `index.post.ts`, `[id].patch.ts`, `[id].delete.ts`, `order.put.ts`, `server/api/admin/settings.get.ts`, `settings.put.ts`, `app/pages/admin/categorias.vue`, `app/pages/admin/ajustes.vue`, `test/lib/categories.test.ts`

**Interfaces:**
- Consumes: `getSettings`, `updateSettings` (Tarea 4); `slugify` (se crea aquí y la reutiliza la Tarea 12).
- Produces:
  - `server/lib/categories.ts`: `slugify(text: string): string` (minúsculas, sin tildes, `ñ` → `n`, todo lo que no sea `a-z0-9` → `-`, sin guiones repetidos ni en los extremos); `createCategory(db, name: string)` (slug único: añade `-2`, `-3`… si ya existe; posición al final); `renameCategory(db, id, name)` (no cambia el slug, para no romper enlaces); `deleteCategory(db, id)`; `reorderCategories(db, ids: number[])` (`position` = índice).
  - `settingsInputSchema` (zod): `shippingCents` int ≥ 0, `freeShippingThresholdCents` int ≥ 0, `whatsappNumber` solo dígitos (vacío permitido), `notifyEmail` email.

- [x] **Step 1: Tests que fallan**

```ts
expect(slugify('Bodas y Comuniones')).toBe('bodas-y-comuniones')
expect(slugify('  Año ñoño!! ')).toBe('ano-nono')
it('makes slugs unique', async () => { /* dos 'Bodas' → 'bodas' y 'bodas-2' */ })
it('deletes a category without deleting its products', async () => {})
it('reorders categories', async () => { /* listCategories sigue el orden nuevo */ })
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar la lógica y los endpoints** — validación con zod en cada endpoint.
- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Pantallas**
  - Categorías: lista con renombrar en línea, subir y bajar (botones con `aria-label`, no arrastrar) y borrar con `confirm()`: "Se quitará de los productos que la tienen. Los productos no se borran."
  - Ajustes: precio de envío y umbral de envío gratis en euros (`parseEuros`, con el error "Escribe un importe, por ejemplo 4,95"), WhatsApp ("solo números, con el 34 delante") y email de avisos.
- [x] **Step 6: Verificar** — cambiar el umbral a 60 € en el panel → la ficha de producto y el carrito dicen "desde 60,00 €" sin redesplegar; borrar una categoría → sus productos siguen en "Todos".
- [x] **Step 7: Commit** — `feat: manage categories and store settings from the panel`

---

### Task 12: Panel — productos y fotos

**Files:**
- Create: `server/lib/products.ts`, `server/api/admin/products/index.get.ts`, `index.post.ts`, `[id].get.ts`, `[id].patch.ts`, `[id].delete.ts`, `[id]/images.post.ts`, `[id]/images/[imageId].delete.ts`, `[id]/images/order.put.ts`, `app/pages/admin/productos/index.vue`, `app/pages/admin/productos/[id].vue`, `app/components/admin/RichTextEditor.vue`, `app/components/admin/ProductImages.vue`, `test/lib/products.test.ts`
- Modify: `scripts/lib/contentful-map.ts` (pasar la descripción por `sanitizeDescription`)

**Interfaces:**
- Consumes: `slugify` (Tarea 11), `saveImage`, `deleteImages`, `checkImageUpload` (Tarea 2), `parseEuros`, `imageUrl`.
- Produces:
  - `sanitizeDescription(html: string): string` (`sanitize-html`; etiquetas permitidas: `p`, `br`, `strong`, `em`, `ul`, `ol`, `li`, `a`; en `a` solo `href` con esquemas `http`, `https` y `mailto`, más `target="_blank"` y `rel="noopener noreferrer"` añadidos).
  - `productInputSchema` (zod): `title` 1–200, `slug` opcional (si viene vacío, `slugify(title)`), `priceCents` int ≥ 1, `descriptionHtml` string, `isCustomizable` bool, `minQuantity` int ≥ 1, `maxQuantity` int ≥ `minQuantity` o `null`, `visible` bool, `categoryIds` int[].
  - `createProduct(db, input)`, `updateProduct(db, id, input)` (409 con "Ya hay un producto con esa dirección" si el slug choca), `deleteProduct(db, id): Promise<string[]>` (devuelve las claves de blob para borrarlas), `listAllProducts(db)` (también los ocultos), `getProductForAdmin(db, id)`.

- [x] **Step 1: Tests que fallan**

```ts
expect(sanitizeDescription('<p onclick="x()">Hola <script>a()</script><strong>ya</strong></p>')).toBe('<p>Hola <strong>ya</strong></p>')
expect(sanitizeDescription('<a href="javascript:alert(1)">x</a>')).not.toContain('javascript:')
it('rejects a maximum below the minimum', () => { /* productInputSchema.safeParse({ ..., minQuantity: 10, maxQuantity: 5 }).success === false */ })
it('saves the product with its categories and replaces them on update', async () => {})
it('returns the blob keys of a deleted product and keeps its order lines', async () => { /* order_lines.product_id pasa a null */ })
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar la lógica y los endpoints** — `pnpm add sanitize-html && pnpm add -D @types/sanitize-html`. Subida de fotos: `readMultipartFormData`, varias a la vez, cada una revisada con `checkImageUpload` (400 con el mensaje si falla), añadidas al final. Al borrar una foto o un producto se borran también sus blobs.
- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Pantallas**
  - Listado: foto, título, precio, categorías, interruptor de visible y buscador por título. En móvil, tarjetas en vez de tabla. Botón "Nuevo producto" a `/admin/productos/nuevo`.
  - Ficha (`[id].vue`, con `id === 'nuevo'` para crear): título, precio en euros, editor de descripción, casillas de categorías, personalizable, cantidad mínima y máxima (vacía = sin máximo), visible. Borrar con `confirm()`.
  - `RichTextEditor.vue`: Tiptap (`pnpm add @tiptap/vue-3 @tiptap/starter-kit @tiptap/pm`) con botones de negrita, cursiva, lista, lista numerada y enlace (pide la URL con `prompt()`). `v-model` de HTML. Solo en cliente (`<ClientOnly>`).
  - `ProductImages.vue`: miniaturas, subir (input `accept="image/jpeg,image/png,image/webp"` múltiple, con el progreso visible), mover a la izquierda o a la derecha, "Hacer principal" (la pasa a la posición 0) y borrar. Solo cuando el producto ya existe; al crear, primero se guarda.
- [x] **Step 6: Verificar** — crear un producto con dos categorías y tres fotos, cambiar la principal y ocultarlo/mostrarlo: la tienda lo refleja al recargar. Pegar en el editor un texto con un `<script>`: no llega a la web.
- [x] **Step 7: Commit** — `feat: manage products and photos from the panel`

---

### Task 13: Panel — pedidos y devoluciones

**Files:**
- Create: `server/lib/refunds.ts`, `server/api/admin/orders/index.get.ts`, `[id].get.ts`, `[id].patch.ts`, `[id]/refunds.post.ts`, `app/pages/admin/pedidos/index.vue`, `app/pages/admin/pedidos/[id].vue`, `test/lib/refunds.test.ts`
- Modify: `server/lib/orders.ts` (`listOrders`, `updateOrder`), `test/lib/orders.test.ts`

**Interfaces:**
- Consumes: `getOrder`, `ORDER_STATUSES`, `ORDER_STATUS_LABELS`, `isRemoteZone`, `formatOrderNumber` (Tarea 8); `orderShippedEmail`, `sendMail` (Tarea 9); `useStripe`.
- Produces:
  - `listOrders(db, status?: OrderStatus)` (lo más nuevo primero; número, fecha, cliente, total, estado y zona remota).
  - `updateOrder(db, id, patch: { status?: OrderStatus; trackingNumber?: string | null; internalNotes?: string }): Promise<{ order: OrderWithLines; becameShipped: boolean }>`.
  - `refundableCents(totalCents: number, refunds: { amountCents: number }[]): number`; `validateRefund(amountCents: number, refundable: number): string | null`.
  - `GET /api/admin/orders/:id` → `OrderWithLines & { refunds, refundableCents }`.

- [x] **Step 1: Tests que fallan**

```ts
expect(refundableCents(5000, [{ amountCents: 2000 }, { amountCents: 1000 }])).toBe(2000)
expect(validateRefund(2001, 2000)).toBe(`No se puede devolver más de ${formatPrice(2000)}.`)
expect(validateRefund(0, 2000)).toBe('El importe tiene que ser mayor que 0.')
expect(validateRefund(2000, 2000)).toBeNull()
it('reports becameShipped only on the transition into enviado', async () => { /* pagado→enviado true; enviado→enviado false; cambiar solo notas false */ })
it('filters orders by status, newest first', async () => {})
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar**
  - `PATCH`: si `becameShipped`, envía `orderShippedEmail` al cliente (un fallo de email se avisa en la respuesta, `emailError: true`, sin deshacer el cambio).
  - `POST refunds` `{ amountCents, reason }`: lee las devoluciones del pedido, `validateRefund` (400 si falla), `stripe.refunds.create({ payment_intent: order.stripePaymentIntentId, amount })`, guarda la fila en `refunds` con el `stripe_refund_id`. Si Stripe falla, 502 con su mensaje y no se guarda nada.
- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Pantallas**
  - Listado con pestañas por estado (más "Todos") y tarjetas en móvil: número, fecha, cliente, total, estado y una etiqueta "Revisar envío (Canarias/Ceuta/Melilla)" si `isRemoteZone`.
  - Detalle: líneas con su personalización bien visible, cliente (email y teléfono como enlaces `mailto:` y `tel:`), dirección, envío, descuento y total; selector de estado; número de seguimiento; notas internas (se guardan con un botón); bloque de devoluciones con lo ya devuelto, lo que queda, importe (en euros, "todo" por defecto), motivo y botón "Devolver" con `confirm()` que repite el importe. Desactivado mientras espera.
- [x] **Step 6: Verificar** — con un pedido de prueba: pasarlo a `enviado` con seguimiento → llega el email; volver a guardar → no llega otro; devolver 1 € y luego el resto → en Stripe aparecen dos devoluciones; intentar devolver 1 céntimo más → error y nada en Stripe. Un pedido con código postal 35001 sale marcado.
- [x] **Step 7: Commit** — `feat: manage orders and refunds from the panel`

---

### Task 14: Panel — códigos de descuento

**Files:**
- Create: `server/lib/discounts.ts`, `server/api/admin/discounts/index.get.ts`, `index.post.ts`, `[id].patch.ts`, `app/pages/admin/descuentos.vue`, `test/lib/discounts.test.ts`

**Interfaces:**
- Consumes: `useStripe`, `parseEuros`, `formatPrice`.
- Produces:
  - `discountInputSchema` (zod): `code` 3–30, `[A-Z0-9_-]`, se pasa a mayúsculas; `kind: 'percent' | 'amount'`; `value` int (porcentaje 1–100, o céntimos ≥ 1); `expiresAt` fecha ISO opcional (tiene que ser futura); `maxRedemptions` int ≥ 1 opcional; `minimumCents` int ≥ 1 opcional.
  - `toStripeParams(input): { coupon: Stripe.CouponCreateParams; promotionCode: Omit<Stripe.PromotionCodeCreateParams, 'promotion'> }`.
  - `type DiscountView = { id: string; code: string; active: boolean; kind: 'percent' | 'amount'; value: number; timesRedeemed: number; maxRedemptions: number | null; expiresAt: string | null; minimumCents: number | null }`; `toDiscountView(pc: Stripe.PromotionCode): DiscountView`.

Con la API actual de Stripe (desde `2025-09-30.clover`) el cupón se pasa en `promotion: { type: 'coupon', coupon: couponId }` y al listar hay que expandir `data.promotion.coupon`. Comprobadlo con los tipos del SDK instalado.

- [x] **Step 1: Tests que fallan**

```ts
expect(toStripeParams(input({ kind: 'percent', value: 10 })).coupon).toEqual({ percent_off: 10, duration: 'once', name: 'BODA10' })
expect(toStripeParams(input({ kind: 'amount', value: 500 })).coupon).toEqual({ amount_off: 500, currency: 'eur', duration: 'once', name: 'BODA10' })
expect(toStripeParams(input({ expiresAt: '2027-06-30T23:59:59Z', maxRedemptions: 20, minimumCents: 3000 })).promotionCode)
  .toMatchObject({ code: 'BODA10', expires_at: 1814399999, max_redemptions: 20, restrictions: { minimum_amount: 3000, minimum_amount_currency: 'eur' } })
expect(discountInputSchema.safeParse({ ...valid, kind: 'percent', value: 150 }).success).toBe(false)
expect(toDiscountView(promotionCodeFixture).timesRedeemed).toBe(3)
```

- [x] **Step 2: Ejecutar y ver que falla** — FAIL.
- [x] **Step 3: Implementar** — `GET` lista los códigos (`stripe.promotionCodes.list({ limit: 100, expand: ['data.promotion.coupon'] })`); `POST` crea el cupón y luego el código (si el código ya existe, Stripe da error: 409 con "Ese código ya existe."); `PATCH { active }` → `stripe.promotionCodes.update(id, { active })`.
- [x] **Step 4: Tests en verde** — PASS.
- [x] **Step 5: Pantalla** — lista con código, descuento (`10 %` o `5,00 €`), usos (`3 / 20` o `3`), caducidad, mínimo e interruptor activo/inactivo; formulario para crear uno con importes en euros. Nota fija: "Los códigos no hacen gratis el envío."
- [x] **Step 6: Verificar** — crear `PRUEBA10` (10 %), usarlo en un pago de prueba → el pedido guarda `discountCode` y `discountCents`, y el panel marca 1 uso; desactivarlo → Stripe lo rechaza en el pago.
- [x] **Step 7: Commit** — `feat: manage discount codes as Stripe promotion codes`

---

### Task 15: Textos legales

**Files:**
- Create: `app/pages/legal/aviso-legal.vue`, `app/pages/legal/privacidad.vue`, `app/pages/legal/cookies.vue`, `app/pages/legal/condiciones-de-venta.vue`
- Modify: `app/layouts/default.vue` (enlaces en el pie)

- [x] **Step 1: Escribir las cuatro plantillas** en el estilo de las páginas actuales (título `font-serif`, texto `prose`). Cada dato que tiene que poner Laura va como `<mark class="bg-yellow-200">[RELLENAR: NIF]</mark>` (nombre o razón social, NIF, dirección, email, plazos de preparación y envío, precio de envío, transportista). Las condiciones de venta cubren precios con IVA incluido, pago, envíos solo a España, plazos, devoluciones (14 días) y la excepción al desistimiento de los productos personalizados (art. 103.c del TRLGDCU). La de cookies dice que solo se usan cookies técnicas (la sesión del panel y el carrito en `localStorage`). Al principio de cada una, un aviso: "Plantilla pendiente de revisión. No es asesoramiento legal."
- [x] **Step 2: Pie** — enlaces a las cuatro páginas debajo del copyright.
- [x] **Step 3: Verificar** — `pnpm lint`; las cuatro rutas cargan y los huecos se ven resaltados; el enlace de condiciones de la página de pago de Stripe lleva a `/legal/condiciones-de-venta`.
- [x] **Step 4: Commit** — `docs: add legal page templates`

---

### Task 16: Quitar Contentful y Snipcart, y documentación

**Files:**
- Modify: `nuxt.config.ts`, `app/app.vue`, `app/assets/css/main.css`, `package.json`, `README.md`
- Delete: `app/components/ProductButton.vue`, `app/components/ProductDetail.vue`
- Create: `docs/apertura.md`

- [x] **Step 1: Quitar restos** — script y CSS de Snipcart en `nuxt.config.ts`; `runtimeConfig.public.snipcartKey`, `contentfulSpaceId` y `contentfulAccessToken`; el `div#snipcart` y su `script` en `app.vue`; el bloque de Snipcart de `main.css`; los dos componentes. `contentful` y `@contentful/rich-text-html-renderer` pasan a `devDependencies` (los usa el script de migración, que se queda hasta migrar en producción).
- [x] **Step 2: Comprobar que no queda nada** — Run: `grep -rniE 'snipcart|contentful|data-netlify' app nuxt.config.ts` · Expected: sin resultados.
- [x] **Step 3: README** — cómo arrancar en local (`netlify dev`, `stripe listen …`), variables (remite a `.env.example`), tests, migración y cómo dar acceso al panel a otra cuenta (`NUXT_ADMIN_EMAILS`).
- [x] **Step 4: `docs/apertura.md`** — la lista de apertura de la spec convertida en casillas: claves reales de Stripe y webhook de producción (`checkout.session.completed` y `checkout.session.async_payment_succeeded`), URL de condiciones en Stripe, recibos de Stripe desactivados, formas de pago que quiera Laura (PayPal, Bizum) activadas en Stripe, textos legales revisados y completados, regla de envío definitiva en Ajustes, WhatsApp real en Ajustes, dominio (URLs de OAuth, `NUXT_SITE_URL`, webhook), SMTP de empresa con SPF y DKIM si lo hay, ejecutar la migración en producción y luego borrar el script y las dependencias de Contentful.
- [x] **Step 5: Verificación final** — `pnpm test && pnpm typecheck && pnpm lint && pnpm build`, todo en verde. Recorrido completo con `netlify dev`: tienda → carrito → pago de prueba con código de descuento → emails → pedido en el panel → enviado → devolución parcial.
- [x] **Step 6: Commit** — `chore: remove Contentful and Snipcart`
