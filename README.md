# Origiinales

Tienda online de productos personalizados para eventos. Nuxt 4 + Tailwind 4 + TypeScript, desplegada en Netlify.

## Arquitectura

- **Catálogo y pedidos**: Netlify Database (Postgres) con Drizzle.
- **Fotos**: Netlify Blobs, servidas con Netlify Image CDN.
- **Pago**: Stripe Checkout; los pedidos se crean desde el webhook.
- **Panel `/admin`**: login con Google (nuxt-auth-utils), productos, categorías, pedidos, devoluciones, descuentos y ajustes.
- **Emails**: SMTP (Nodemailer) con la cuenta de Google de la tienda.

## Arrancar en local

Requiere Node 24 o superior (ver `.nvmrc`), pnpm y [Netlify CLI](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/) (`pnpm add -g netlify-cli`). No hace falta enlazar el sitio ni iniciar sesión en Netlify.

```bash
pnpm install
cp .env.example .env                      # rellenar las variables
netlify dev --offline                     # http://localhost:8888
netlify database migrations apply         # en otra terminal, con netlify dev arrancado
```

Abre siempre `http://localhost:8888`, no el puerto 3000 de Nuxt. `pnpm dev` arranca solo Nuxt, sin la base de datos, las fotos ni el CDN de imágenes de Netlify.

`netlify dev` levanta una base de datos Postgres local y un almacén de fotos local, separados de producción. La base de datos empieza vacía, solo con los ajustes por defecto, así que los productos y categorías se crean desde `/admin`. Cada vez que haya migraciones nuevas, vuelve a ejecutar `netlify database migrations apply`. Para borrar la base de datos local y empezar de cero, ejecuta `netlify database reset`.

Qué hace falta en `.env` para cada parte:

- **Panel `/admin`**: `NUXT_ADMIN_EMAILS` y el cliente OAuth de Google, con `http://localhost:8888/auth/google` entre sus URI de redirección autorizadas. `NUXT_APP_SECRET` es opcional en local: si falta, Nuxt genera una clave y avisa.
- **Pago**: `NUXT_STRIPE_SECRET_KEY` en modo test y, en otra terminal:

  ```bash
  stripe listen --forward-to localhost:8888/api/stripe/webhook
  ```

  `stripe listen` imprime el `whsec_...` que va en `NUXT_STRIPE_WEBHOOK_SECRET`. Sin él no se crean los pedidos.
- **Emails**: las variables `NUXT_SMTP_*`. Si faltan, falla el envío del formulario de contacto y de los emails de pedido.

Todas las variables están documentadas en `.env.example`.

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
