<script setup lang="ts">
import { imageUrl } from '../../../shared/utils/images'

type Image = { id: number, blobKey: string }

const props = defineProps<{ productId: number, images: Image[] }>()
const emit = defineEmits<{ changed: [] }>()

const call = $fetch as (url: string, opts: { method: string, body?: object }) => Promise<unknown>
const base = computed(() => `/api/admin/products/${props.productId}/images`)
const message = ref('')
const uploading = ref(false)
const progress = ref('')

function fail(e: unknown) {
  const statusCode = (e as { statusCode?: number }).statusCode
  const statusMessage = serverMessage(e)
  if (statusCode === 403) message.value = 'Tu cuenta ya no tiene acceso al panel.'
  else if (statusCode === 400 || statusCode === 404) message.value = statusMessage || 'No se ha podido guardar. Inténtalo de nuevo.'
  else message.value = 'No se ha podido guardar. Inténtalo de nuevo.'
}

async function run(fn: () => Promise<unknown>) {
  message.value = ''
  try {
    await fn()
  } catch (e) {
    fail(e)
  }
  emit('changed')
}

async function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  if (!files.length) return
  uploading.value = true
  message.value = ''
  try {
    for (const [i, file] of files.entries()) {
      progress.value = `Subiendo foto ${i + 1} de ${files.length}…`
      const body = new FormData()
      const small = await resizeImage(file)
      body.append('file', small, small.name)
      await $fetch(base.value, { method: 'POST', body })
    }
  } catch (e) {
    fail(e)
  } finally {
    uploading.value = false
    progress.value = ''
    emit('changed')
  }
}

function move(from: number, to: number) {
  const ids = props.images.map(i => i.id)
  const [id] = ids.splice(from, 1)
  ids.splice(to, 0, id!)
  return run(() => call(`${base.value}/order`, { method: 'PUT', body: { ids } }))
}

const remove = (image: Image) => {
  if (!confirm('¿Borrar esta foto?')) return
  return run(() => call(`${base.value}/${image.id}`, { method: 'DELETE' }))
}

const btn = 'rounded-md px-2 py-1 text-xs text-gray-600 hover:bg-brand-pink disabled:opacity-30 focus:outline-none focus:ring-2 focus:ring-brand-gold'
</script>

<template>
  <div class="space-y-3">
    <p v-if="message" role="alert" class="text-sm text-red-700">{{ message }}</p>
    <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <li v-for="(image, i) in images" :key="image.id" class="rounded-lg bg-white p-2 shadow-sm">
        <img :src="imageUrl(image.blobKey, 300)" :alt="`Foto ${i + 1}`" class="aspect-square w-full rounded object-cover">
        <p v-if="i === 0" class="mt-1 text-xs font-semibold text-brand-dark">Principal</p>
        <div class="mt-1 flex flex-wrap gap-1">
          <button type="button" :class="btn" :disabled="i === 0" :aria-label="`Mover la foto ${i + 1} a la izquierda`" @click="move(i, i - 1)">←</button>
          <button type="button" :class="btn" :disabled="i === images.length - 1" :aria-label="`Mover la foto ${i + 1} a la derecha`" @click="move(i, i + 1)">→</button>
          <button v-if="i > 0" type="button" :class="btn" @click="move(i, 0)">Hacer principal</button>
          <button type="button" :class="btn" :aria-label="`Borrar la foto ${i + 1}`" @click="remove(image)">Borrar</button>
        </div>
      </li>
    </ul>
    <p v-if="!images.length" class="text-sm text-gray-500">Aún no hay fotos.</p>
    <label class="block text-sm">
      <span class="font-medium">Añadir fotos</span>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp" :disabled="uploading" class="mt-1 block w-full text-sm" @change="upload">
    </label>
    <p v-if="progress" role="status" class="text-sm text-gray-600">{{ progress }}</p>
  </div>
</template>
