<script setup lang="ts">

definePageMeta({ layout: 'admin', middleware: 'admin' })

type Product = {
  id: number, title: string, slug: string, priceCents: number, descriptionHtml: string, isCustomizable: boolean, customizationHint: string | null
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
  customizationHint: product.value?.customizationHint ?? '',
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
    customizationHint: form.customizationHint.trim(),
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
</script>

<template>
  <div class="space-y-8">
    <NuxtLink to="/admin/productos" class="adm-back"><span aria-hidden="true">←</span> Productos</NuxtLink>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <h1 class="adm-h1">{{ isNew ? 'Nuevo producto' : product?.title || 'Editar producto' }}</h1>
      <NuxtLink v-if="product?.visible" :to="`/tienda/${product.slug}`" class="text-brand-soft underline underline-offset-4 hover:text-brand-dark">Ver en la tienda</NuxtLink>
    </div>

    <p v-if="loadError" role="alert" class="adm-error">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se ha podido cargar el producto.' }}
    </p>

    <div v-else class="grid gap-10 lg:grid-cols-12 lg:gap-16 items-start">
      <form class="lg:col-span-7 space-y-6" novalidate @submit.prevent="save">
        <label class="block">
          <span class="adm-label">Título</span>
          <input v-model="form.title" class="adm-field" maxlength="200" required>
          <span v-if="errors.title" role="alert" class="adm-field-error">{{ errors.title }}</span>
        </label>

        <div class="grid gap-6 sm:grid-cols-3">
          <label class="block">
            <span class="adm-label">Precio (€)</span>
            <input v-model="form.price" class="adm-field" inputmode="decimal" placeholder="12,90">
            <span v-if="errors.price" role="alert" class="adm-field-error">{{ errors.price }}</span>
          </label>
          <label class="block">
            <span class="adm-label">Cantidad mínima</span>
            <input v-model="form.minQuantity" class="adm-field" inputmode="numeric">
          </label>
          <label class="block">
            <span class="adm-label">Cantidad máxima</span>
            <input v-model="form.maxQuantity" class="adm-field" inputmode="numeric" placeholder="Sin máximo">
          </label>
          <span v-if="errors.quantity" role="alert" class="adm-field-error sm:col-span-3 -mt-4">{{ errors.quantity }}</span>
        </div>

        <div>
          <span class="adm-label">Descripción</span>
          <AdminRichTextEditor v-model="form.descriptionHtml" />
        </div>

        <fieldset>
          <legend class="adm-label">Categorías</legend>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="c in categories ?? []"
              :key="c.id"
              class="inline-flex items-center h-11 px-5 rounded-full bg-brand-dark/5 hover:bg-brand-dark/10 has-checked:bg-brand-dark has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-gold-ink cursor-pointer transition-colors"
            >
              <input v-model="form.categoryIds" type="checkbox" :value="c.id" class="sr-only"> {{ c.name }}
            </label>
          </div>
        </fieldset>

        <div class="space-y-3">
          <label class="flex items-center gap-3 cursor-pointer"><input v-model="form.isCustomizable" type="checkbox" class="size-5"> Personalizable</label>
          <label v-if="form.isCustomizable" class="block pl-8">
            <span class="adm-label">Qué tiene que escribir el cliente</span>
            <textarea v-model="form.customizationHint" class="adm-field bg-white" rows="2" maxlength="300" placeholder="Ej.: Nombres de los novios y fecha de la boda (Ana y Luis · 14/06/2027)" />
            <span class="text-brand-soft">Sale en la ficha, encima del cuadro de texto. Si lo dejas vacío: «Escribe el texto tal como quieres que aparezca».</span>
          </label>
          <label class="flex items-center gap-3 cursor-pointer"><input v-model="form.visible" type="checkbox" class="size-5"> Visible en la tienda</label>
        </div>

        <p v-if="message" role="alert" class="adm-error">{{ message }}</p>
        <p v-if="saved" role="status" class="adm-ok">Guardado.</p>

        <div class="flex flex-wrap items-center gap-3 pt-2">
          <button type="submit" class="adm-btn">Guardar</button>
          <button v-if="!isNew" type="button" class="adm-btn-quiet px-5 text-red-800 hover:text-red-900 hover:bg-brand-pink" @click="remove">Borrar producto</button>
        </div>
      </form>

      <section class="lg:col-span-5 adm-card space-y-4">
        <h2 class="adm-h2">Fotos</h2>
        <AdminProductImages v-if="!isNew && product" :product-id="product.id" :images="product.images" @changed="refresh" />
        <p v-else class="text-brand-soft">Guarda el producto para poder añadir fotos.</p>
      </section>
    </div>
  </div>
</template>
