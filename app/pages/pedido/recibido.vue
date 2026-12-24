<script setup lang="ts">
useHead({ title: 'Pedido recibido - Origiinales' })

const route = useRoute()
const { finishPayment } = useCart()
onMounted(() => finishPayment(route.query.session_id))
</script>

<template>
  <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
    <div class="md:col-span-7">
      <h1 class="text-[clamp(2.75rem,1.6rem+4.2vw,5.25rem)] leading-[1.02] tracking-[-0.02em]">¡Gracias por tu pedido!</h1>
      <p class="mt-6 text-xl leading-relaxed max-w-[40ch]">
        Lo hemos recibido. Te llegará un email con el resumen y te escribiré cuando salga hacia tu casa.
      </p>
      <NuxtLink to="/tienda" class="mt-9 inline-flex items-center h-13 px-8 rounded-full bg-brand-dark text-white text-lg hover:bg-black transition">Volver a la tienda</NuxtLink>
    </div>
    <img :src="'/.netlify/images?url=/logo_sin_fondo.png&w=754'" alt="" width="754" height="754" class="md:col-span-5 w-full max-w-sm justify-self-center mix-blend-multiply">
  </div>
</template>
