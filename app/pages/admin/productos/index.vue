<script setup lang="ts">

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

async function toggle(row: Row, box: HTMLInputElement) {
  message.value = ''
  try {
    const product = await $fetch<Record<string, unknown>>(`/api/admin/products/${row.id}`)
    await call(`/api/admin/products/${row.id}`, { method: 'PATCH', body: { ...product, visible: !row.visible } })
  } catch (e) {
    box.checked = row.visible
    message.value = (e as { statusCode?: number }).statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se ha podido guardar. Inténtalo de nuevo.'
  }
  await refresh()
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <h1 class="adm-h1">Productos</h1>
      <NuxtLink to="/admin/productos/nuevo" class="adm-btn">Nuevo producto</NuxtLink>
    </div>

    <p v-if="message || loadError" role="alert" class="adm-error">
      {{ message || (loadError?.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los productos.') }}
    </p>

    <input v-model="search" class="adm-field rounded-full sm:max-w-sm" type="search" placeholder="Buscar por título" aria-label="Buscar por título">

    <ul class="space-y-2 md:hidden">
      <li v-for="r in rows" :key="r.id" class="flex items-center gap-4 bg-brand-dark/[0.03] p-3">
        <div class="size-16 shrink-0 p-1.5" :class="tileField(r.id)">
          <img v-if="r.image" :src="imageUrl(r.image, 120)" alt="" class="size-full object-cover">
        </div>
        <div class="min-w-0 grow">
          <NuxtLink :to="`/admin/productos/${r.id}`" class="block truncate text-xl">{{ r.title }}</NuxtLink>
          <p class="text-brand-soft"><span class="tabular-nums">{{ formatPrice(r.priceCents) }}</span> · {{ r.categories.join(', ') || 'Sin categoría' }}</p>
        </div>
        <label class="flex items-center gap-2 text-base">
          <input type="checkbox" class="size-5" :checked="r.visible" @change="toggle(r, $event.target as HTMLInputElement)"> Visible
        </label>
      </li>
    </ul>

    <table class="hidden md:table w-full text-left border-separate border-spacing-y-1">
      <thead class="text-base text-brand-soft">
        <tr>
          <th class="px-4 pb-2 font-normal"><span class="sr-only">Foto</span></th>
          <th class="px-4 pb-2 font-normal">Título</th>
          <th class="px-4 pb-2 font-normal text-right">Precio</th>
          <th class="px-4 pb-2 font-normal">Categorías</th>
          <th class="px-4 pb-2 font-normal">Visible</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.id" class="bg-brand-dark/[0.03] hover:bg-brand-dark/[0.06] transition-colors">
          <td class="p-2 w-20">
            <div class="size-16 p-1.5" :class="tileField(r.id)">
              <img v-if="r.image" :src="imageUrl(r.image, 120)" alt="" class="size-full object-cover">
            </div>
          </td>
          <td class="p-4"><NuxtLink :to="`/admin/productos/${r.id}`" class="underline-offset-4 decoration-brand-gold hover:underline">{{ r.title }}</NuxtLink></td>
          <td class="p-4 text-right tabular-nums">{{ formatPrice(r.priceCents) }}</td>
          <td class="p-4 text-brand-soft">{{ r.categories.join(', ') }}</td>
          <td class="p-4"><input type="checkbox" class="size-5 cursor-pointer" :checked="r.visible" :aria-label="`Visible: ${r.title}`" @change="toggle(r, $event.target as HTMLInputElement)"></td>
        </tr>
      </tbody>
    </table>
    <p v-if="!rows.length" class="text-brand-soft">No hay productos.</p>
  </div>
</template>
