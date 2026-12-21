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
  <div class="flex flex-col min-h-screen bg-brand-mint font-sans">
    <header class="bg-white shadow-sm sticky top-0 z-50">
      <nav class="container mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="shrink-0 flex items-center">
            <NuxtLink to="/admin/pedidos" class="text-xl font-bold font-serif text-brand-dark hover:text-brand-gold transition-colors">
              Origiinales · Panel
            </NuxtLink>
          </div>
          <div class="hidden sm:flex sm:space-x-8">
            <NuxtLink
              v-for="link in links"
              :key="link.to"
              :to="link.to"
              class="border-transparent text-gray-500 hover:border-brand-gold hover:text-brand-gold inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors duration-200"
              active-class="!border-brand-gold text-brand-dark"
            >
              {{ link.text }}
            </NuxtLink>
          </div>
          <div class="flex items-center space-x-2">
            <button type="button" class="hidden sm:inline-flex text-sm font-medium text-gray-500 hover:text-brand-gold transition-colors" @click="logout">
              Salir
            </button>
            <button type="button" class="sm:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-brand-pink focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-gold" aria-controls="mobile-menu" :aria-expanded="isOpen" @click="isOpen = !isOpen">
              <span class="sr-only">Abrir menú</span>
              <svg :class="isOpen ? 'hidden' : 'block'" class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <svg :class="isOpen ? 'block' : 'hidden'" class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      <div v-show="isOpen" id="mobile-menu" class="sm:hidden">
        <div class="pt-2 pb-3 space-y-1">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="border-transparent text-gray-600 hover:bg-brand-pink hover:border-brand-gold hover:text-brand-dark block pl-3 pr-4 py-2 border-l-4 text-base font-medium transition-colors duration-200"
            active-class="!border-brand-gold bg-brand-pink text-brand-dark"
            @click="isOpen = false"
          >
            {{ link.text }}
          </NuxtLink>
          <button type="button" class="block w-full text-left border-transparent text-gray-600 hover:bg-brand-pink hover:text-brand-dark border-l-4 pl-3 pr-4 py-2 text-base font-medium" @click="logout">
            Salir
          </button>
        </div>
      </div>
    </header>

    <main class="grow container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <slot />
    </main>
  </div>
</template>
