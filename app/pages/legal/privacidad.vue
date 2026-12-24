<script setup lang="ts">
useHead({ title: 'Política de privacidad | Origiinales' })
</script>

<template>
  <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14">
    <div class="max-w-3xl">
      <p class="mb-6 rounded-md bg-yellow-100 border border-yellow-300 px-4 py-3 text-sm text-yellow-900">
        Plantilla pendiente de revisión. No es asesoramiento legal.
      </p>
      <h1 class="text-[clamp(2.5rem,1.6rem+3vw,4rem)] leading-[1.05] tracking-[-0.02em] mb-8">Política de privacidad</h1>
      <div class="prose prose-lg max-w-none text-brand-dark font-serif">
        <h2>Responsable del tratamiento</h2>
        <ul>
          <li>Nombre o razón social: <mark class="bg-yellow-200">[RELLENAR: nombre o razón social]</mark></li>
          <li>NIF: <mark class="bg-yellow-200">[RELLENAR: NIF]</mark></li>
          <li>Dirección: <mark class="bg-yellow-200">[RELLENAR: dirección postal]</mark></li>
          <li>Email: <mark class="bg-yellow-200">[RELLENAR: email]</mark></li>
        </ul>
        <h2>Qué datos tratamos y para qué</h2>
        <ul>
          <li>
            <strong>Pedidos:</strong> nombre, email, teléfono y dirección de envío. Los usamos para gestionar el pago,
            preparar y enviar el pedido, informarte de su estado y cumplir las obligaciones legales y fiscales.
            Base jurídica: ejecución del contrato y obligación legal.
          </li>
          <li>
            <strong>Formulario de contacto:</strong> nombre, email, tipo de evento, fecha y mensaje. Los usamos para
            responder a tu consulta. Base jurídica: tu consentimiento y la aplicación de medidas precontractuales.
          </li>
          <li>
            <strong>Desistimiento:</strong> nombre, email, número de pedido y qué devuelves. Los usamos para tramitarlo y
            enviarte el acuse de recibo. Base jurídica: obligación legal.
          </li>
          <li>
            <strong>Dirección IP:</strong> la guardamos cuando envías el formulario de contacto o el de desistimiento, o
            inicias un pago. La usamos solo para limitar los intentos seguidos y evitar abusos. Base jurídica: nuestro
            interés legítimo en proteger la web.
          </li>
        </ul>
        <p>No tomamos decisiones automatizadas ni elaboramos perfiles con tus datos.</p>
        <h2>Encargados del tratamiento</h2>
        <p>Para prestar el servicio compartimos los datos estrictamente necesarios con:</p>
        <ul>
          <li><strong>Stripe</strong>: procesa los pagos con tarjeta. Los datos de la tarjeta los recibe Stripe directamente y nunca pasan por esta web.</li>
          <li><strong>Netlify</strong>: alojamiento de la web, ficheros y copias de seguridad.</li>
          <li><strong>Neon</strong>: base de datos de la tienda, incluidos los pedidos, alojada en Estados Unidos.</li>
          <li><strong>Google</strong> (Gmail): envío de los emails de pedidos y de contacto, desde origiinalcreaciones@gmail.com.</li>
        </ul>
        <p>
          Alguno de estos proveedores puede tratar datos fuera del Espacio Económico Europeo con las garantías
          previstas en la normativa (por ejemplo, cláusulas contractuales tipo). <mark class="bg-yellow-200">[RELLENAR: revisar transferencias internacionales]</mark>
        </p>
        <h2>Conservación</h2>
        <p>
          Conservamos los datos de los pedidos durante el tiempo exigido por la normativa fiscal y mercantil
          (<mark class="bg-yellow-200">[RELLENAR: plazo de conservación]</mark>). Las copias de seguridad se borran a los 30 días. Los mensajes de contacto, mientras sean necesarios para atender tu consulta.
          La dirección IP deja de usarse al cabo de una hora (un día si es del formulario de contacto) y se borra con el siguiente envío o pago que se inicie en la web.
        </p>
        <h2>Tus derechos</h2>
        <p>
          Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad
          escribiendo a <mark class="bg-yellow-200">[RELLENAR: email]</mark>. Si consideras que no hemos tratado tus datos correctamente, puedes reclamar
          ante la Agencia Española de Protección de Datos (www.aepd.es).
        </p>
      </div>
    </div>
  </div>
</template>
