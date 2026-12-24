# Puesta en marcha y apertura

## 1. Puesta en marcha y comprobaciones

### Netlify, base de datos y Blobs

- [ ] Crear Netlify Database y Blobs en el sitio de Netlify y enlazar el sitio en local.
- [ ] Variables de entorno en Netlify (ver `.env.example`), incluida `NUXT_APP_SECRET` (`openssl rand -base64 32`): sin ella, el login del panel da error 500.
- [ ] Node 24 en Netlify: lo fija `.nvmrc` para la compilación y las funciones. Comprueba que no exista la variable `AWS_LAMBDA_JS_RUNTIME`, que cambiaría la versión de las funciones.
- [ ] Desplegar y comprobar que las migraciones de `netlify/database/migrations` se aplican, incluido el seed de ajustes.
- [ ] Con `netlify dev` o desplegado, `/.netlify/images?url=/img/<clave>&w=200` redimensiona una foto real.
- [ ] Revisar en local el catálogo migrado (`pnpm migrate:contentful --local`, ver README): textos, precios, categorías y fotos.

### Stripe

- [ ] Laura crea su cuenta de Stripe con su NIF.
- [ ] Activar las formas de pago que quiera (tarjeta, y PayPal o Bizum si los quiere).
- [ ] Desactivar los recibos automáticos de Stripe (los emails los envía la tienda).
- [ ] Poner la URL de condiciones de venta en Stripe: `/legal/condiciones-de-venta`.
- [ ] Crear el webhook con los eventos `checkout.session.completed` y `checkout.session.async_payment_succeeded`; en local, `stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded --forward-to localhost:8888/api/stripe/webhook`.
- [ ] Pago de prueba (4242 4242 4242 4242): pide dirección y teléfono, muestra la opción de envío y crea un único pedido con sus líneas.
- [ ] Cancelar el pago vuelve a `/carrito?cancelado=1`.
- [ ] Un precio manipulado en el localStorage se ignora.
- [ ] Cargar `/pedido/recibido` directamente vacía el carrito.
- [ ] `stripe events resend` sobre el evento sigue dejando un solo pedido.
- [ ] POST sin firma al webhook devuelve 400.
- [ ] Pago asíncrono (tipo Bizum): completado sin pagar no crea pedido; `async_payment_succeeded` sí.
- [ ] Un código del 100 % crea el pedido con el payment intent nulo.
- [ ] Crear el código `PRUEBA10` (10 %), usarlo en un pago de prueba: el pedido guarda código y descuento y el panel cuenta 1 uso.
- [ ] Desactivar el código: Stripe lo rechaza en el pago.
- [ ] Confirmar el código y el texto del error al crear un código duplicado.
- [ ] Reembolso parcial de 1 € y luego del resto: dos reembolsos en Stripe; un céntimo de más da error y no toca Stripe.

### Google

- [ ] Activar la verificación en dos pasos en `origiinalcreaciones@gmail.com`.
- [ ] Crear la contraseña de aplicación para SMTP.
- [ ] Crear el cliente OAuth en Google Cloud con redirección `http://localhost:8888/auth/google` y la URL de producción `/auth/google`.
- [ ] La cuenta de la lista entra al panel; otra cuenta da error; cancelar el consentimiento da error.
- [ ] `curl /api/admin/orders` sin sesión devuelve 401 y `/admin/pedidos` sin sesión redirige a `/admin/login`.
- [ ] Una cuenta retirada de la lista ve "Tu cuenta ya no tiene acceso al panel.".

### Email

- [ ] Un pago de prueba envía 2 emails desde `origiinalcreaciones@gmail.com`.
- [ ] El email del formulario de contacto responde al cliente (reply-to) y el campo trampa no envía nada.
- [ ] Pedido a "enviado" con seguimiento: el email sale una vez; guardar de nuevo no envía otro.

### Tienda

- [ ] `/tienda`: lista, filtros y búsqueda con los datos migrados; un producto oculto da 404; galería y enlaces de WhatsApp correctos.
- [ ] Carrito: líneas iguales se fusionan, el mínimo se aplica entre líneas, recargar conserva el carrito, el contador del encabezado cuenta bien y al llegar al máximo el botón se desactiva con aviso.
- [ ] Las 4 páginas legales abren con los huecos resaltados; la descripción de producto y las páginas legales se ven bien con la tipografía.

### Panel

- [ ] Umbral de 60 € en Ajustes: ficha y carrito dicen "desde 60,00 €".
- [ ] Borrar una categoría deja sus productos en Todos.
- [ ] Crear producto con 2 categorías y 3 fotos (una de móvil de más de 6 MB), cambiar la principal, ocultar y mostrar: la tienda lo refleja.
- [ ] Un `<script>` pegado en el editor no llega a la tienda; el editor Tiptap funciona en móvil.
- [ ] El código postal 35001 se marca en el pedido.
- [ ] Recorrido completo con `netlify dev`: tienda, carrito, pago de prueba con código de descuento, emails, pedido en el panel, enviado, devolución parcial.

## 2. Apertura

- [ ] Claves reales de Stripe y webhook de producción (`checkout.session.completed` y `checkout.session.async_payment_succeeded`) en las variables de Netlify.
- [ ] Textos legales revisados y completados con los datos de Laura (nombre o razón social, NIF, dirección).
- [ ] Completar el desistimiento en Condiciones de venta: reembolso en 14 días desde el aviso, plazo para devolver el envío y modelo de formulario de desistimiento.
- [ ] Regla de envío definitiva en Ajustes.
- [ ] WhatsApp real en Ajustes.
- [ ] Dominio: URLs de OAuth de Google, `NUXT_SITE_URL` y webhook de Stripe actualizados.
- [ ] Correo de empresa, si lo hay: remitente SMTP, `NUXT_ADMIN_EMAILS`, y registros SPF y DKIM en el DNS.
- [ ] Ejecutar `pnpm migrate:contentful` en producción y después borrar `scripts/migrate-contentful.ts` (y su `lib`, tests y script de `package.json`) y las dependencias `contentful` y `@contentful/rich-text-html-renderer`, además de las variables `NUXT_CONTENTFUL_*`.
