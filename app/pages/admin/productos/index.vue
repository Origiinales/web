<script setup lang="ts">
import { formatPrice } from '../../../../shared/utils/money'
import { imageUrl } from '../../../../shared/utils/images'

definePageMeta({ layout: 'admin', middleware: 'admin' })

type Row = { id: number, title: string, priceCents: number, visible: boolean, image: string | null, categories: string[] }

const call = $fetch as (url: string, opts: { method: string, body?: object }) => Promise<unknown>
const { data, refresh, error: loadError } = await useFetch<Row[]>('/api/admin/products')
const search = ref('')
const message = ref('')

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return (data.value ?? []).filter(r => r.title.toLowerCase().includes(q))
})

async function toggle(row: Row) {
  message.value = ''
  try {
    const product = await $fetch<Record<string, unknown>>(`/api/admin/products/${row.id}`)
    await call(`/api/admin/products/${row.id}`, { method: 'PATCH', body: { ...product, visible: !row.visible } })
  } catch (e) {
    message.value = (e as { statusCode?: number }).statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se ha podido guardar. Inténtalo de nuevo.'
  }
  await refresh()
}

const input = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold'
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between gap-4">
      <h1 class="text-2xl font-bold font-serif text-brand-dark">Productos</h1>
      <NuxtLink to="/admin/productos/nuevo" class="rounded-md bg-brand-dark px-4 py-2 text-sm font-medium text-white hover:bg-brand-gold transition-colors">Nuevo producto</NuxtLink>
    </div>

    <p v-if="message || loadError" role="alert" class="text-sm text-red-700">
      {{ message || (loadError?.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los productos.') }}
    </p>

    <input v-model="search" :class="[input, 'sm:max-w-sm']" type="search" placeholder="Buscar por título" aria-label="Buscar por título">

    <ul class="space-y-2 sm:hidden">
      <li v-for="r in rows" :key="r.id" class="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm">
        <img v-if="r.image" :src="imageUrl(r.image, 120)" alt="" class="size-16 rounded object-cover">
        <div v-else class="size-16 rounded bg-gray-100" />
        <div class="min-w-0 grow">
          <NuxtLink :to="`/admin/productos/${r.id}`" class="block truncate font-medium text-brand-dark">{{ r.title }}</NuxtLink>
          <p class="text-sm text-gray-600">{{ formatPrice(r.priceCents) }}</p>
          <p class="truncate text-xs text-gray-500">{{ r.categories.join(', ') || 'Sin categoría' }}</p>
        </div>
        <label class="flex items-center gap-1 text-xs">
          <input type="checkbox" :checked="r.visible" @change="toggle(r)"> Visible
        </label>
      </li>
    </ul>

    <table class="hidden w-full rounded-lg bg-white text-left text-sm shadow-sm sm:table">
      <thead class="border-b border-gray-200 text-gray-500">
        <tr>
          <th class="p-3"><span class="sr-only">Foto</span></th>
          <th class="p-3">Título</th>
          <th class="p-3">Precio</th>
          <th class="p-3">Categorías</th>
          <th class="p-3">Visible</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.id" class="border-b border-gray-100 last:border-0">
          <td class="p-3"><img v-if="r.image" :src="imageUrl(r.image, 120)" alt="" class="size-12 rounded object-cover"></td>
          <td class="p-3"><NuxtLink :to="`/admin/productos/${r.id}`" class="font-medium text-brand-dark hover:text-brand-gold">{{ r.title }}</NuxtLink></td>
          <td class="p-3">{{ formatPrice(r.priceCents) }}</td>
          <td class="p-3">{{ r.categories.join(', ') }}</td>
          <td class="p-3"><input type="checkbox" :checked="r.visible" :aria-label="`Visible: ${r.title}`" @change="toggle(r)"></td>
        </tr>
      </tbody>
    </table>
    <p v-if="!rows.length" class="text-sm text-gray-500">No hay productos.</p>
  </div>
</template>
