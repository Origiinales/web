<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

type Discount = {
  id: string, code: string, active: boolean, kind: 'percent' | 'amount', value: number,
  timesRedeemed: number, maxRedemptions: number | null, expiresAt: string | null, minimumCents: number | null
}

const call = $fetch as (url: string, opts: { method: string, body: object }) => Promise<unknown>
const { data: items, refresh, error: loadError } = await useFetch<Discount[]>('/api/admin/discounts')

const message = ref('')
const form = reactive({ code: '', kind: 'percent' as 'percent' | 'amount', value: '', expiresOn: '', maxRedemptions: '', minimum: '' })

function fail(e: unknown) {
  const statusCode = (e as { statusCode?: number }).statusCode
  if (statusCode === 403) message.value = 'Tu cuenta ya no tiene acceso al panel.'
  else message.value = serverMessage(e) || 'No se ha podido guardar. Inténtalo de nuevo.'
}

const date = (iso: string) => new Date(iso).toLocaleDateString('es-ES')
const discountLabel = (d: Discount) => (d.kind === 'percent' ? `${d.value} %` : formatPrice(d.value))
const usesLabel = (d: Discount) => (d.maxRedemptions ? `${d.timesRedeemed} / ${d.maxRedemptions}` : String(d.timesRedeemed))

async function create() {
  message.value = ''
  const value = form.kind === 'percent' ? Number(form.value) : parseEuros(form.value)
  const minimumCents = form.minimum ? parseEuros(form.minimum) : undefined
  if (!form.code.trim() || !value || minimumCents === null) {
    message.value = 'Revisa el código, el descuento y el pedido mínimo.'
    return
  }
  const body: Record<string, unknown> = { code: form.code, kind: form.kind, value }
  if (form.expiresOn) body.expiresAt = new Date(`${form.expiresOn}T23:59:59`).toISOString()
  if (form.maxRedemptions) body.maxRedemptions = Number(form.maxRedemptions)
  if (minimumCents) body.minimumCents = minimumCents
  try {
    await $fetch('/api/admin/discounts', { method: 'POST', body })
    Object.assign(form, { code: '', value: '', expiresOn: '', maxRedemptions: '', minimum: '' })
    await refresh()
  } catch (e) {
    fail(e)
  }
}

async function toggle(d: Discount) {
  message.value = ''
  try {
    await call(`/api/admin/discounts/${d.id}`, { method: 'PATCH', body: { active: !d.active } })
  } catch (e) {
    fail(e)
  }
  await refresh()
}

const field = 'rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold'
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold font-serif text-brand-dark">Descuentos</h1>
    <p class="text-sm text-gray-600">Los códigos no hacen gratis el envío.</p>

    <p v-if="message || loadError" role="alert" class="text-sm text-red-700">
      {{ message || (loadError?.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los códigos.') }}
    </p>

    <form class="grid gap-3 rounded-lg bg-white p-4 shadow-sm sm:grid-cols-2" @submit.prevent="create">
      <label class="flex flex-col gap-1 text-sm">Código
        <input v-model="form.code" :class="field" maxlength="30" required placeholder="BODA10">
      </label>
      <label class="flex flex-col gap-1 text-sm">Tipo
        <select v-model="form.kind" :class="field">
          <option value="percent">Porcentaje</option>
          <option value="amount">Importe fijo</option>
        </select>
      </label>
      <label class="flex flex-col gap-1 text-sm">{{ form.kind === 'percent' ? 'Descuento (%)' : 'Descuento (€)' }}
        <input v-model="form.value" :class="field" inputmode="decimal" required>
      </label>
      <label class="flex flex-col gap-1 text-sm">Pedido mínimo (€, opcional)
        <input v-model="form.minimum" :class="field" inputmode="decimal">
      </label>
      <label class="flex flex-col gap-1 text-sm">Usos máximos (opcional)
        <input v-model="form.maxRedemptions" :class="field" type="number" min="1" step="1">
      </label>
      <label class="flex flex-col gap-1 text-sm">Caduca el (opcional)
        <input v-model="form.expiresOn" :class="field" type="date">
      </label>
      <div class="sm:col-span-2">
        <button type="submit" class="rounded-md bg-brand-dark px-4 py-2 text-sm font-medium text-white hover:bg-brand-gold transition-colors">Crear código</button>
      </div>
    </form>

    <ul class="space-y-2">
      <li v-for="d in items" :key="d.id" class="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-3 shadow-sm">
        <div class="text-sm">
          <p class="font-medium text-brand-dark">{{ d.code }} · {{ discountLabel(d) }}</p>
          <p class="text-gray-600">
            Usos: {{ usesLabel(d) }}
            <template v-if="d.expiresAt"> · Caduca: {{ date(d.expiresAt) }}</template>
            <template v-if="d.minimumCents"> · Mínimo: {{ formatPrice(d.minimumCents) }}</template>
          </p>
        </div>
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" role="switch" :checked="d.active" @change="toggle(d)">
          {{ d.active ? 'Activo' : 'Inactivo' }}
        </label>
      </li>
      <li v-if="items && !items.length" class="text-sm text-gray-500">Aún no hay códigos.</li>
    </ul>
  </div>
</template>
