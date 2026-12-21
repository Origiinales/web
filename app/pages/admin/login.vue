<script setup lang="ts">
definePageMeta({ layout: false })
const route = useRoute()
</script>

<template>
  <div class="min-h-screen bg-brand-mint font-sans flex items-center justify-center px-4">
    <div class="bg-white rounded-lg shadow-sm p-8 w-full max-w-sm text-center space-y-6">
      <h1 class="text-2xl font-bold font-serif text-brand-dark">Origiinales · Panel</h1>
      <p v-if="route.query.error" role="alert" class="text-sm text-red-700">
        Esta cuenta no tiene acceso al panel.
      </p>
      <a
        href="/auth/google"
        class="block rounded-md bg-brand-dark px-4 py-2 text-white font-medium hover:bg-brand-gold transition-colors"
      >
        Entrar con Google
      </a>
    </div>
  </div>
</template>
