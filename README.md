# Origiinales

Tienda online de productos personalizados para eventos. Nuxt 4 + Tailwind 4 + TypeScript, desplegada en Netlify.

## Arquitectura

- **Catálogo y pedidos**: Neon (Postgres) con Drizzle. Dos proyectos: `origiinales` (producción) y `origiinales-dev` (local y vistas previas de las PR).
- **Fotos**: Netlify Blobs, servidas con Netlify Image CDN.
- **Pago**: Stripe Checkout; los pedidos se crean desde el webhook.
- **Panel `/admin`**: login con Google (nuxt-auth-utils), productos, categorías, pedidos, devoluciones, descuentos y ajustes.
- **Emails**: SMTP (Nodemailer) con la cuenta de Google de la tienda.

## Arrancar en local

Requiere Node 26 o superior (ver `.nvmrc`), pnpm y [Netlify CLI](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/) (`pnpm add -g netlify-cli`). No hace falta enlazar el sitio ni iniciar sesión en Netlify, pero sí la clave de conexión del proyecto `origiinales-dev` de Neon.

```bash
pnpm install
cp .env.example .env                      # rellenar las variables
pnpm db:migrate                           # crea o actualiza las tablas en origiinales-dev
netlify dev --offline                     # http://localhost:8888
```

Abre siempre `http://localhost:8888`, no el puerto 3000 de Nuxt. `pnpm dev` arranca solo Nuxt, sin las fotos ni el CDN de imágenes de Netlify.

`NUXT_DATABASE_URL` en `.env` apunta siempre a `origiinales-dev`, nunca a producción. Esa base de datos la comparten local y las vistas previas. `netlify dev` usa un almacén de fotos local; las que faltan se copian de la web publicada la primera vez que se ven. Cada vez que haya migraciones nuevas, vuelve a ejecutar `pnpm db:migrate`.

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

## Despliegues

Cada publicación en producción cuesta 15 créditos de Netlify; las vistas previas de las PR, ninguno. Conviene juntar cambios en una PR y probarlos en su vista previa. Si solo cambian `docs`, `test`, `.github` o ficheros `.md`, Netlify no despliega (`ignore` en `netlify.toml`).

## Migraciones de base de datos

Tras cambiar `server/db/schema.ts`, `pnpm db:generate`. El build de Netlify las aplica con `pnpm db:migrate`, en `origiinales` al publicar y en `origiinales-dev` en las vistas previas: no hacer push ni migrate a mano en producción. El seed de `settings` está añadido a mano en la migración inicial; los seeds nuevos también van a mano.

## Copia del catálogo

La tienda lee productos, categorías y ajustes de una copia en Netlify Blobs, para que las visitas no enciendan Neon. Cada despliegue tiene la suya. Se renueva al guardar en el panel y, como mucho, cada 24 horas: un cambio hecho a mano en Neon puede tardar ese tiempo en verse. El panel y el pago leen siempre la base de datos. En local no se usa.

## Copias de seguridad

Cada noche a las 3:00 UTC, `netlify/functions/backup.ts` guarda toda la base de datos de producción en el almacén privado `backups` de Netlify Blobs, con la fecha como clave. Se conservan 30 días. Contienen datos de clientes: no subirlas al repositorio, que es público. En Netlify, Logs & metrics → Functions → `backup` muestra las ejecuciones y permite lanzar una a mano.

Para restaurar una:

1. Descargarla: `netlify blobs:get backups 2026-12-25 --output copia.json`, con el sitio enlazado, o desde Blobs en el panel de Netlify.
2. Crear un proyecto vacío en Neon y aplicar las migraciones con `NUXT_DATABASE_URL` apuntando a él: `pnpm db:migrate`.
3. En su SQL Editor, `create table backup as select $copia$ ...contenido del fichero... $copia$::json as data;`, después el contenido de `server/db/restore.sql` y, por último, `drop table backup;`.
4. Cambiar `NUXT_DATABASE_URL` en Netlify (Production) y volver a desplegar.

## Dar acceso al panel a otra cuenta

Añadir su email de Google a `NUXT_ADMIN_EMAILS` (separados por comas) en las variables de entorno de Netlify y volver a desplegar.

## Apertura

Ver `docs/apertura.md`.
