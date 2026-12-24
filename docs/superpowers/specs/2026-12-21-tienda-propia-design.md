# Tienda propia: catálogo, carrito, pedidos y panel de gestión

Fecha: 2026-12-21 · Estado: implementada y desplegada con Stripe en modo de pruebas; pendiente de apertura (actualizado el 24-12-2026)

> La web está en https://web-origiinales.netlify.app, todavía sin clientes. Contentful y Snipcart ya no se usan. "Intención" y "Enfoques considerados" describen la situación de partida. Lo que falta está en "Qué está hecho y qué falta" y, en detalle, en `docs/apertura.md`.

## Intención

Origiinales es la tienda online de Laura, que vende detalles personalizados para eventos (bodas, bautizos, comuniones, cumpleaños). Ella no programa y se encarga de todo: da de alta los productos, atiende los pedidos, hace los envíos y las devoluciones, y habla con los clientes. Gloria es la programadora.

Ahora la web depende de tres plataformas: Contentful (catálogo), Snipcart (carrito, pago y pedidos) y Netlify (alojamiento y formulario). Para llevar la tienda, Laura tendría que moverse entre varios paneles de otras empresas. Queremos que **Laura gestione toda la tienda desde un único panel propio** y que la web dependa del mínimo de servicios externos.

La tienda todavía no ha vendido nada por la web: no hay pedidos que conservar. Laura sí ha metido casi todo el catálogo en Contentful, y hay que migrarlo.

## Objetivos

- Panel propio en `/admin` desde el que Laura gestiona productos, categorías, pedidos, devoluciones y códigos de descuento sin entrar en ningún otro sitio.
- Carrito propio con el mismo estilo que el resto de la web.
- Cobro con Stripe Checkout, con los precios calculados en el servidor.
- Emails de la tienda enviados desde `origiinalcreaciones@gmail.com`.
- Migración única del catálogo de Contentful, sin que Laura tenga que volver a meter nada.
- Se mantienen los menús, las páginas y la navegación. La estética se rediseñó después.

## No objetivos (por ahora)

- Cuentas de cliente, historial de compras o lista de deseos.
- Gestión de stock, variantes y facturas: dependen de las respuestas de Laura (ver "Pendiente de Laura").
- Códigos de descuento que hagan gratis el envío: solo códigos normales (porcentaje o importe fijo).
- Rediseño visual. Al final sí se hizo, en la tienda y en el panel (22-12-2026).
- Multi-idioma o multi-moneda.

## Antiobjetivos (sería un fracaso aunque funcione)

- Que Laura tenga que entrar en Stripe, Netlify, Google Cloud o cualquier otro panel para el trabajo de cada día.
- Que alguien pueda pagar un precio distinto del real manipulando el navegador.
- Que un pago confirmado no genere su pedido, o que lo genere dos veces.
- Que un cambio en un producto no se vea en la web hasta que alguien vuelva a desplegar.

## Restricciones

- Nuxt 4, Vue 3, Tailwind 4, TypeScript y pnpm: lo que ya usa el proyecto.
- Alojamiento en Netlify. El plan gratuito de Vercel no permite uso comercial.
- Datos en Netlify Database (Postgres sobre Neon, estable desde abril de 2026) y ficheros en Netlify Blobs.
- La cuenta de Stripe va a nombre de Laura, con su NIF y su cuenta bancaria.
- Moneda EUR. Público en España.

## Enfoques considerados

1. **Seguir con Contentful + Snipcart + Netlify.** Descartado: es justo lo que se quiere dejar, y Laura tendría que usar dos paneles ajenos.
2. **Stripe como catálogo y como panel.** Los productos y los pedidos viven en Stripe y Laura trabaja en el dashboard de Stripe. Es lo que menos código lleva, pero el dashboard de Stripe no está pensado para este trabajo: no hay sitio cómodo para la personalización, los estados de preparación o la galería de fotos, y Laura tendría que aprender una herramienta técnica.
3. **Panel propio + Stripe solo para cobrar (elegido).** Productos y pedidos en nuestra base de datos, gestionados desde `/admin`, y Stripe usado solo como pasarela. Es más trabajo, pero Laura tiene un único sitio hecho a su medida.

Para los datos se consideraron **todo en Netlify** (elegido: una cuenta menos y sin pausas por inactividad) y **Supabase** (base de datos, login y ficheros en un solo servicio, pero es una cuenta más y el plan gratuito pausa el proyecto tras una semana sin uso).

## Diseño

### Renderizado

Se deja de generar la web estática (`nuxt generate`) y se pasa a renderizado en servidor sobre Netlify (`nuxt build` con el preset de Netlify). Así, lo que Laura cambia en el panel se ve en la web al momento.

### Datos (Netlify Database)

Modelo mínimo, que el constructor ajusta:

- **Categorías:** nombre, slug y orden.
- **Productos:** título, slug, precio (céntimos), descripción (HTML), categorías (ninguna, una o varias), personalizable (sí/no), explicación de qué escribir en la personalización (opcional), cantidad mínima, cantidad máxima (opcional), visible (sí/no), fotos ordenadas (la primera es la principal).
- **Pedidos:** número legible, fecha, estado, datos del cliente (nombre, email, teléfono), dirección de envío, líneas (producto, título y precio en el momento de la compra, cantidad, texto de personalización), gastos de envío, descuento aplicado (código e importe), total, id de la sesión de Stripe (único, para no crear pedidos duplicados), id del pago en Stripe (vacío si un código deja el total a 0 €), notas internas de Laura.
- **Devoluciones:** pedido, importe, fecha, motivo.

Los precios se guardan en céntimos (enteros).

El modelo no debe impedir añadir más adelante variantes, varios campos de personalización o stock (preguntas 5 a 7 para Laura).

### Fotos (Netlify Blobs)

Las fotos se suben desde el panel y se guardan en Netlify Blobs. Se sirven redimensionadas con el Image CDN de Netlify. El constructor elige los detalles.

### Tienda pública

- Las páginas `/tienda` y `/tienda/[slug]` leen de la base de datos en lugar de Contentful. Se mantienen la búsqueda, el filtro por categoría (un producto aparece en todas sus categorías; sin categoría solo sale en "Todos"), la galería, el selector de cantidad con mínimo y máximo, el campo de personalización obligatorio y el aviso de WhatsApp por volumen.
- Los productos no visibles no salen en la tienda y su ficha devuelve 404.

### Carrito

- Se guarda en el navegador (localStorage). Cada línea lleva producto, cantidad y texto de personalización. El mismo producto con dos personalizaciones distintas son dos líneas.
- Icono en la cabecera con el número de artículos, como ahora, y un panel lateral o página de carrito con el estilo de la web (decide el constructor).
- Se puede cambiar la cantidad y quitar líneas.
- **Mínimo y máximo:** se aplican a la suma de todas las líneas del mismo producto, no a cada línea. Así, 10 con "Ana" más 15 con "Luis" cumplen un mínimo de 25, y nadie se salta el aviso de presupuesto por volumen repartiendo el pedido en varias líneas. La ficha de producto tiene en cuenta lo que ya hay en el carrito.
- Del navegador solo se fían los ids, las cantidades y los textos. Los precios, los nombres y las reglas se vuelven a sacar siempre de la base de datos en el servidor.

### Pago (Stripe Checkout)

- Un endpoint de servidor recibe el carrito, lo valida contra la base de datos (existe, está visible, cantidades dentro de los límites, personalización presente si hace falta) y crea una sesión de Stripe Checkout con los precios de la base de datos. El texto de personalización va en la descripción de cada línea y en los metadatos.
- Stripe pide la dirección de envío y el teléfono.
- Gastos de envío: se calculan en el servidor y se pasan como opciones de envío de la sesión. La regla depende de Laura. Mientras tanto se usa la regla que ya anuncia la web, "envío gratuito en pedidos superiores a 50 €", con un precio fijo provisional por debajo. Las cifras (precio y umbral) se editan en los ajustes del panel, no en el código.
- Canarias, Ceuta y Melilla: Stripe solo limita por país y estas zonas son "España", aunque no llevan IVA y su envío es más caro. **Decisión propuesta:** por ahora se acepta y los pedidos con código postal 35, 38, 51 o 52 salen marcados en el panel para que Laura lo revise con el cliente. Si Laura decide excluirlas o cobrarles otro envío (pregunta 2), hará falta pedir el código postal antes de ir a Stripe.
- Formas de pago: tarjeta, más PayPal y Bizum si Laura los quiere. Se activan en la configuración de Stripe, sin código específico. Bizum necesita aprobación de Stripe y el NIF en la cuenta.
- Páginas de vuelta: "pedido recibido" (vacía el carrito) y "pago cancelado" (vuelve al carrito).
- Webhook `checkout.session.completed`: verifica la firma, crea el pedido una sola vez (clave única: id de la sesión de Stripe) y manda los emails de pedido nuevo. El pedido solo se crea desde el webhook, nunca desde la página de vuelta.

### Panel `/admin`

- **Acceso:** inicio de sesión con Google. Solo entran las cuentas de una lista configurable que, de momento, tiene `origiinalcreaciones@gmail.com`. Se protegen tanto las páginas como las rutas de API del panel. Propuesta: `nuxt-auth-utils`.
- **Productos:** listado, crear, editar, ocultar/mostrar y borrar. Subir fotos, reordenarlas, recortarlas, girarlas y elegir la principal. Editor de descripción visual y sencillo (negrita, cursiva, listas, enlaces), sin HTML a la vista. El HTML se limpia al guardar.
- **Categorías:** crear, renombrar, ordenar y borrar. Al borrar una categoría, se quita de los productos que la tenían; los productos no se borran. En la ficha de producto se eligen sus categorías (ninguna, una o varias).
- **Pedidos:** listado con filtro por estado y lo más nuevo primero. En el detalle se ve todo lo necesario para preparar y enviar el pedido (líneas con su personalización, dirección, teléfono y email del cliente), se cambia el estado, se añade el número de seguimiento y se escriben notas internas.
- **Devoluciones:** botón en el pedido para devolver el importe entero o una parte, a través de la API de Stripe. Queda registrada en el pedido.
- **Ajustes de la tienda (decisión propuesta):** una pantalla con los datos que Laura puede querer cambiar sin depender de nadie: gastos de envío y umbral de envío gratis, número de WhatsApp y email donde recibe los avisos. El texto de envío de la ficha de producto sale de aquí.
- Estados propuestos: `pagado` → `en preparación` → `enviado` → `entregado`, más `cancelado`. Decidido; no se pregunta a Laura. Cancelar no devuelve el dinero solo: la devolución es un paso aparte y explícito.
- **Códigos de descuento:** pantalla para crear, ver, activar y desactivar códigos. Cada código tiene porcentaje o importe fijo, y opcionalmente fecha de caducidad, número máximo de usos e importe mínimo de pedido. Se ven las veces que se ha usado. **Decisión propuesta:** los códigos se guardan como *promotion codes* de Stripe, que el panel crea y desactiva por la API. Stripe valida el código en su página de pago y lleva la cuenta de usos, así que no hay que programar esa lógica. Los códigos no hacen gratis el envío (fuera de alcance).
- El panel debe poder usarse cómodamente en el móvil.

### Emails

- Se envían por SMTP con la cuenta `origiinalcreaciones@gmail.com`, usando una contraseña de aplicación de Google (la cuenta necesita la verificación en dos pasos). Propuesta: `nodemailer`, la librería de Node más usada para enviar emails por SMTP. Gmail permite unos 500 envíos al día, de sobra para esta tienda.
- Toda la configuración (servidor, usuario, contraseña, remitente) va en variables de entorno. Cuando haya dominio y correo de empresa, se cambian esas variables y no el código.
- Emails propuestos para la primera versión:
  - **Al cliente, pedido recibido:** resumen con las líneas y su personalización, el envío, el total y la dirección.
  - **Al cliente, pedido enviado:** con el número de seguimiento si lo hay.
  - **A Laura, pedido nuevo:** con un enlace al pedido en el panel.
  - **A Laura, mensaje del formulario de contacto:** con "responder a" el email del cliente.
- Para no duplicar el email de pedido recibido, se desactivan los recibos automáticos de Stripe.
- Otros avisos de estado dependen de Laura (preguntas 13 y 14).

### Formulario de contacto

Deja de usar Netlify Forms. El formulario envía a un endpoint propio que manda el mensaje por email a Laura, con un campo trampa contra bots como el actual. Motivos: los mensajes llegan a su correo sin pasar por el panel de Netlify, y Netlify Forms necesita HTML estático que con el renderizado en servidor habría que mantener aparte.

### Migración desde Contentful

**Hecha:** 8 categorías, 29 productos y 54 fotos en producción. El script y las dependencias de Contentful se han borrado. Así se planteó:

Un script que se ejecuta una sola vez y que se puede repetir sin duplicar nada (busca por slug):

- Pasa las categorías y los productos con todos sus campos.
- Descarga las fotos, la principal y la galería, y las sube a Netlify Blobs en el mismo orden.
- Convierte la descripción de texto enriquecido a HTML (ya existe `@contentful/rich-text-html-renderer`).
- Credenciales: `NUXT_CONTENTFUL_SPACE_ID` y `NUXT_CONTENTFUL_ACCESS_TOKEN` en el `.env` local (ignorado por git), con los mismos nombres que usa hoy la web.
- La categoría única de cada producto en Contentful pasa a ser su única categoría.

Después de migrar y comprobar, se quitan Contentful, Snipcart (script, CSS, atributos `data-item-*`, `#snipcart` en `app.vue` y estilos en `main.css`) y los componentes sin usar (`ProductButton.vue`, `ProductDetail.vue`).

### Configuración y secretos

Los secretos van en variables de entorno de Netlify, y nada secreto en `runtimeConfig.public`: claves de Stripe y secreto del webhook, credenciales OAuth de Google, lista de emails de administradoras, credenciales SMTP y clave de sesión. Habrá un `.env.example` documentado.

El número de WhatsApp sale de los ajustes del panel y se usa en contacto y en el aviso de volumen. Mientras esté vacío, como ahora, los enlaces de WhatsApp no se muestran.

### Pruebas

- Stripe en modo de pruebas, con la CLI de Stripe reenviando los webhooks en local.
- Tests automáticos mínimos de las partes delicadas: validación del carrito y cálculo del total y del envío en el servidor, creación del pedido desde el webhook una sola vez aunque el aviso llegue repetido, y rechazo del panel y su API para cuentas fuera de la lista.

## Puesta en marcha (fuera del código)

- Laura crea su cuenta de Stripe (con su NIF) y activa las formas de pago que quiera.
- En la cuenta de Google `origiinalcreaciones@gmail.com`: activar la verificación en dos pasos, crear la contraseña de aplicación para SMTP y crear el cliente OAuth en Google Cloud con las URLs de la web.
- Crear Netlify Database y Blobs en el sitio de Netlify.
- Cuando haya dominio: actualizar las URLs de OAuth, el webhook de Stripe y, si hay correo de empresa, las variables SMTP.

## Hasta dónde llega este trabajo

La web no tenía clientes, así que no hacía falta una fase de cambio desde Snipcart. Este trabajo termina con **la tienda completa funcionando con Stripe en modo de pruebas** y una **lista de apertura**: claves reales de Stripe y webhook de producción, textos legales y aceptación de condiciones en el pago, regla de envío definitiva, WhatsApp real, dominio y, si lo hay, correo de empresa. La apertura se hace cuando Laura conteste, siguiendo esa lista.

### Textos legales

Se preparan plantillas para que Laura las revise y complete con sus datos (nombre o razón social, NIF, dirección): aviso legal, política de privacidad, política de cookies y condiciones de venta. Las condiciones de venta incluyen envíos, plazos, devoluciones y la excepción al derecho de desistimiento para productos personalizados. Se enlazan en el pie de la web y las condiciones se aceptan en la página de pago de Stripe. Son plantillas, no asesoramiento legal: los huecos por rellenar se marcan bien a la vista.

### Correo de empresa (futuro)

Propuesta: Google Workspace, con el dominio comprado en cualquier registrador y los registros DNS de Google añadidos. Para la tienda solo cambian variables: el remitente SMTP y la lista de acceso al panel (pasa a la nueva dirección de Workspace). Al configurar el dominio hay que añadir los registros SPF y DKIM de Google para que los emails de la tienda no acaben en spam.

## Pendiente de Laura

A 24-12-2026 no ha contestado todavía. Cada respuesta indica qué parte bloquea. Mientras tanto, la tienda funciona con el valor por defecto.

| # | Pregunta | Bloquea | Valor por defecto |
|---|----------|---------|-------------------|
| 1–4 | Envíos: precio, destinos (incluido si se envía a Canarias, Ceuta y Melilla y a qué precio), recogida en mano, transportista y seguimiento | Regla de gastos de envío y países permitidos en el pago | Gratis desde 50 € (lo que ya dice la web) y precio fijo provisional por debajo; solo España |
| 5 | ¿Variantes con precio distinto? | Modelo de producto y ficha | Sin variantes |
| 6 | ¿Qué se puede personalizar? ¿Cambia el precio? | Campos de personalización | Un único texto, sin coste extra |
| 7 | ¿Por encargo o con stock? | Control de stock | Sin stock |
| 8 | ¿Plazo de preparación visible? | Texto en la ficha y el email | Sin plazo |
| 9 | Autónoma o empresa, IVA y facturas | Facturación y textos de precio | Precios con IVA incluido y sin facturas |
| 10 | ¿Bizum? | Configuración de Stripe (sin código) | Solo tarjeta |
| 11 | Revisar las plantillas de textos legales y dar sus datos (nombre, NIF, dirección) | Publicar las páginas legales | Plantillas con huecos marcados |
| 13–14 | Emails de estado y avisos de pedido nuevo | Qué emails se envían | Los cuatro propuestos arriba |
| 16 | Dominio y WhatsApp | Configuración final | Subdominio de Netlify; WhatsApp pendiente |
| 17 | ¿Más personas en el panel? | Lista de acceso | Solo `origiinalcreaciones@gmail.com` |

## Qué está hecho y qué falta

**Hecho:** base de datos y modelo, migración de Contentful, fotos en Blobs, tienda pública leyendo de la base de datos, carrito, login con Google, panel de productos y categorías, pago con Stripe en modo de pruebas y regla de envío provisional, webhook y pedidos, panel de pedidos con estados y devoluciones, códigos de descuento, ajustes, plantillas de textos legales, emails, formulario de contacto propio y retirada de Contentful y Snipcart.

**Añadido el 24-12-2026, antes de abrir:**

- **Desistimiento en línea** (`/desistimiento`), obligatorio desde el 25-01-2027 (art. 106 bis TRLGDCU, Real Decreto-ley 44/2026). El cliente da su número de pedido, nombre y email, y confirma. Se guarda en `withdrawals`, él recibe el acuse por email y Laura un aviso; se ve en el pedido. Está enlazado en el pie, en las condiciones y en el email de pedido recibido. La web no bloquea por plazo ni por producto personalizado, porque no conoce la fecha de entrega: lo revisa Laura.
- Condiciones de venta con el desistimiento completo y su modelo de formulario, y sin el enlace a la plataforma europea de litigios, cerrada el 20-07-2025.
- Web oculta a los buscadores hasta la apertura, página de error propia, imagen al compartir en redes y descripciones de producto para buscadores.
- Corregido: un pedido que un código dejaba a 0 € se completaba en Stripe, pero no se creaba en la tienda.

**Se puede hacer sin Laura:**

- **Poner en Stripe la URL de condiciones de venta. Mientras falte, no se puede pagar en la web.**
- Desactivar en Stripe las formas de pago que no se quieran.
- Pasar lo que queda sin marcar en `docs/apertura.md`.

**Espera a Laura:** regla real de envío y destinos, variantes, personalización extra y stock si los quiere, facturas, revisión y datos de los textos legales, Bizum y PayPal, emails de estado adicionales, dominio, WhatsApp real y cuenta de Stripe con cobros reales.

## Lo que se deja al constructor

Herramienta de acceso a la base de datos y de migraciones, editor de texto del panel, carrito en panel lateral o página propia, caché de las páginas públicas, detalles del redimensionado de fotos, formato del número de pedido, plantillas de email y estructura de componentes, siempre siguiendo la estética actual.
