<script setup lang="ts">
const isOpen = ref(false)
const { clear } = useUserSession()

const links = [
  { text: 'Pedidos', to: '/admin/pedidos' },
  { text: 'Productos', to: '/admin/productos' },
  { text: 'Categorías', to: '/admin/categorias' },
  { text: 'Descuentos', to: '/admin/descuentos' },
  { text: 'Ajustes', to: '/admin/ajustes' }
]

async function logout() {
  await clear()
  await navigateTo('/admin/login')
}
</script>

<template>
  <div class="flex flex-col min-h-svh bg-brand-paper font-serif text-brand-dark text-lg accent-brand-dark">
    <header class="sticky top-0 z-50 bg-brand-paper/95">
      <nav class="mx-auto max-w-7xl px-5 sm:px-8 h-18 flex items-center justify-between gap-6">
        <NuxtLink to="/admin/pedidos" class="flex items-baseline gap-2 leading-none hover:text-brand-gold-ink transition-colors">
          <span class="text-[1.75rem] tracking-tight">Origiinales</span>
          <span class="text-base italic text-brand-soft">panel</span>
        </NuxtLink>

        <div class="flex items-center gap-1 lg:gap-3">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="hidden md:inline-flex px-2 py-2 text-brand-soft hover:text-brand-dark underline-offset-8 decoration-brand-gold decoration-2 transition-colors"
            active-class="!text-brand-dark underline"
          >
            {{ link.text }}
          </NuxtLink>
          <NuxtLink to="/" class="hidden md:inline-flex px-2 py-2 text-brand-soft hover:text-brand-dark transition-colors">Ver tienda</NuxtLink>
          <button type="button" class="hidden md:inline-flex h-11 items-center px-5 ml-2 rounded-full bg-brand-dark/5 hover:bg-brand-dark/10 transition-colors cursor-pointer" @click="logout">
            Salir
          </button>
          <button
            type="button"
            class="md:hidden inline-flex size-11 items-center justify-center rounded-full hover:bg-brand-pink transition-colors cursor-pointer"
            aria-controls="admin-menu"
            :aria-expanded="isOpen"
            @click="isOpen = !isOpen"
          >
            <span class="sr-only">Abrir menú</span>
            <svg v-if="!isOpen" class="size-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <svg v-else class="size-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </nav>

      <div v-show="isOpen" id="admin-menu" class="md:hidden bg-brand-paper px-5 pb-4">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="block py-3 text-2xl text-brand-soft"
          active-class="!text-brand-dark"
          @click="isOpen = false"
        >
          {{ link.text }}
        </NuxtLink>
        <NuxtLink to="/" class="block py-3 text-2xl text-brand-soft">Ver tienda</NuxtLink>
        <button type="button" class="block w-full py-3 text-left text-2xl text-brand-soft cursor-pointer" @click="logout">Salir</button>
      </div>
    </header>

    <main class="grow mx-auto w-full max-w-7xl px-5 sm:px-8 pt-8 sm:pt-12 pb-24">
      <slot />
    </main>
  </div>
</template>

<style>
@reference "~/assets/css/main.css";

@layer components {
  .adm-h1 {
    @apply text-[clamp(2.25rem,1.6rem+2.4vw,3.5rem)] leading-[1.05] tracking-[-0.02em];
  }
  .adm-h2 {
    @apply text-2xl leading-tight;
  }
  .adm-label {
    @apply block mb-1.5 text-base text-brand-soft;
  }
  .adm-field {
    @apply w-full px-4 bg-brand-dark/5 text-lg text-brand-dark placeholder:text-brand-soft focus:bg-white focus:outline-2 focus:outline-brand-gold-ink transition-colors;
  }
  input.adm-field,
  select.adm-field {
    @apply h-12;
  }
  textarea.adm-field {
    @apply py-3;
  }
  .adm-panel {
    @apply bg-brand-lilac p-5 sm:p-8;
  }
  .adm-card {
    @apply bg-brand-dark/[0.03] p-5 sm:p-8;
  }
  .adm-btn {
    @apply inline-flex items-center justify-center h-12 px-7 rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.98] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed;
  }
  .adm-btn-quiet {
    @apply inline-flex items-center justify-center h-11 min-w-11 px-3 rounded-full text-brand-soft hover:bg-brand-dark/5 hover:text-brand-dark transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed;
  }
  .adm-chip {
    @apply h-11 px-5 rounded-full whitespace-nowrap transition-colors cursor-pointer bg-brand-dark/5 hover:bg-brand-dark/10;
  }
  .adm-chip[aria-pressed='true'] {
    @apply bg-brand-dark text-white hover:bg-brand-dark;
  }
  .adm-error {
    @apply bg-brand-pink px-5 py-4;
  }
  .adm-ok {
    @apply bg-brand-mint px-5 py-4;
  }
  .adm-flag {
    @apply inline-block rounded-full bg-brand-gold/25 px-3 py-0.5 text-base;
  }
  .adm-back {
    @apply inline-flex items-center gap-2 text-brand-soft hover:text-brand-dark transition-colors;
  }
  .adm-field-error {
    @apply mt-1 block text-base text-red-800;
  }
}
</style>
