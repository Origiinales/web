<script setup lang="ts">
useHead({ title: 'Pedido recibido - Origiinales' })

const { clear } = useCart()
onMounted(clear)
</script>

<template>
  <div class="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-xl mx-auto text-center">
      <h1 class="font-serif text-3xl text-brand-dark mb-4">¡Gracias!</h1>
      <p class="text-gray-600 mb-8">Hemos recibido tu pedido. Te llegará un email con el resumen.</p>
      <NuxtLink to="/tienda" class="underline text-brand-gold">Volver a la tienda</NuxtLink>
    </div>
  </div>
</template>
