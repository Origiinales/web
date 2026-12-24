<script setup lang="ts">
useHead({ title: 'Condiciones de venta | Origiinales' })
</script>

<template>
  <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14">
    <div class="max-w-3xl">
      <p class="mb-6 rounded-md bg-yellow-100 border border-yellow-300 px-4 py-3 text-sm text-yellow-900">
        Plantilla pendiente de revisión. No es asesoramiento legal.
      </p>
      <h1 class="text-[clamp(2.5rem,1.6rem+3vw,4rem)] leading-[1.05] tracking-[-0.02em] mb-8">Condiciones de venta</h1>
      <div class="prose prose-lg max-w-none text-brand-dark font-serif">
        <h2>Vendedor</h2>
        <ul>
          <li>Nombre o razón social: <mark class="bg-yellow-200">[RELLENAR: nombre o razón social]</mark></li>
          <li>NIF: <mark class="bg-yellow-200">[RELLENAR: NIF]</mark></li>
          <li>Dirección: <mark class="bg-yellow-200">[RELLENAR: dirección postal]</mark></li>
          <li>Email: <mark class="bg-yellow-200">[RELLENAR: email]</mark></li>
        </ul>
        <h2>Productos</h2>
        <p>
          Origiinales vende detalles personalizados para eventos. Las fotografías son orientativas; al ser piezas
          artesanales, pueden existir pequeñas diferencias.
        </p>
        <h2>Precios e impuestos</h2>
        <p>
          Los precios están en euros (EUR) e incluyen el IVA <mark class="bg-yellow-200">[RELLENAR: confirmar tratamiento de IVA y facturación]</mark>.
          Los gastos de envío se indican antes de pagar.
        </p>
        <h2>Pago</h2>
        <p>
          El pago se realiza a través de Stripe Checkout con tarjeta <mark class="bg-yellow-200">[RELLENAR: añadir PayPal o Bizum solo si se activan]</mark>.
          El pedido se confirma cuando el pago se completa; recibirás un email de confirmación. Al pagar aceptas
          estas condiciones.
        </p>
        <h2>Personalización</h2>
        <p>
          Los datos de personalización (por ejemplo, textos o nombres) los facilitas tú al comprar. Revísalos antes
          de pagar: se elaborará el producto tal y como los hayas indicado.
        </p>
        <h2>Envíos</h2>
        <ul>
          <li>Solo se envía a España. Envíos a Canarias, Ceuta y Melilla: <mark class="bg-yellow-200">[RELLENAR: si se atienden esos destinos y a qué precio de envío]</mark></li>
          <li>Plazo de preparación: <mark class="bg-yellow-200">[RELLENAR: plazo de preparación]</mark></li>
          <li>Plazo de envío: <mark class="bg-yellow-200">[RELLENAR: plazo de envío]</mark></li>
          <li>Transportista: <mark class="bg-yellow-200">[RELLENAR: transportista]</mark></li>
          <li>Gastos de envío: <mark class="bg-yellow-200">[RELLENAR: precio de envío]</mark>. Envío gratis a partir del importe indicado en la web (<mark class="bg-yellow-200">[RELLENAR: confirmar importe, ahora desde 50 €]</mark>).</li>
        </ul>
        <h2 id="desistimiento" class="scroll-mt-24">Derecho de desistimiento y devoluciones</h2>
        <p>
          Tienes derecho a desistir del contrato en un plazo de 14 días naturales sin necesidad de justificación.
          El plazo termina a los 14 días naturales del día en que tú, o la persona que indiques (distinta del
          transportista), recibas los productos. Si llegan por separado, cuenta desde que recibas el último.
        </p>
        <p>
          <strong>Excepción:</strong> de acuerdo con el artículo 103.c del Real Decreto Legislativo 1/2007 (TRLGDCU),
          el derecho de desistimiento no se aplica a los productos confeccionados conforme a las especificaciones del
          consumidor o claramente personalizados.
        </p>
        <h3>Cómo desistir</h3>
        <p>
          Puedes hacerlo en línea en <NuxtLink to="/desistimiento">desistir del contrato aquí</NuxtLink>. Si usas esta
          función, te enviaremos sin demora indebida un acuse de recibo por email, con su contenido y la fecha y hora de
          presentación. También puedes comunicárnoslo con cualquier declaración inequívoca, por ejemplo un email a
          <mark class="bg-yellow-200">[RELLENAR: email]</mark>, o con el modelo de formulario de más abajo, que no es obligatorio. Basta con que nos lo comuniques
          antes de que termine el plazo.
        </p>
        <h3>Qué pasa después</h3>
        <ul>
          <li>Te devolveremos todo lo que hayas pagado, incluidos los gastos de envío ordinarios, sin demora indebida y como máximo en 14 días naturales desde que nos comuniques el desistimiento. Usaremos el mismo medio de pago y no tendrá ningún coste para ti.</li>
          <li>Podremos retener el reembolso hasta haber recibido los productos, o hasta que nos presentes una prueba de que los has devuelto, lo que ocurra primero.</li>
          <li>Debes enviarnos los productos a <mark class="bg-yellow-200">[RELLENAR: dirección de devolución]</mark> sin demora indebida y como máximo en 14 días naturales desde que nos comuniques el desistimiento.</li>
          <li>El coste directo de la devolución corre a cargo de <mark class="bg-yellow-200">[RELLENAR: quién asume el coste de devolución]</mark>.</li>
          <li>Solo respondes de la pérdida de valor de los productos si los has manipulado más de lo necesario para comprobar su naturaleza, sus características y su funcionamiento.</li>
        </ul>
        <h3>Modelo de formulario de desistimiento</h3>
        <p>Solo tienes que cumplimentarlo y enviarlo si quieres desistir del contrato.</p>
        <ul>
          <li>A la atención de <mark class="bg-yellow-200">[RELLENAR: nombre o razón social, dirección postal y email]</mark>:</li>
          <li>Por la presente le comunico que desisto de mi contrato de venta del siguiente bien:</li>
          <li>Pedido el / recibido el:</li>
          <li>Nombre del consumidor y usuario:</li>
          <li>Domicilio del consumidor y usuario:</li>
          <li>Firma del consumidor y usuario (solo si el formulario se presenta en papel):</li>
          <li>Fecha:</li>
        </ul>
        <h2>Productos defectuosos o errores</h2>
        <p>
          Si recibes un producto defectuoso o distinto del pedido, escríbenos a <mark class="bg-yellow-200">[RELLENAR: email]</mark> y lo resolveremos.
          Se aplican las garantías legales previstas en la normativa de consumidores.
        </p>
        <h2>Reclamaciones</h2>
        <p>
          Puedes dirigir tus reclamaciones a <mark class="bg-yellow-200">[RELLENAR: email]</mark>.
        </p>
        <h2>Legislación aplicable</h2>
        <p>Estas condiciones se rigen por la legislación española.</p>
      </div>
    </div>
  </div>
</template>
