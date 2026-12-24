<script setup lang="ts">
definePageMeta({ layout: false })
const route = useRoute()
</script>

<template>
  <div class="min-h-svh bg-brand-paper font-serif text-brand-dark text-lg grid place-items-center px-5 py-12">
    <div class="w-full max-w-md text-center">
      <img :src="'/.netlify/images?url=/logo_sin_fondo.png&w=400'" alt="" class="mx-auto w-40 sm:w-48">
      <h1 class="mt-6 text-[clamp(2.5rem,1.8rem+2.6vw,3.75rem)] leading-none tracking-[-0.02em]">Panel de la tienda</h1>
      <p class="mt-4 text-brand-soft">Pedidos, productos y ajustes de Origiinales.</p>
      <p v-if="route.query.error" role="alert" class="mt-8 bg-brand-pink px-5 py-4">
        Esta cuenta no tiene acceso al panel.
      </p>
      <a
        href="/auth/google"
        class="mt-8 inline-flex items-center justify-center h-13 px-8 rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.98] transition"
      >
        Entrar con Google
      </a>
      <p class="mt-10"><NuxtLink to="/" class="text-brand-soft underline underline-offset-4 hover:text-brand-dark">Volver a la tienda</NuxtLink></p>
    </div>
  </div>
</template>
