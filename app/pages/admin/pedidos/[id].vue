<script setup lang="ts">

definePageMeta({ layout: 'admin', middleware: 'admin' })

type Order = {
  id: number, status: OrderStatus, customerName: string, customerEmail: string, customerPhone: string | null
  shippingAddress: { line1: string, line2?: string, city: string, postalCode: string, state?: string, country: string }
  subtotalCents: number, shippingCents: number, discountCents: number, discountCode: string | null, totalCents: number
  trackingNumber: string | null, internalNotes: string, createdAt: string, stripePaymentIntentId: string | null
  lines: { id: number, title: string, unitPriceCents: number, quantity: number, customization: string | null }[]
  withdrawals: { id: number, name: string, details: string, createdAt: string }[]
  unsentEmails: { id: number, to: string, subject: string, createdAt: string }[]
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
    notice.value = r.emailError ? 'Guardado, pero no se ha podido enviar el email de envío al cliente. Puedes reintentarlo aquí abajo.' : 'Guardado.'
    await refresh()
  } catch (e) {
    fail(e, 'No se ha podido guardar. Inténtalo de nuevo.')
  } finally {
    busy.value = false
  }
}

async function resolveEmail(id: number, method: 'POST' | 'DELETE') {
  if (method === 'DELETE' && !confirm('Este email no se enviará. ¿Continuar?')) return
  message.value = ''
  notice.value = ''
  busy.value = true
  try {
    await call(`/api/admin/orders/${route.params.id}/emails/${id}`, { method })
    notice.value = method === 'POST' ? 'Email enviado.' : 'Email cancelado.'
  } catch (e) {
    fail(e, 'No se ha podido completar. Inténtalo de nuevo.')
  } finally {
    await refresh()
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
</script>

<template>
  <div class="space-y-8">
    <NuxtLink to="/admin/pedidos" class="adm-back"><span aria-hidden="true">←</span> Pedidos</NuxtLink>

    <p v-if="loadError" role="alert" class="adm-error">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : loadError.statusCode === 404 ? 'Pedido no encontrado.' : 'No se ha podido cargar el pedido.' }}
    </p>

    <template v-else-if="order">
      <div>
        <h1 class="adm-h1">Pedido {{ formatOrderNumber(order.id) }}</h1>
        <p class="mt-3 flex flex-wrap items-center gap-3 text-brand-soft">
          <span>{{ date(order.createdAt) }}</span>
          <span class="adm-flag bg-brand-dark/5 text-brand-dark">{{ ORDER_STATUS_LABELS[order.status] }}</span>
          <span v-if="isRemoteZone(order.shippingAddress.postalCode)" class="adm-flag text-brand-dark">Revisar envío (Canarias/Ceuta/Melilla)</span>
        </p>
      </div>

      <p v-if="message" role="alert" class="adm-error">{{ message }}</p>
      <p v-if="notice" role="status" class="adm-ok">{{ notice }}</p>

      <section v-if="order.unsentEmails.length" class="adm-panel space-y-4">
        <h2 class="adm-h2">Emails sin enviar</h2>
        <div v-for="m in order.unsentEmails" :key="m.id" class="flex flex-wrap items-center gap-3">
          <p class="grow basis-72">{{ m.subject }}<br><span class="break-all text-base text-brand-soft">Para {{ m.to }} · {{ date(m.createdAt) }}</span></p>
          <button type="button" class="adm-btn" :disabled="busy" :aria-label="`Reintentar: ${m.subject}`" @click="resolveEmail(m.id, 'POST')">Reintentar</button>
          <button type="button" class="adm-btn-quiet px-5" :disabled="busy" :aria-label="`Cancelar: ${m.subject}`" @click="resolveEmail(m.id, 'DELETE')">Cancelar</button>
        </div>
      </section>

      <div class="grid gap-8 lg:grid-cols-12 lg:gap-12 items-start">
        <div class="lg:col-span-7 space-y-8">
          <section class="adm-card">
            <h2 class="adm-h2 mb-4">Qué preparar</h2>
            <ul class="space-y-4">
              <li v-for="l in order.lines" :key="l.id">
                <p class="text-xl">{{ l.quantity }} × {{ l.title }} <span class="text-lg text-brand-soft tabular-nums">({{ formatPrice(l.unitPriceCents) }})</span></p>
                <p v-if="l.customization" class="mt-2 bg-brand-gold/25 px-4 py-2 text-xl whitespace-pre-line">Personalización: {{ l.customization }}</p>
              </li>
            </ul>
            <dl class="mt-8 space-y-1 tabular-nums text-brand-soft">
              <div class="flex justify-between"><dt>Subtotal</dt><dd>{{ formatPrice(order.subtotalCents) }}</dd></div>
              <div class="flex justify-between"><dt>Envío</dt><dd>{{ formatPrice(order.shippingCents) }}</dd></div>
              <div v-if="order.discountCents > 0" class="flex justify-between"><dt>Descuento{{ order.discountCode ? ` (${order.discountCode})` : '' }}</dt><dd>-{{ formatPrice(order.discountCents) }}</dd></div>
              <div class="flex justify-between pt-2 text-2xl text-brand-dark"><dt>Total</dt><dd>{{ formatPrice(order.totalCents) }}</dd></div>
            </dl>
          </section>

          <section class="adm-card">
            <h2 class="adm-h2 mb-4">Cliente y envío</h2>
            <div class="grid gap-6 sm:grid-cols-2">
              <div class="space-y-1">
                <p class="text-xl">{{ order.customerName }}</p>
                <p><a :href="`mailto:${order.customerEmail}`" class="break-all text-brand-gold-ink underline underline-offset-4">{{ order.customerEmail }}</a></p>
                <p v-if="order.customerPhone"><a :href="`tel:${order.customerPhone}`" class="text-brand-gold-ink underline underline-offset-4">{{ order.customerPhone }}</a></p>
              </div>
              <address class="not-italic">
                {{ order.shippingAddress.line1 }}<br>
                <template v-if="order.shippingAddress.line2">{{ order.shippingAddress.line2 }}<br></template>
                {{ order.shippingAddress.postalCode }} {{ order.shippingAddress.city }}<br>
                <template v-if="order.shippingAddress.state">{{ order.shippingAddress.state }}<br></template>
                {{ order.shippingAddress.country }}
              </address>
            </div>
          </section>
        </div>

        <div class="lg:col-span-5 space-y-8">
          <form class="adm-panel space-y-5" @submit.prevent="save">
            <h2 class="adm-h2">Gestión</h2>
            <label class="block">
              <span class="adm-label">Estado</span>
              <select v-model="form.status" class="adm-field bg-white">
                <option v-for="s in ORDER_STATUSES" :key="s" :value="s">{{ ORDER_STATUS_LABELS[s] }}</option>
              </select>
            </label>
            <label class="block">
              <span class="adm-label">Número de seguimiento</span>
              <input v-model="form.trackingNumber" class="adm-field bg-white" maxlength="100">
            </label>
            <label class="block">
              <span class="adm-label">Notas internas</span>
              <textarea v-model="form.internalNotes" class="adm-field bg-white" rows="4" maxlength="5000" />
            </label>
            <button type="submit" class="adm-btn" :disabled="busy">Guardar</button>
          </form>

          <section class="adm-card space-y-4">
            <h2 class="adm-h2">Devoluciones</h2>
            <div v-for="w in order.withdrawals" :key="w.id" class="bg-brand-gold/25 px-4 py-3">
              <p>{{ w.name }} desistió el {{ formatDateTime(w.createdAt) }}</p>
              <p class="whitespace-pre-line">{{ w.details || 'Todo el pedido' }}</p>
            </div>
            <ul v-if="order.refunds.length" class="space-y-1 text-base">
              <li v-for="r in order.refunds" :key="r.id"><span class="tabular-nums">{{ formatPrice(r.amountCents) }}</span> · {{ date(r.createdAt) }}<span v-if="r.reason"> · {{ r.reason }}</span></li>
            </ul>
            <p>Queda por devolver: <span class="text-xl tabular-nums">{{ formatPrice(order.refundableCents) }}</span></p>
            <p v-if="!order.stripePaymentIntentId" class="text-brand-soft">Este pedido no tuvo pago, no hay nada que devolver.</p>
            <form v-else-if="order.refundableCents > 0" class="space-y-5" @submit.prevent="doRefund">
              <label class="block">
                <span class="adm-label">Importe (€)</span>
                <input v-model="refund.amount" class="adm-field" inputmode="decimal" :placeholder="`Todo (${formatPrice(order.refundableCents)})`">
              </label>
              <label class="block">
                <span class="adm-label">Motivo</span>
                <input v-model="refund.reason" class="adm-field" maxlength="500">
              </label>
              <button type="submit" class="adm-btn" :disabled="busy">Devolver</button>
            </form>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>
