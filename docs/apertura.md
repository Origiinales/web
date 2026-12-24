# Puesta en marcha y apertura

Las casillas marcadas el 24-12-2026 se comprobaron en la web publicada o en local, con Stripe en modo de pruebas.

## 1. Puesta en marcha y comprobaciones

### Netlify, base de datos y Blobs

- [x] Crear Netlify Database y Blobs en el sitio de Netlify y enlazar el sitio en local.
- [ ] Variables de entorno en Netlify (ver `.env.example`), incluida `NUXT_APP_SECRET` (`openssl rand -base64 32`): sin ella, el login del panel da error 500.
- [ ] Node 26 en Netlify: lo fija `.nvmrc` para la compilación y las funciones. Comprueba que no exista la variable `AWS_LAMBDA_JS_RUNTIME`, que cambiaría la versión de las funciones.
- [x] Desplegar y comprobar que las migraciones se aplican, incluido el seed de ajustes.
- [x] Con `netlify dev` o desplegado, `/.netlify/images?url=/img/<clave>&w=200` redimensiona una foto real.
- [ ] Desplegado, las fotos se siguen viendo, `/img/..%5Csite:product-images` da 404 y el sexto mensaje de contacto seguido desde la misma conexión da el aviso de demasiados intentos.
- [ ] Revisar en producción el catálogo migrado de Contentful: textos, precios, categorías y fotos.

### Pasar la base de datos a Neon

Hacerlo antes de fusionar la rama `neon-database`, en este orden.

- [ ] Crear en Neon dos proyectos gratuitos, `origiinales` y `origiinales-dev`, en **AWS US East 2 (Ohio)**, la región de las funciones de Netlify. La región no se puede cambiar después.
- [ ] En los dos, fijar el tamaño máximo de cómputo en 0,25 CU: así los 100 CU-horas gratis dan 400 horas al mes.
- [ ] En Netlify, crear `NUXT_DATABASE_URL` con un valor por contexto: `origiinales` en Production y `origiinales-dev` en Deploy Previews y Branch deploys. Usar la clave de conexión directa (sin "Connection pooling"). Nunca un único valor para todos: las vistas previas aplicarían sus migraciones en producción.
- [ ] Poner la de `origiinales-dev` en `.env`.
- [ ] Crear las tablas y copiar catálogo y ajustes, una vez por proyecto. Los pedidos de prueba no se copian. No editar el catálogo en el panel hasta publicar.

  ```bash
  read -rs NETLIFY_DB_URL      # pegar la de producción de Netlify (Database → Manage branches)
  read -rs NUXT_DATABASE_URL   # pegar la del proyecto de Neon
  export NETLIFY_DB_URL NUXT_DATABASE_URL
  pnpm db:migrate
  docker run --rm -e NETLIFY_DB_URL postgres:18 sh -c 'pg_dump "$NETLIFY_DB_URL" --data-only -t categories -t products -t product_categories -t product_images -t settings' > /tmp/catalogo.sql &&
    (echo 'TRUNCATE settings;'; cat /tmp/catalogo.sql) | docker run --rm -i -e NUXT_DATABASE_URL postgres:18 sh -c 'psql "$NUXT_DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction'
  ```

- [ ] En la vista previa de la PR: se ven el catálogo y las fotos, y se puede guardar un cambio en el panel. No borrar fotos ahí: el almacén es el mismo que el de producción.
- [ ] Fusionar y comprobar lo mismo en la web publicada.
- [ ] Unos días después, borrar la base de datos de Netlify (Data & Storage → Database). No se puede deshacer.

### Stripe

- [ ] Laura crea su cuenta de Stripe con su NIF.
- [ ] Elegir las formas de pago: tarjeta, y PayPal o Bizum si Laura los quiere. Ahora salen también Klarna, WeChat Pay, MB WAY, EPS y otras: desactivar las que no quiera.
- [ ] Desactivar los recibos automáticos de Stripe (los emails los envía la tienda).
- [ ] **Urgente: sin esto no se puede pagar.** Poner la URL de condiciones de venta en Stripe (Configuración → Datos públicos de la empresa): `https://web-origiinales.netlify.app/legal/condiciones-de-venta`. A 24-12-2026 falta en el entorno de prueba, y Stripe rechaza todos los pagos, también en la web publicada. Hay que ponerla otra vez en la cuenta real al abrir.
- [x] Crear el webhook con los eventos `checkout.session.completed` y `checkout.session.async_payment_succeeded`; en local, `stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded --forward-to localhost:8888/api/stripe/webhook`.
- [ ] Pago de prueba (4242 4242 4242 4242): pide dirección y teléfono, muestra la opción de envío, pide aceptar las condiciones y crea un único pedido con sus líneas. Probado el 24-12-2026 en local sin la casilla de condiciones; repetir en la web cuando esté puesta la URL.
- [x] Cancelar el pago vuelve a `/carrito?cancelado=1`.
- [x] Un precio manipulado en el localStorage se ignora.
- [x] Cargar `/pedido/recibido` directamente vacía el carrito.
- [x] `stripe events resend` sobre el evento sigue dejando un solo pedido.
- [x] POST sin firma al webhook devuelve 400.
- [ ] Pago asíncrono (tipo Bizum): completado sin pagar no crea pedido; `async_payment_succeeded` sí.
- [x] Un código del 100 % crea el pedido con el payment intent nulo.
- [x] Crear el código `PRUEBA10` (10 %), usarlo en un pago de prueba: el pedido guarda código y descuento y el panel cuenta 1 uso.
- [x] Desactivar el código: Stripe lo rechaza en el pago.
- [x] Confirmar el código y el texto del error al crear un código duplicado.
- [x] Reembolso parcial de 1 € y luego del resto: dos reembolsos en Stripe; un céntimo de más da error y no toca Stripe.

### Google

- [ ] Activar la verificación en dos pasos en `origiinalcreaciones@gmail.com`.
- [ ] Crear la contraseña de aplicación para SMTP.
- [ ] Crear el cliente OAuth en Google Cloud con redirección `http://localhost:8888/auth/google` y la URL de producción `/auth/google`.
- [ ] La cuenta de la lista entra al panel; otra cuenta da error; cancelar el consentimiento da error.
- [x] `curl /api/admin/orders` sin sesión devuelve 401 y `/admin/pedidos` sin sesión redirige a `/admin/login`.
- [x] Una cuenta retirada de la lista ve "Tu cuenta ya no tiene acceso al panel.".

### Email

- [x] Desistimiento: un pedido y un email que no coinciden dan error; si coinciden, el cliente recibe el acuse con fecha y hora, Laura recibe el aviso y el pedido lo muestra en el panel.
- [ ] Un pago de prueba envía 2 emails desde `origiinalcreaciones@gmail.com`. Los dos emails salen (probado en local con un buzón falso); falta verlos llegar desde Gmail.
- [ ] Si falla el envío de un email de pedido (por ejemplo, con `NUXT_SMTP_PASS` mal puesta en local), la lista lo marca y el pedido deja reintentarlo o cancelarlo.
- [x] El email del formulario de contacto responde al cliente (reply-to) y el campo trampa no envía nada.
- [x] Pedido a "enviado" con seguimiento: el email sale una vez; guardar de nuevo no envía otro.

### Tienda

- [x] `/tienda`: lista, filtros y búsqueda con los datos migrados; un producto oculto da 404; galería y enlaces de WhatsApp correctos.
- [x] Carrito: líneas iguales se fusionan, el mínimo se aplica entre líneas, recargar conserva el carrito, el contador del encabezado cuenta bien y al llegar al máximo el botón se desactiva con aviso.
- [x] Las 4 páginas legales abren con los huecos resaltados; la descripción de producto y las páginas legales se ven bien con la tipografía.

### Panel

- [x] Umbral de 60 € en Ajustes: la ficha dice "desde 60,00 €"; el carrito cobra el envío por debajo y dice cuánto falta, y al llegar lo deja gratis y explica por qué.
- [x] Borrar una categoría deja sus productos en Todos.
- [x] Crear producto con 2 categorías y 3 fotos (una de móvil de más de 6 MB), cambiar la principal, ocultar y mostrar: la tienda lo refleja.
- [x] Un `<script>` pegado en el editor no llega a la tienda; el editor Tiptap funciona en móvil.
- [x] El código postal 35001 se marca en el pedido.
- [ ] Recorrido completo con `netlify dev`: tienda, carrito, pago de prueba con código de descuento, emails, pedido en el panel, enviado, devolución parcial.

## 2. Apertura

- [ ] Claves reales de Stripe y webhook de producción (`checkout.session.completed` y `checkout.session.async_payment_succeeded`) en las variables de Netlify.
- [ ] Repetir en la cuenta real de Stripe lo configurado en la de pruebas: URL de condiciones de venta, formas de pago, recibos automáticos desactivados y códigos de descuento (se guardan en Stripe, así que los de prueba no pasan).
- [ ] Vaciar los pedidos de prueba de la base de datos de producción, después de poner las claves reales y antes del primer pedido real: tablas `orders`, `order_lines`, `refunds`, `withdrawals` y `unsent_emails`, reiniciando la numeración para que el primero sea ORI-00001. No tocar catálogo ni ajustes. Comprobar antes que no haya ningún pedido real. Se hace en el SQL Editor de Neon, proyecto `origiinales`.
- [ ] Decidir cómo se hacen las copias de seguridad de los pedidos: el plan gratuito de Neon solo permite volver atrás 6 horas. Nunca en el repositorio ni en artefactos de GitHub Actions: es público y los pedidos tienen datos de clientes.
- [ ] Textos legales revisados y completados con los datos de Laura (nombre o razón social, NIF, dirección).
- [x] Privacidad: decir que se guarda la IP de quien usa contacto, desistimiento o pago para limitar los intentos. Caduca en una hora y se borra con el siguiente envío.
- [ ] Desistimiento: rellenar en Condiciones de venta la dirección de devolución y quién paga la devolución. Si no se informa de que la paga el cliente, la paga la tienda (art. 108.1 TRLGDCU). El resto del texto, el modelo de formulario y la página `/desistimiento` ya están; la función en línea es obligatoria desde el 25-01-2027 (art. 106 bis, Real Decreto-ley 44/2026).
- [ ] Quitar de `nuxt.config.ts` la cabecera `X-Robots-Tag: noindex`, que oculta la web a los buscadores hasta la apertura.
- [ ] Regla de envío definitiva en Ajustes.
- [ ] WhatsApp real en Ajustes.
- [ ] Dominio: URLs de OAuth de Google, `NUXT_SITE_URL` y webhook de Stripe actualizados.
- [ ] Correo de empresa, si lo hay: remitente SMTP, `NUXT_ADMIN_EMAILS`, y registros SPF y DKIM en el DNS.
- [x] Migrar el catálogo de Contentful a producción y quitar Contentful del proyecto.
- [x] Desactivar en Netlify (Database → Access control) el acceso de escritura de los tokens personales a producción.
- [x] Dar de baja el espacio de Contentful y la cuenta de Snipcart.
