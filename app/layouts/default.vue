<template>
  <div class="flex flex-col min-h-svh bg-brand-paper font-serif text-brand-dark text-lg">
    <header class="sticky top-0 z-50 bg-brand-paper/95">
      <nav class="mx-auto max-w-7xl px-5 sm:px-8 h-18 flex items-center justify-between gap-6">
        <NuxtLink to="/" class="text-[1.75rem] leading-none tracking-tight hover:text-brand-gold-ink transition-colors">
          Origiinales
        </NuxtLink>

        <div class="flex items-center gap-1 sm:gap-4">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="hidden sm:inline-flex px-2 py-2 text-lg text-brand-soft hover:text-brand-dark underline-offset-8 decoration-brand-gold decoration-2 transition-colors"
            active-class="!text-brand-dark underline"
          >
            {{ link.text }}
          </NuxtLink>
          <NuxtLink
            to="/carrito"
            :aria-label="`Ver carrito (${count} artículos)`"
            class="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-brand-pink transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
            </svg>
            <span
              v-if="count > 0"
              aria-hidden="true"
              class="absolute top-0.5 right-0.5 bg-brand-dark text-white text-xs font-sans font-semibold rounded-full h-5 min-w-5 px-1 flex items-center justify-center"
            >
              {{ count }}
            </span>
          </NuxtLink>
          <button
            type="button"
            class="sm:hidden inline-flex size-11 items-center justify-center rounded-full hover:bg-brand-pink transition-colors cursor-pointer"
            aria-controls="mobile-menu"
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

      <div v-show="isOpen" id="mobile-menu" class="sm:hidden bg-brand-paper px-5 pb-4">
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
      </div>
    </header>

    <main class="grow">
      <slot />
    </main>

    <footer class="bg-brand-mint mt-24 sm:mt-32">
      <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-16 pb-10">
        <div class="grid grid-cols-1 md:grid-cols-12 gap-10">
          <p class="md:col-span-5 text-2xl leading-snug max-w-[22ch]">
            Detalles que cuentan historias, hechos con mimo y cariño.
          </p>
          <ul class="md:col-span-3 space-y-2">
            <li v-for="link in links" :key="link.to">
              <NuxtLink :to="link.to" class="hover:text-brand-gold-ink transition-colors">{{ link.text }}</NuxtLink>
            </li>
            <li><NuxtLink to="/desistimiento" class="hover:text-brand-gold-ink transition-colors">Desistir del contrato aquí</NuxtLink></li>
          </ul>
          <ul class="md:col-span-4 space-y-2">
            <li><a href="mailto:origiinalcreaciones@gmail.com" class="hover:text-brand-gold-ink transition-colors break-all">origiinalcreaciones@gmail.com</a></li>
            <li><a href="https://instagram.com/origiinales" target="_blank" rel="noopener noreferrer" class="hover:text-brand-gold-ink transition-colors">Instagram · @origiinales</a></li>
          </ul>
        </div>

        <p class="mt-16 text-[clamp(3.5rem,15vw,13rem)] leading-[0.8] tracking-[-0.03em] -ml-[0.04em] select-none" aria-hidden="true">
          Origiinales
        </p>

        <div class="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-base text-brand-soft">
          <p>&copy; {{ new Date().getFullYear() }} Origiinales</p>
          <ul class="flex flex-wrap gap-x-6 gap-y-2">
            <li v-for="link in legalLinks" :key="link.to">
              <NuxtLink :to="link.to" class="hover:text-brand-dark transition-colors">{{ link.text }}</NuxtLink>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const isOpen = ref(false)
const { count, load } = useCart()
onMounted(load)

const links = [
  { text: 'Tienda', to: '/tienda' },
  { text: 'Contacto', to: '/contacto' }
]

const legalLinks = [
  { text: 'Aviso legal', to: '/legal/aviso-legal' },
  { text: 'Privacidad', to: '/legal/privacidad' },
  { text: 'Cookies', to: '/legal/cookies' },
  { text: 'Condiciones de venta', to: '/legal/condiciones-de-venta' }
]
</script>
