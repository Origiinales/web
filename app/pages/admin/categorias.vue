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
</script>

<template>
  <div class="max-w-2xl space-y-8">
    <h1 class="adm-h1">Categorías</h1>

    <p v-if="message || loadError" role="alert" class="adm-error">
      {{ message || (loadError?.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar las categorías.') }}
    </p>

    <form class="adm-panel flex flex-col gap-3 sm:flex-row" @submit.prevent="add">
      <input v-model="newName" class="adm-field bg-white" placeholder="Nueva categoría" aria-label="Nombre de la nueva categoría" maxlength="80">
      <button type="submit" class="adm-btn shrink-0">Añadir</button>
    </form>

    <ul class="space-y-1">
      <li v-for="(c, i) in list" :key="c.id" class="flex flex-col gap-2 bg-brand-dark/[0.03] p-2 sm:flex-row sm:items-center">
        <input v-model="c.name" class="adm-field bg-transparent" :aria-label="`Nombre de ${c.name}`" maxlength="80" @change="rename(c)">
        <div class="flex items-center justify-end gap-1">
          <button type="button" class="adm-btn-quiet" :disabled="i === 0" :aria-label="`Subir ${c.name}`" @click="move(i, -1)">
            <svg class="size-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 19V5m-6 6 6-6 6 6" /></svg>
          </button>
          <button type="button" class="adm-btn-quiet" :disabled="i === list.length - 1" :aria-label="`Bajar ${c.name}`" @click="move(i, 1)">
            <svg class="size-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14m6-6-6 6-6-6" /></svg>
          </button>
          <button type="button" class="adm-btn-quiet underline underline-offset-4" :aria-label="`Borrar ${c.name}`" @click="remove(c)">Borrar</button>
        </div>
      </li>
      <li v-if="!list.length" class="text-brand-soft">Aún no hay categorías.</li>
    </ul>
  </div>
</template>
