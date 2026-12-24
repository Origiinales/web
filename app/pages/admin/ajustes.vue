<script setup lang="ts">

definePageMeta({ layout: 'admin', middleware: 'admin' })

type AdminSettings = { shippingCents: number, freeShippingThresholdCents: number, whatsappNumber: string, notifyEmail: string }

const { data, error: loadError } = await useFetch<AdminSettings>('/api/admin/settings')

const euros = (cents?: number) => cents === undefined ? '' : formatPrice(cents).replace(/[^\d,]/g, '')
const shipping = ref(euros(data.value?.shippingCents))
const threshold = ref(euros(data.value?.freeShippingThresholdCents))
const whatsapp = ref(data.value?.whatsappNumber ?? '')
const email = ref(data.value?.notifyEmail ?? '')
const errors = reactive({ shipping: '', threshold: '', whatsapp: '' })
const message = ref('')
const saved = ref(false)

const moneyError = 'Escribe un importe, por ejemplo 4,95'

async function save() {
  message.value = ''
  saved.value = false
  const shippingCents = parseEuros(shipping.value)
  const thresholdCents = parseEuros(threshold.value)
  errors.shipping = shippingCents === null ? moneyError : ''
  errors.threshold = thresholdCents === null ? moneyError : ''
  errors.whatsapp = /^\d*$/.test(whatsapp.value.trim()) ? '' : 'Solo números, con el 34 delante'
  if (shippingCents === null || thresholdCents === null || errors.whatsapp) return
  try {
    await $fetch('/api/admin/settings', {
      method: 'PUT',
      body: { shippingCents, freeShippingThresholdCents: thresholdCents, whatsappNumber: whatsapp.value.trim(), notifyEmail: email.value.trim() },
    })
    saved.value = true
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode
    message.value = code === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se ha podido guardar. Revisa los datos e inténtalo de nuevo.'
  }
}
</script>

<template>
  <div class="max-w-2xl space-y-8">
    <h1 class="adm-h1">Ajustes</h1>

    <p v-if="loadError" role="alert" class="adm-error">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los ajustes.' }}
    </p>

    <form class="adm-panel space-y-6" novalidate @submit.prevent="save">
      <div class="grid gap-6 sm:grid-cols-2">
        <label class="block">
          <span class="adm-label">Precio de envío (€)</span>
          <input v-model="shipping" class="adm-field bg-white" inputmode="decimal" :aria-invalid="!!errors.shipping">
          <span v-if="errors.shipping" role="alert" class="adm-field-error">{{ errors.shipping }}</span>
        </label>
        <label class="block">
          <span class="adm-label">Envío gratis desde (€)</span>
          <input v-model="threshold" class="adm-field bg-white" inputmode="decimal" :aria-invalid="!!errors.threshold">
          <span v-if="errors.threshold" role="alert" class="adm-field-error">{{ errors.threshold }}</span>
        </label>
      </div>
      <label class="block">
        <span class="adm-label">WhatsApp</span>
        <input v-model="whatsapp" class="adm-field bg-white" inputmode="numeric" placeholder="34600111222" :aria-invalid="!!errors.whatsapp">
        <span class="mt-1 block text-base text-brand-soft">Solo números, con el 34 delante.</span>
        <span v-if="errors.whatsapp" role="alert" class="adm-field-error">{{ errors.whatsapp }}</span>
      </label>
      <label class="block">
        <span class="adm-label">Email de avisos</span>
        <input v-model="email" class="adm-field bg-white" type="email" required maxlength="254">
      </label>

      <p v-if="message" role="alert" class="adm-error">{{ message }}</p>
      <p v-if="saved" role="status" class="adm-ok">Ajustes guardados.</p>

      <button type="submit" class="adm-btn w-full sm:w-auto">Guardar</button>
    </form>
  </div>
</template>
