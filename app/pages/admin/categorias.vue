<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

type Category = { id: number, name: string, slug: string }

const call = $fetch as (url: string, opts: { method: string, body?: object }) => Promise<unknown>
const itemUrl = (c: Category) => `/api/admin/categories/${c.id}`

const { data: items, refresh, error: loadError } = await useFetch<Category[]>('/api/admin/categories')
const list = ref<Category[]>([])
watch(items, v => (list.value = v ? v.map(c => ({ ...c })) : []), { immediate: true })

const newName = ref('')
const message = ref('')

function fail(e: unknown) {
  const statusCode = (e as { statusCode?: number }).statusCode
  const statusMessage = serverMessage(e)
  if (statusCode === 403) message.value = 'Tu cuenta ya no tiene acceso al panel.'
  else if (statusCode === 409 || statusCode === 400 || statusCode === 404) message.value = statusMessage || 'No se ha podido guardar. Inténtalo de nuevo.'
  else message.value = 'No se ha podido guardar. Inténtalo de nuevo.'
}

async function run(fn: () => Promise<unknown>) {
  message.value = ''
  try {
    await fn()
    await refresh()
  } catch (e) {
    fail(e)
  }
}

const add = () => run(async () => {
  if (!newName.value.trim()) return
  await $fetch('/api/admin/categories', { method: 'POST', body: { name: newName.value } })
  newName.value = ''
})

const rename = (c: Category) => run(() => call(itemUrl(c), { method: 'PATCH', body: { name: c.name } }))

const remove = (c: Category) => {
  if (!confirm('Se quitará de los productos que la tienen. Los productos no se borran.')) return
  return run(() => call(itemUrl(c), { method: 'DELETE' }))
}

const move = (index: number, delta: number) => {
  const ids = list.value.map(c => c.id)
  const [id] = ids.splice(index, 1)
  ids.splice(index + delta, 0, id!)
  return run(() => call('/api/admin/categories/order', { method: 'PUT', body: { ids } }))
}

const input = 'min-w-0 grow rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold'
const iconBtn = 'rounded-md p-2 text-gray-500 hover:bg-brand-pink hover:text-brand-dark disabled:opacity-30 focus:outline-none focus:ring-2 focus:ring-brand-gold'
</script>

<template>
  <div class="max-w-2xl space-y-6">
    <h1 class="text-2xl font-bold font-serif text-brand-dark">Categorías</h1>

    <p v-if="message || loadError" role="alert" class="text-sm text-red-700">
      {{ message || (loadError?.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar las categorías.') }}
    </p>

    <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="add">
      <input v-model="newName" :class="input" placeholder="Nueva categoría" aria-label="Nombre de la nueva categoría" maxlength="80">
      <button type="submit" class="rounded-md bg-brand-dark px-4 py-2 text-sm font-medium text-white hover:bg-brand-gold transition-colors">
        Añadir
      </button>
    </form>

    <ul class="space-y-2">
      <li v-for="(c, i) in list" :key="c.id" class="flex flex-col gap-2 rounded-lg bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <input v-model="c.name" :class="input" :aria-label="`Nombre de ${c.name}`" maxlength="80" @change="rename(c)">
        <div class="flex items-center justify-end gap-1">
          <button type="button" :class="iconBtn" :disabled="i === 0" :aria-label="`Subir ${c.name}`" @click="move(i, -1)">↑</button>
          <button type="button" :class="iconBtn" :disabled="i === list.length - 1" :aria-label="`Bajar ${c.name}`" @click="move(i, 1)">↓</button>
          <button type="button" :class="iconBtn" :aria-label="`Borrar ${c.name}`" @click="remove(c)">✕</button>
        </div>
      </li>
      <li v-if="!list.length" class="text-sm text-gray-500">Aún no hay categorías.</li>
    </ul>
  </div>
</template>
