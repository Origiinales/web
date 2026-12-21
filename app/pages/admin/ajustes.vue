<script setup lang="ts">
import { formatPrice, parseEuros } from '../../../shared/utils/money'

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

const input = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold'
</script>

<template>
  <div class="max-w-xl space-y-6">
    <h1 class="text-2xl font-bold font-serif text-brand-dark">Ajustes</h1>

    <p v-if="loadError" role="alert" class="text-sm text-red-700">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los ajustes.' }}
    </p>

    <form class="space-y-4 rounded-lg bg-white p-4 shadow-sm sm:p-6" novalidate @submit.prevent="save">
      <label class="block space-y-1">
        <span class="text-sm font-medium text-brand-dark">Precio de envío (€)</span>
        <input v-model="shipping" :class="input" inputmode="decimal" :aria-invalid="!!errors.shipping">
        <span v-if="errors.shipping" role="alert" class="text-sm text-red-700">{{ errors.shipping }}</span>
      </label>
      <label class="block space-y-1">
        <span class="text-sm font-medium text-brand-dark">Envío gratis desde (€)</span>
        <input v-model="threshold" :class="input" inputmode="decimal" :aria-invalid="!!errors.threshold">
        <span v-if="errors.threshold" role="alert" class="text-sm text-red-700">{{ errors.threshold }}</span>
      </label>
      <label class="block space-y-1">
        <span class="text-sm font-medium text-brand-dark">WhatsApp</span>
        <input v-model="whatsapp" :class="input" inputmode="numeric" placeholder="34600111222" :aria-invalid="!!errors.whatsapp">
        <span class="text-xs text-gray-500">Solo números, con el 34 delante.</span>
        <span v-if="errors.whatsapp" role="alert" class="block text-sm text-red-700">{{ errors.whatsapp }}</span>
      </label>
      <label class="block space-y-1">
        <span class="text-sm font-medium text-brand-dark">Email de avisos</span>
        <input v-model="email" :class="input" type="email" required>
      </label>

      <p v-if="message" role="alert" class="text-sm text-red-700">{{ message }}</p>
      <p v-if="saved" role="status" class="text-sm text-green-700">Ajustes guardados.</p>

      <button type="submit" class="w-full rounded-md bg-brand-dark px-4 py-2 text-sm font-medium text-white hover:bg-brand-gold transition-colors sm:w-auto">
        Guardar
      </button>
    </form>
  </div>
</template>
