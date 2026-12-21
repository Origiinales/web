<script setup lang="ts">
import type { OrderStatus } from '../../../../shared/utils/orders'

definePageMeta({ layout: 'admin', middleware: 'admin' })

type Order = {
  id: number, status: OrderStatus, customerName: string, customerEmail: string, customerPhone: string | null
  shippingAddress: { line1: string, line2?: string, city: string, postalCode: string, state?: string, country: string }
  subtotalCents: number, shippingCents: number, discountCents: number, discountCode: string | null, totalCents: number
  trackingNumber: string | null, internalNotes: string, createdAt: string, stripePaymentIntentId: string | null
  lines: { id: number, title: string, unitPriceCents: number, quantity: number, customization: string | null }[]
  refunds: { id: number, amountCents: number, reason: string, createdAt: string }[]
  refundableCents: number
}

const route = useRoute()
const call = $fetch as (url: string, opts: { method: string, body?: object }) => Promise<{ emailError?: boolean }>
const { data: order, refresh, error: loadError } = await useFetch<Order>(`/api/admin/orders/${route.params.id}`)

const form = reactive({
  status: order.value?.status ?? 'pagado',
  trackingNumber: order.value?.trackingNumber ?? '',
  internalNotes: order.value?.internalNotes ?? '',
})
const refund = reactive({ amount: '', reason: '' })
const newRequestId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16).slice(-8)}-0000-4000-8000-${Math.random().toString(16).slice(2).padEnd(12, '0').slice(0, 12)}`)
const requestId = ref(newRequestId())
const busy = ref(false)
const message = ref('')
const notice = ref('')

function fail(e: unknown, fallback: string) {
  notice.value = ''
  message.value = (e as { statusCode?: number }).statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : serverMessage(e) || fallback
}

async function save() {
  message.value = ''
  notice.value = ''
  busy.value = true
  try {
    const r = await call(`/api/admin/orders/${route.params.id}`, {
      method: 'PATCH',
      body: { status: form.status, trackingNumber: form.trackingNumber, internalNotes: form.internalNotes },
    })
    notice.value = r.emailError ? 'Guardado, pero no se ha podido enviar el email de envío al cliente.' : 'Guardado.'
    await refresh()
  } catch (e) {
    fail(e, 'No se ha podido guardar. Inténtalo de nuevo.')
  } finally {
    busy.value = false
  }
}

async function doRefund() {
  message.value = ''
  notice.value = ''
  if (!order.value) return
  const cents = refund.amount.trim() ? parseEuros(refund.amount) : order.value.refundableCents
  if (!cents) {
    message.value = 'Escribe un importe válido, por ejemplo 12,90.'
    return
  }
  if (!confirm(`Se devolverán ${formatPrice(cents)} al cliente. ¿Continuar?`)) return
  busy.value = true
  try {
    await call(`/api/admin/orders/${route.params.id}/refunds`, { method: 'POST', body: { amountCents: cents, reason: refund.reason, requestId: requestId.value } })
    requestId.value = newRequestId()
    refund.amount = ''
    refund.reason = ''
    notice.value = 'Devolución hecha.'
    await refresh()
  } catch (e) {
    fail(e, 'No se ha podido hacer la devolución.')
    const code = (e as { statusCode?: number }).statusCode ?? 0
    if ((code >= 400 && code < 500) || code === 502) requestId.value = newRequestId()
    await refresh()
  } finally {
    busy.value = false
  }
}

const date = (iso: string) => new Date(iso).toLocaleString('es-ES')
const input = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold'
const button = 'rounded-md bg-brand-dark px-4 py-2 text-sm font-medium text-white hover:bg-brand-gold transition-colors disabled:opacity-50'
const card = 'space-y-2 rounded-lg bg-white p-4 shadow-sm'
</script>

<template>
  <div class="max-w-2xl space-y-6">
    <NuxtLink to="/admin/pedidos" class="text-sm text-gray-600 hover:text-brand-gold">← Pedidos</NuxtLink>

    <p v-if="loadError" role="alert" class="text-sm text-red-700">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : loadError.statusCode === 404 ? 'Pedido no encontrado.' : 'No se ha podido cargar el pedido.' }}
    </p>

    <template v-else-if="order">
      <div>
        <h1 class="text-2xl font-bold font-serif text-brand-dark">Pedido {{ formatOrderNumber(order.id) }}</h1>
        <p class="text-sm text-gray-600">{{ date(order.createdAt) }}</p>
        <p v-if="isRemoteZone(order.shippingAddress.postalCode)" class="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-sm text-amber-900">Revisar envío (Canarias/Ceuta/Melilla)</p>
      </div>

      <p v-if="message" role="alert" class="text-sm text-red-700">{{ message }}</p>
      <p v-if="notice" role="status" class="text-sm text-green-800">{{ notice }}</p>

      <section :class="card">
        <h2 class="font-semibold">Qué preparar</h2>
        <ul class="divide-y divide-gray-100">
          <li v-for="l in order.lines" :key="l.id" class="py-2">
            <p class="font-medium">{{ l.quantity }} × {{ l.title }} <span class="font-normal text-gray-600">({{ formatPrice(l.unitPriceCents) }})</span></p>
            <p v-if="l.customization" class="mt-1 rounded bg-brand-gold/20 px-2 py-1 text-base font-semibold text-brand-dark">Personalización: {{ l.customization }}</p>
          </li>
        </ul>
        <dl class="space-y-1 border-t border-gray-100 pt-2 text-sm">
          <div class="flex justify-between"><dt>Subtotal</dt><dd>{{ formatPrice(order.subtotalCents) }}</dd></div>
          <div class="flex justify-between"><dt>Envío</dt><dd>{{ formatPrice(order.shippingCents) }}</dd></div>
          <div v-if="order.discountCents > 0" class="flex justify-between"><dt>Descuento{{ order.discountCode ? ` (${order.discountCode})` : '' }}</dt><dd>-{{ formatPrice(order.discountCents) }}</dd></div>
          <div class="flex justify-between font-semibold"><dt>Total</dt><dd>{{ formatPrice(order.totalCents) }}</dd></div>
        </dl>
      </section>

      <section :class="card">
        <h2 class="font-semibold">Cliente y envío</h2>
        <p>{{ order.customerName }}</p>
        <p><a :href="`mailto:${order.customerEmail}`" class="text-brand-gold underline">{{ order.customerEmail }}</a></p>
        <p v-if="order.customerPhone"><a :href="`tel:${order.customerPhone}`" class="text-brand-gold underline">{{ order.customerPhone }}</a></p>
        <address class="not-italic text-sm">
          {{ order.shippingAddress.line1 }}<br>
          <template v-if="order.shippingAddress.line2">{{ order.shippingAddress.line2 }}<br></template>
          {{ order.shippingAddress.postalCode }} {{ order.shippingAddress.city }}<br>
          <template v-if="order.shippingAddress.state">{{ order.shippingAddress.state }}<br></template>
          {{ order.shippingAddress.country }}
        </address>
      </section>

      <form :class="card" @submit.prevent="save">
        <h2 class="font-semibold">Gestión</h2>
        <label class="block text-sm"><span class="font-medium">Estado</span>
          <select v-model="form.status" :class="input">
            <option v-for="s in ORDER_STATUSES" :key="s" :value="s">{{ ORDER_STATUS_LABELS[s] }}</option>
          </select>
        </label>
        <label class="block text-sm"><span class="font-medium">Número de seguimiento</span>
          <input v-model="form.trackingNumber" :class="input" maxlength="100">
        </label>
        <label class="block text-sm"><span class="font-medium">Notas internas</span>
          <textarea v-model="form.internalNotes" :class="input" rows="3" maxlength="5000" />
        </label>
        <button type="submit" :class="button" :disabled="busy">Guardar</button>
      </form>

      <section :class="card">
        <h2 class="font-semibold">Devoluciones</h2>
        <ul v-if="order.refunds.length" class="text-sm">
          <li v-for="r in order.refunds" :key="r.id">{{ formatPrice(r.amountCents) }} · {{ date(r.createdAt) }}<span v-if="r.reason"> · {{ r.reason }}</span></li>
        </ul>
        <p class="text-sm">Queda por devolver: <strong>{{ formatPrice(order.refundableCents) }}</strong></p>
        <p v-if="!order.stripePaymentIntentId" class="text-sm text-gray-600">Este pedido no tuvo pago, no hay nada que devolver.</p>
        <form v-else-if="order.refundableCents > 0" class="space-y-2" @submit.prevent="doRefund">
          <label class="block text-sm"><span class="font-medium">Importe (€)</span>
            <input v-model="refund.amount" :class="input" inputmode="decimal" :placeholder="`Todo (${formatPrice(order.refundableCents)})`">
          </label>
          <label class="block text-sm"><span class="font-medium">Motivo</span>
            <input v-model="refund.reason" :class="input" maxlength="500">
          </label>
          <button type="submit" :class="button" :disabled="busy">Devolver</button>
        </form>
      </section>
    </template>
  </div>
</template>
