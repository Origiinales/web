<script setup lang="ts">
import type { NuxtError } from '#app'

const { error } = defineProps<{ error: NuxtError }>()
const notFound = computed(() => error.statusCode === 404)

useHead({ title: () => `${notFound.value ? 'Página no encontrada' : 'Algo ha fallado'} - Origiinales` })
</script>

<template>
  <NuxtLayout>
    <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14">
      <h1 class="text-[clamp(2.75rem,1.6rem+4.2vw,5.25rem)] leading-[1.02] tracking-[-0.02em] text-balance">
        {{ notFound ? 'Esta página no existe' : 'Algo ha fallado' }}
      </h1>
      <p class="mt-6 text-xl leading-relaxed text-brand-soft max-w-[40ch]">
        {{ notFound ? 'Puede que el enlace esté mal o que el producto ya no esté a la venta.' : 'Inténtalo de nuevo en unos minutos. Si sigue pasando, escríbeme.' }}
      </p>
      <button type="button" class="mt-9 inline-flex items-center h-13 px-8 rounded-full bg-brand-dark text-white text-lg hover:bg-black transition cursor-pointer" @click="clearError({ redirect: '/tienda' })">
        Ir a la tienda
      </button>
    </div>
  </NuxtLayout>
</template>
