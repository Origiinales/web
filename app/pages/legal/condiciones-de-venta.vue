<script setup lang="ts">
useHead({ title: 'Condiciones de venta | Origiinales' })
</script>

<template>
  <div class="min-h-screen bg-brand-mint/20 py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-3xl mx-auto bg-white/60 p-8 rounded-2xl border border-brand-lilac/50">
      <p class="mb-6 rounded-md bg-yellow-100 border border-yellow-300 px-4 py-3 text-sm text-yellow-900">
        Plantilla pendiente de revisión. No es asesoramiento legal.
      </p>
      <h1 class="font-serif text-3xl sm:text-4xl text-brand-dark mb-6">Condiciones de venta</h1>
      <div class="prose prose-stone max-w-none text-gray-600 leading-relaxed">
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
          hechas a mano, pueden existir pequeñas diferencias.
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
        <h2>Derecho de desistimiento y devoluciones</h2>
        <p>
          Los productos no personalizados se pueden devolver en un plazo de 14 días naturales desde la recepción,
          sin necesidad de justificación, comunicándolo a <mark class="bg-yellow-200">[RELLENAR: email]</mark>. El producto debe devolverse en buen estado;
          los costes de devolución corren a cargo de <mark class="bg-yellow-200">[RELLENAR: quién asume el coste de devolución]</mark>. Reembolsaremos el
          importe por el mismo medio de pago.
        </p>
        <p>
          <strong>Excepción:</strong> de acuerdo con el artículo 103.c del Real Decreto Legislativo 1/2007 (TRLGDCU),
          el derecho de desistimiento no se aplica a los productos confeccionados conforme a las especificaciones del
          consumidor o claramente personalizados.
        </p>
        <h2>Productos defectuosos o errores</h2>
        <p>
          Si recibes un producto defectuoso o distinto del pedido, escríbenos a <mark class="bg-yellow-200">[RELLENAR: email]</mark> y lo resolveremos.
          Se aplican las garantías legales previstas en la normativa de consumidores.
        </p>
        <h2>Reclamaciones</h2>
        <p>
          Puedes dirigir tus reclamaciones a <mark class="bg-yellow-200">[RELLENAR: email]</mark>. También puedes acudir a la plataforma europea de
          resolución de litigios en línea: <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer">ec.europa.eu/consumers/odr</a>.
        </p>
        <h2>Legislación aplicable</h2>
        <p>Estas condiciones se rigen por la legislación española.</p>
      </div>
    </div>
  </div>
</template>
