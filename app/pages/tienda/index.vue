<script setup lang="ts">
import { ref, computed } from 'vue'

useHead({
  title: 'Tienda - Origiinales',
  meta: [
    { name: 'description', content: 'Descubre nuestra colección de productos únicos para bodas, bautizos, comuniones y más.' }
  ]
})

const route = useRoute()

const [{ data: products }, { data: categories }] = await Promise.all([
  useFetch('/api/products'),
  useFetch('/api/categories'),
])

const selectedCategorySlug = ref(typeof route.query.categoria === 'string' ? route.query.categoria : 'todos')
const searchQuery = ref('')

const filteredProducts = computed(() => {
  let list = products.value ?? []

  if (selectedCategorySlug.value !== 'todos') {
    list = list.filter(p => p.categories.some(c => c.slug === selectedCategorySlug.value))
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase()
    list = list.filter(p => p.title.toLowerCase().includes(q))
  }

  return list
})

const filters = computed(() => [{ slug: 'todos', name: 'Todo' }, ...(categories.value ?? [])])
</script>

<template>
  <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14">
    <header class="grid grid-cols-1 md:grid-cols-12 gap-6 items-end mb-10">
      <div class="md:col-span-7">
        <h1 class="text-[clamp(2.75rem,1.6rem+4.2vw,5.25rem)] leading-[1.02] tracking-[-0.02em]">Tienda</h1>
        <p class="mt-4 text-xl max-w-[40ch]">
          Detalles únicos hechos con amor para tus momentos más especiales.
        </p>
      </div>
      <div class="md:col-span-5 relative">
        <label for="search" class="sr-only">Buscar productos</label>
        <svg class="absolute left-5 top-1/2 -translate-y-1/2 size-5 text-brand-soft pointer-events-none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
        </svg>
        <input
          id="search"
          v-model="searchQuery"
          type="search"
          placeholder="Buscar productos"
          class="w-full h-13 pl-13 pr-12 rounded-full bg-brand-dark/5 text-lg placeholder:text-brand-soft focus:bg-white focus:outline-2 focus:outline-brand-gold-ink transition-colors"
        >
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-1 top-1/2 -translate-y-1/2 size-11 flex items-center justify-center text-brand-soft hover:text-brand-dark cursor-pointer"
          aria-label="Borrar búsqueda"
          @click="searchQuery = ''"
        >
          <svg class="size-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>
    </header>

    <div class="flex gap-2 mb-12 overflow-x-auto pb-2 -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap [scrollbar-width:none]" role="group" aria-label="Filtrar por categoría">
      <button
        v-for="cat in filters"
        :key="cat.slug"
        type="button"
        class="h-11 px-5 rounded-full text-lg whitespace-nowrap transition-colors cursor-pointer"
        :class="selectedCategorySlug === cat.slug ? 'bg-brand-dark text-white' : 'bg-brand-dark/5 hover:bg-brand-dark/10'"
        :aria-pressed="selectedCategorySlug === cat.slug"
        @click="selectedCategorySlug = cat.slug"
      >
        {{ cat.name }}
      </button>
    </div>

    <TransitionGroup
      name="product-grid"
      tag="ul"
      class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-4"
    >
      <li v-for="product in filteredProducts" :key="product.id" class="reveal">
        <ProductTile :product="product" heading="h2" />
      </li>
    </TransitionGroup>

    <div v-if="filteredProducts.length === 0" class="py-20 text-xl text-brand-soft">
      <p v-if="searchQuery">No hay productos que coincidan con "{{ searchQuery }}".</p>
      <p v-else>Todavía no hay productos en esta categoría.</p>
      <button
        type="button"
        class="mt-4 text-brand-dark underline underline-offset-6 decoration-brand-gold decoration-2 hover:text-brand-gold-ink cursor-pointer"
        @click="() => { selectedCategorySlug = 'todos'; searchQuery = '' }"
      >
        Ver todos los productos
      </button>
    </div>
  </div>
</template>

<style scoped>
.product-grid-enter-active {
  transition: opacity 0.4s ease-out, transform 0.4s ease-out;
}
.product-grid-enter-from {
  opacity: 0;
  transform: translateY(16px);
}
@media (prefers-reduced-motion: reduce) {
  .product-grid-enter-active { transition: none; }
}
</style>
