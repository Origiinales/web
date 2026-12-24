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

`netlify dev` levanta una base de datos Postgres local y un almacén de fotos local, separados de producción. La base de datos empieza vacía, solo con los ajustes por defecto. Para cargar el catálogo de Contentful, ver [Migración desde Contentful](#migración-desde-contentful). Cada vez que haya migraciones nuevas, vuelve a ejecutar `netlify database migrations apply`. Para borrar la base de datos local y empezar de cero, ejecuta `netlify database reset`.

Qué hace falta en `.env` para cada parte:

- **Panel `/admin`**: `NUXT_ADMIN_EMAILS` y el cliente OAuth de Google, con `http://localhost:8888/auth/google` entre sus URI de redirección autorizadas. `NUXT_APP_SECRET` es opcional en local: si falta, Nuxt genera una clave y avisa. Para entrar sin Google, pon `NUXT_PUBLIC_DEV_LOGIN=true`: entras directamente con el primer email de `NUXT_ADMIN_EMAILS`. Solo funciona con `netlify dev` o `pnpm dev`, nunca en un build de producción.
- **Pago**: `NUXT_STRIPE_SECRET_KEY` en modo test y, en otra terminal:

  ```bash
  stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded --forward-to localhost:8888/api/stripe/webhook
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

Copia las categorías, los productos y sus fotos desde Contentful. Necesita las variables `NUXT_CONTENTFUL_*` en `.env` (solo las usa este script).

**En local**, con `netlify dev` arrancado y las migraciones aplicadas:

```bash
pnpm migrate:contentful --local
```

Escribe en la base de datos y el almacén de fotos locales de `netlify dev`.

**En producción**, después del primer despliegue (que es el que crea las tablas):

```bash
pnpm migrate:contentful
```

Necesita además `NETLIFY_DB_URL` (la de producción), `NETLIFY_SITE_ID` y `NETLIFY_AUTH_TOKEN`.

Se puede volver a ejecutar: actualiza los textos, precios y categorías de los productos que ya existen, pero no vuelve a descargar las fotos de un producto que ya tiene fotos, ni borra lo que se haya borrado en Contentful. En producción también machaca lo que Laura haya cambiado desde el panel: ejecutarla solo antes del lanzamiento.

Las fotos de móvil que vienen tumbadas (con la orientación en los datos EXIF) se guardan ya giradas. Para enderezar las fotos de una migración anterior a ese cambio: `pnpm fix:image-orientation --local` (o sin `--local` en producción, con las mismas variables que la migración). Solo toca las fotos que lo necesitan, así que se puede repetir.

## Dar acceso al panel a otra cuenta

Añadir su email de Google a `NUXT_ADMIN_EMAILS` (separados por comas) en las variables de entorno de Netlify y volver a desplegar.

## Apertura

Ver `docs/apertura.md`.
