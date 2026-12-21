# Origiinales

Tienda online de productos personalizados para eventos. Nuxt 4 + Tailwind 4 + TypeScript, desplegada en Netlify.

## Arquitectura

- **Catálogo y pedidos**: Netlify Database (Postgres) con Drizzle.
- **Fotos**: Netlify Blobs, servidas con Netlify Image CDN.
- **Pago**: Stripe Checkout; los pedidos se crean desde el webhook.
- **Panel `/admin`**: login con Google (nuxt-auth-utils), productos, categorías, pedidos, devoluciones, descuentos y ajustes.
- **Emails**: SMTP (Nodemailer) con la cuenta de Google de la tienda.

`nuxt-auth-utils` está fijado en 0.5.28 hasta que se use Nuxt >= 4.6.

## Arrancar en local

Requiere `netlify-cli` y `stripe` CLI, con el sitio de Netlify enlazado.

```bash
pnpm install
cp .env.example .env   # rellenar las variables
netlify dev            # http://localhost:8888
stripe listen --forward-to localhost:8888/api/stripe/webhook
```

`stripe listen` imprime el `whsec_...` que va en `NUXT_STRIPE_WEBHOOK_SECRET`. Todas las variables están documentadas en `.env.example`.

## Comandos

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Migraciones de base de datos

Tras cambiar `server/db/schema.ts`, `pnpm db:generate`. Netlify aplica las migraciones al desplegar: no hacer push ni migrate a mano. El seed de `settings` está añadido a mano en la migración inicial; los seeds nuevos también van a mano.

## Migración desde Contentful

```bash
pnpm migrate:contentful
```

Necesita `NETLIFY_DB_URL`, `NETLIFY_SITE_ID`, `NETLIFY_AUTH_TOKEN` y las variables `NUXT_CONTENTFUL_*` (solo para este script). Volver a ejecutarla sobrescribe los campos de los productos con los de Contentful: ejecutarla solo antes del lanzamiento.

## Dar acceso al panel a otra cuenta

Añadir su email de Google a `NUXT_ADMIN_EMAILS` (separados por comas) en las variables de entorno de Netlify y volver a desplegar.

## Apertura

Ver `docs/apertura.md`.
