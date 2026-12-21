<script setup lang="ts">
import { formatPrice, parseEuros } from '../../../../shared/utils/money'

definePageMeta({ layout: 'admin', middleware: 'admin' })

type Product = {
  id: number, title: string, slug: string, priceCents: number, descriptionHtml: string, isCustomizable: boolean
  minQuantity: number, maxQuantity: number | null, visible: boolean, categoryIds: number[], images: { id: number, blobKey: string }[]
}

const route = useRoute()
const isNew = route.params.id === 'nuevo'
const call = $fetch as (url: string, opts: { method: string, body?: object }) => Promise<unknown>

const { data: categories } = await useFetch<{ id: number, name: string }[]>('/api/admin/categories')
const { data: product, refresh, error: loadError } = isNew
  ? { data: ref<Product | null>(null), refresh: async () => {}, error: ref(null) }
  : await useFetch<Product>(`/api/admin/products/${route.params.id}`)

const form = reactive({
  title: product.value?.title ?? '',
  price: product.value ? formatPrice(product.value.priceCents).replace(/[^\d,]/g, '') : '',
  descriptionHtml: product.value?.descriptionHtml ?? '',
  categoryIds: [...(product.value?.categoryIds ?? [])],
  isCustomizable: product.value?.isCustomizable ?? false,
  minQuantity: String(product.value?.minQuantity ?? 1),
  maxQuantity: product.value?.maxQuantity === null || product.value === null ? '' : String(product.value?.maxQuantity ?? ''),
  visible: product.value?.visible ?? true,
})
const errors = reactive({ title: '', price: '', quantity: '' })
const message = ref('')
const saved = ref(false)

function fail(e: unknown) {
  const statusCode = (e as { statusCode?: number }).statusCode
  const statusMessage = serverMessage(e)
  if (statusCode === 403) message.value = 'Tu cuenta ya no tiene acceso al panel.'
  else if (statusCode === 409 || statusCode === 400 || statusCode === 404) message.value = statusMessage || 'No se ha podido guardar. Revisa los datos e inténtalo de nuevo.'
  else message.value = 'No se ha podido guardar. Revisa los datos e inténtalo de nuevo.'
}

async function save() {
  message.value = ''
  saved.value = false
  const priceCents = parseEuros(form.price)
  const min = Number(form.minQuantity)
  const max = form.maxQuantity.trim() === '' ? null : Number(form.maxQuantity)
  errors.title = form.title.trim() ? '' : 'Escribe un título'
  errors.price = priceCents ? '' : 'Escribe un precio, por ejemplo 12,90'
  errors.quantity = !Number.isInteger(min) || min < 1 || (max !== null && (!Number.isInteger(max) || max < min))
    ? 'Revisa las cantidades: el mínimo es 1 o más y el máximo no puede ser menor'
    : ''
  if (errors.title || errors.price || errors.quantity) return
  const body = {
    title: form.title.trim(),
    slug: product.value?.slug,
    priceCents,
    descriptionHtml: form.descriptionHtml,
    isCustomizable: form.isCustomizable,
    minQuantity: min,
    maxQuantity: max,
    visible: form.visible,
    categoryIds: form.categoryIds,
  }
  try {
    if (isNew) {
      const created = await $fetch<{ id: number }>('/api/admin/products', { method: 'POST', body })
      await navigateTo(`/admin/productos/${created.id}`)
      return
    }
    await call(`/api/admin/products/${route.params.id}`, { method: 'PATCH', body })
    saved.value = true
    await refresh()
  } catch (e) {
    fail(e)
  }
}

async function remove() {
  if (!confirm('Se borrará el producto y sus fotos. Los pedidos ya hechos se conservan.')) return
  try {
    await call(`/api/admin/products/${route.params.id}`, { method: 'DELETE' })
    await navigateTo('/admin/productos')
  } catch (e) {
    fail(e)
  }
}

const input = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold'
</script>

<template>
  <div class="max-w-2xl space-y-6">
    <NuxtLink to="/admin/productos" class="text-sm text-gray-600 hover:text-brand-gold">← Productos</NuxtLink>
    <h1 class="text-2xl font-bold font-serif text-brand-dark">{{ isNew ? 'Nuevo producto' : 'Editar producto' }}</h1>

    <p v-if="loadError" role="alert" class="text-sm text-red-700">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se ha podido cargar el producto.' }}
    </p>

    <form v-else class="space-y-5" novalidate @submit.prevent="save">
      <label class="block text-sm">
        <span class="font-medium">Título</span>
        <input v-model="form.title" :class="input" maxlength="200" required>
        <span v-if="errors.title" role="alert" class="text-red-700">{{ errors.title }}</span>
      </label>

      <label class="block text-sm">
        <span class="font-medium">Precio (€)</span>
        <input v-model="form.price" :class="input" inputmode="decimal" placeholder="12,90">
        <span v-if="errors.price" role="alert" class="text-red-700">{{ errors.price }}</span>
      </label>

      <div class="text-sm">
        <span class="font-medium">Descripción</span>
        <AdminRichTextEditor v-model="form.descriptionHtml" />
      </div>

      <fieldset class="text-sm">
        <legend class="font-medium">Categorías</legend>
        <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1">
          <label v-for="c in categories ?? []" :key="c.id" class="flex items-center gap-1">
            <input v-model="form.categoryIds" type="checkbox" :value="c.id"> {{ c.name }}
          </label>
        </div>
      </fieldset>

      <label class="flex items-center gap-2 text-sm"><input v-model="form.isCustomizable" type="checkbox"> Personalizable</label>

      <div class="grid grid-cols-2 gap-3 text-sm">
        <label class="block"><span class="font-medium">Cantidad mínima</span><input v-model="form.minQuantity" :class="input" inputmode="numeric"></label>
        <label class="block"><span class="font-medium">Cantidad máxima</span><input v-model="form.maxQuantity" :class="input" inputmode="numeric" placeholder="Sin máximo"></label>
        <span v-if="errors.quantity" role="alert" class="col-span-2 text-red-700">{{ errors.quantity }}</span>
      </div>

      <label class="flex items-center gap-2 text-sm"><input v-model="form.visible" type="checkbox"> Visible en la tienda</label>

      <p v-if="message" role="alert" class="text-sm text-red-700">{{ message }}</p>
      <p v-if="saved" role="status" class="text-sm text-green-700">Guardado.</p>

      <div class="flex gap-3">
        <button type="submit" class="rounded-md bg-brand-dark px-4 py-2 text-sm font-medium text-white hover:bg-brand-gold transition-colors">Guardar</button>
        <button v-if="!isNew" type="button" class="rounded-md px-4 py-2 text-sm text-red-700 hover:bg-red-50" @click="remove">Borrar producto</button>
      </div>
    </form>

    <section v-if="!isNew && product" class="space-y-2">
      <h2 class="text-lg font-bold font-serif text-brand-dark">Fotos</h2>
      <AdminProductImages :product-id="product.id" :images="product.images" @changed="refresh" />
    </section>
    <p v-else-if="isNew" class="text-sm text-gray-500">Guarda el producto para poder añadir fotos.</p>
  </div>
</template>
