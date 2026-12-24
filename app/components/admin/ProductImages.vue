<script setup lang="ts">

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
      if (!small) throw createError({ statusCode: 400, statusMessage: `No se ha podido preparar la foto «${file.name}». Guárdala como JPG o PNG e inténtalo de nuevo.` })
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

const editing = ref<Image | null>(null)
const savingEdit = ref(false)

async function saveEdit(file: File) {
  if (!editing.value) return
  savingEdit.value = true
  message.value = ''
  try {
    const body = new FormData()
    body.append('file', file, file.name)
    await $fetch(`${base.value}/${editing.value.id}`, { method: 'PUT', body })
    editing.value = null
  } catch (e) {
    fail(e)
  } finally {
    savingEdit.value = false
    emit('changed')
  }
}

const remove = (image: Image) => {
  if (!confirm('¿Borrar esta foto?')) return
  return run(() => call(`${base.value}/${image.id}`, { method: 'DELETE' }))
}

const btn = 'adm-btn-quiet px-2'
</script>

<template>
  <div class="space-y-4">
    <p v-if="message" role="alert" class="adm-error">{{ message }}</p>
    <ul class="grid grid-cols-2 gap-3">
      <li v-for="(image, i) in images" :key="image.id">
        <div class="relative aspect-square p-[8%]" :class="tileField(productId)">
          <img :src="imageUrl(image.blobKey, 300)" :alt="`Foto ${i + 1}`" class="size-full object-cover">
          <span v-if="i === 0" class="absolute top-2 left-2 rounded-full bg-brand-dark px-3 py-0.5 text-sm text-white">Principal</span>
          <button v-else type="button" class="absolute top-2 left-2 rounded-full bg-white/90 px-3 py-0.5 text-sm hover:bg-white cursor-pointer" @click="move(i, 0)">Hacer principal</button>
          <button type="button" class="absolute bottom-2 right-2 rounded-full bg-white/90 px-3 py-0.5 text-sm hover:bg-white cursor-pointer" :aria-label="`Recortar o girar la foto ${i + 1}`" @click="editing = image">Editar</button>
        </div>
        <div class="mt-1 flex flex-wrap items-center gap-0.5 text-base">
          <button type="button" :class="btn" :disabled="i === 0" :aria-label="`Mover la foto ${i + 1} a la izquierda`" @click="move(i, i - 1)">←</button>
          <button type="button" :class="btn" :disabled="i === images.length - 1" :aria-label="`Mover la foto ${i + 1} a la derecha`" @click="move(i, i + 1)">→</button>
          <button type="button" :class="btn" class="ml-auto" :aria-label="`Borrar la foto ${i + 1}`" @click="remove(image)">Borrar</button>
        </div>
      </li>
    </ul>
    <p v-if="!images.length" class="text-brand-soft">Aún no hay fotos.</p>
    <label
      class="flex flex-col items-center justify-center gap-1 px-5 py-8 text-center bg-white/70 hover:bg-white cursor-pointer transition-colors has-focus-visible:outline-2 has-focus-visible:outline-brand-gold-ink"
      :class="{ 'opacity-50 cursor-wait': uploading }"
    >
      <span>Añadir fotos</span>
      <span class="text-base text-brand-soft">JPG, PNG o WebP. Puedes elegir varias.</span>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp" :disabled="uploading" class="sr-only" @change="upload">
    </label>
    <p v-if="progress" role="status" class="text-brand-soft">{{ progress }}</p>
    <AdminImageEditor v-if="editing" :blob-key="editing.blobKey" :busy="savingEdit" @save="saveEdit" @close="editing = null" />
  </div>
</template>
