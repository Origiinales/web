<script setup lang="ts">
import 'cropperjs/dist/cropper.css'
import type Cropper from 'cropperjs'

const props = defineProps<{ blobKey: string, busy: boolean }>()
const emit = defineEmits<{ save: [file: File], close: [] }>()

const dialog = ref<HTMLDialogElement>()
const img = ref<HTMLImageElement>()
let cropper: Cropper | null = null

onMounted(async () => {
  dialog.value!.showModal()
  const { default: CropperJs } = await import('cropperjs')
  cropper = new CropperJs(img.value!, { aspectRatio: 4 / 5, viewMode: 2, autoCropArea: 1, background: false, zoomOnWheel: false, guides: false })
})
onBeforeUnmount(() => cropper?.destroy())

function rotate(degrees: number) {
  if (!cropper) return
  cropper.rotate(degrees)
  const box = cropper.getContainerData()
  const turned = cropper.getCanvasData()
  const image = cropper.getImageData()
  cropper.zoomTo(image.width / image.naturalWidth * Math.min(box.width / turned.width, box.height / turned.height))
  const fitted = cropper.getCanvasData()
  cropper.setCanvasData({ left: (box.width - fitted.width) / 2, top: (box.height - fitted.height) / 2 })
  const c = cropper.getCanvasData()
  const height = Math.min(c.height, c.width * 5 / 4)
  cropper.setCropBoxData({ left: c.left + (c.width - height * 4 / 5) / 2, top: c.top + (c.height - height) / 2, width: height * 4 / 5, height })
}

async function save() {
  const canvas = cropper?.getCroppedCanvas({ maxWidth: 1600, maxHeight: 2000, fillColor: '#fff', imageSmoothingQuality: 'high' })
  const blob = canvas && await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88))
  if (blob) emit('save', new File([blob], 'foto.jpg', { type: 'image/jpeg' }))
}

const iconBtn = 'adm-btn-quiet size-12 bg-white/70 text-brand-dark'
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[calc(100%-2rem)] max-w-3xl bg-brand-paper p-5 sm:p-8 font-serif text-lg text-brand-dark backdrop:bg-brand-dark/60"
    aria-labelledby="image-editor-title"
    @close="emit('close')"
  >
    <h2 id="image-editor-title" class="adm-h2">Recortar y girar</h2>
    <p class="mt-1 text-base text-brand-soft">El recorte tiene la forma de las fotos de la tienda.</p>

    <div class="mt-5 h-[min(60svh,36rem)] bg-brand-lilac">
      <img ref="img" :src="`/img/${props.blobKey}`" alt="Foto que estás editando" class="block max-w-full">
    </div>

    <div class="mt-5 flex flex-wrap items-center gap-2">
      <button type="button" :class="iconBtn" aria-label="Girar a la izquierda" title="Girar a la izquierda" @click="rotate(-90)">
        <svg class="size-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3" /></svg>
      </button>
      <button type="button" :class="iconBtn" aria-label="Girar a la derecha" title="Girar a la derecha" @click="rotate(90)">
        <svg class="size-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m15 15 6-6m0 0-6-6m6 6H9a6 6 0 0 0 0 12h3" /></svg>
      </button>
      <div class="ml-auto flex items-center gap-2">
        <button type="button" class="adm-btn-quiet px-5" :disabled="busy" @click="dialog?.close()">Cancelar</button>
        <button type="button" class="adm-btn" :disabled="busy" @click="save">{{ busy ? 'Guardando…' : 'Guardar' }}</button>
      </div>
    </div>
  </dialog>
</template>

<style>
.cropper-view-box {
  outline: 2px solid var(--color-brand-gold);
  outline-color: var(--color-brand-gold);
}
.cropper-line,
.cropper-point {
  background-color: var(--color-brand-gold);
}
.cropper-point {
  border-radius: 9999px;
  opacity: 1;
}
</style>
