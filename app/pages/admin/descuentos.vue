<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

type Discount = {
  id: string, code: string, active: boolean, kind: 'percent' | 'amount', value: number,
  timesRedeemed: number, maxRedemptions: number | null, expiresAt: string | null, minimumCents: number | null
}

const call = $fetch as (url: string, opts: { method: string, body?: object }) => Promise<unknown>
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

async function toggle(d: Discount, box: HTMLInputElement) {
  message.value = ''
  try {
    await call(`/api/admin/discounts/${d.id}`, { method: 'PATCH', body: { active: !d.active } })
  } catch (e) {
    box.checked = d.active
    fail(e)
  }
  await refresh()
}

async function remove(d: Discount) {
  if (!confirm(`Se borrará el código ${d.code} y no se podrá recuperar. Los pedidos que lo usaron se conservan.`)) return
  message.value = ''
  try {
    await call(`/api/admin/discounts/${d.id}`, { method: 'DELETE' })
  } catch (e) {
    fail(e)
  }
  await refresh()
}
</script>

<template>
  <div class="space-y-8">
    <div>
      <h1 class="adm-h1">Descuentos</h1>
      <p class="mt-3 text-brand-soft">Los códigos no hacen gratis el envío.</p>
    </div>

    <p v-if="message || loadError" role="alert" class="adm-error">
      {{ message || (loadError?.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los códigos.') }}
    </p>

    <div class="grid gap-10 lg:grid-cols-12 lg:gap-16 items-start">
      <form class="adm-panel lg:col-span-5 lg:order-last grid gap-5 sm:grid-cols-2" @submit.prevent="create">
        <h2 class="adm-h2 sm:col-span-2">Nuevo código</h2>
        <label class="block">
          <span class="adm-label">Código</span>
          <input v-model="form.code" class="adm-field bg-white uppercase" maxlength="30" required placeholder="BODA10">
        </label>
        <label class="block">
          <span class="adm-label">Tipo</span>
          <select v-model="form.kind" class="adm-field bg-white">
            <option value="percent">Porcentaje</option>
            <option value="amount">Importe fijo</option>
          </select>
        </label>
        <label class="block">
          <span class="adm-label">{{ form.kind === 'percent' ? 'Descuento (%)' : 'Descuento (€)' }}</span>
          <input v-model="form.value" class="adm-field bg-white" inputmode="decimal" required>
        </label>
        <label class="block">
          <span class="adm-label">Pedido mínimo (€, opcional)</span>
          <input v-model="form.minimum" class="adm-field bg-white" inputmode="decimal">
        </label>
        <label class="block">
          <span class="adm-label">Usos máximos (opcional)</span>
          <input v-model="form.maxRedemptions" class="adm-field bg-white" type="number" min="1" step="1">
        </label>
        <label class="block">
          <span class="adm-label">Caduca el (opcional)</span>
          <input v-model="form.expiresOn" class="adm-field bg-white" type="date">
        </label>
        <div class="sm:col-span-2">
          <button type="submit" class="adm-btn">Crear código</button>
        </div>
      </form>

      <ul class="lg:col-span-7 space-y-1">
        <li v-for="d in items" :key="d.id" class="flex flex-wrap items-center justify-between gap-3 bg-brand-dark/[0.03] p-4 sm:px-5" :class="{ 'text-brand-soft': !d.active }">
          <div>
            <p class="text-xl"><span class="tracking-wide">{{ d.code }}</span> · <span class="tabular-nums">{{ discountLabel(d) }}</span></p>
            <p class="text-base text-brand-soft">
              Usos: {{ usesLabel(d) }}
              <template v-if="d.expiresAt"> · Caduca: {{ date(d.expiresAt) }}</template>
              <template v-if="d.minimumCents"> · Mínimo: {{ formatPrice(d.minimumCents) }}</template>
            </p>
          </div>
          <div class="flex items-center gap-3">
            <label class="flex items-center gap-2 text-base cursor-pointer">
              <input type="checkbox" role="switch" class="size-5 cursor-pointer" :checked="d.active" @change="toggle(d, $event.target as HTMLInputElement)">
              {{ d.active ? 'Activo' : 'Inactivo' }}
            </label>
            <button type="button" class="adm-btn-quiet underline underline-offset-4" :aria-label="`Borrar ${d.code}`" @click="remove(d)">Borrar</button>
          </div>
        </li>
        <li v-if="items && !items.length" class="text-brand-soft">Aún no hay códigos.</li>
      </ul>
    </div>
  </div>
</template>
