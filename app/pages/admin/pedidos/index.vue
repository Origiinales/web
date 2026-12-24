<script setup lang="ts">

definePageMeta({ layout: 'admin', middleware: 'admin' })

type Row = { id: number, createdAt: string, customerName: string, totalCents: number, status: OrderStatus, postalCode: string, hasUnsentEmails: boolean }

const status = ref<OrderStatus | ''>('')
const { data, error: loadError } = await useFetch<Row[]>('/api/admin/orders', { query: computed(() => (status.value ? { status: status.value } : {})) })
const date = (iso: string) => new Date(iso).toLocaleDateString('es-ES')
</script>

<template>
  <div class="space-y-8">
    <h1 class="adm-h1">Pedidos</h1>

    <div class="flex gap-2 overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap" role="group" aria-label="Filtrar por estado">
      <button type="button" class="adm-chip" :aria-pressed="status === ''" @click="status = ''">Todos</button>
      <button v-for="s in ORDER_STATUSES" :key="s" type="button" class="adm-chip" :aria-pressed="status === s" @click="status = s">{{ ORDER_STATUS_LABELS[s] }}</button>
    </div>

    <p v-if="loadError" role="alert" class="adm-error">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los pedidos.' }}
    </p>

    <ul class="space-y-2 md:hidden">
      <li v-for="o in data" :key="o.id">
        <NuxtLink :to="`/admin/pedidos/${o.id}`" class="block bg-brand-dark/[0.03] p-4 hover:bg-brand-dark/[0.06] transition-colors">
          <span class="flex items-baseline justify-between gap-3 text-xl">
            <span>{{ formatOrderNumber(o.id) }}</span><span class="tabular-nums">{{ formatPrice(o.totalCents) }}</span>
          </span>
          <span class="block text-brand-soft">{{ o.customerName }} · {{ date(o.createdAt) }}</span>
          <span class="mt-2 flex flex-wrap gap-2">
            <span class="adm-flag bg-brand-dark/5">{{ ORDER_STATUS_LABELS[o.status] }}</span>
            <span v-if="o.hasUnsentEmails" class="adm-flag">Email sin enviar</span>
            <span v-if="isRemoteZone(o.postalCode)" class="adm-flag">Revisar envío (Canarias/Ceuta/Melilla)</span>
          </span>
        </NuxtLink>
      </li>
    </ul>

    <table class="hidden md:table w-full text-left border-separate border-spacing-y-1">
      <thead class="text-base text-brand-soft">
        <tr><th class="px-4 pb-2 font-normal">Pedido</th><th class="px-4 pb-2 font-normal">Fecha</th><th class="px-4 pb-2 font-normal">Cliente</th><th class="px-4 pb-2 font-normal text-right">Total</th><th class="px-4 pb-2 font-normal">Estado</th></tr>
      </thead>
      <tbody>
        <tr v-for="o in data" :key="o.id" class="bg-brand-dark/[0.03] hover:bg-brand-dark/[0.06] transition-colors">
          <td class="p-4"><NuxtLink :to="`/admin/pedidos/${o.id}`" class="underline-offset-4 decoration-brand-gold hover:underline">{{ formatOrderNumber(o.id) }}</NuxtLink></td>
          <td class="p-4 tabular-nums">{{ date(o.createdAt) }}</td>
          <td class="p-4">{{ o.customerName }}</td>
          <td class="p-4 text-right tabular-nums">{{ formatPrice(o.totalCents) }}</td>
          <td class="p-4">
            {{ ORDER_STATUS_LABELS[o.status] }}
            <span v-if="o.hasUnsentEmails" class="adm-flag ml-2">Email sin enviar</span>
            <span v-if="isRemoteZone(o.postalCode)" class="adm-flag ml-2">Revisar envío (Canarias/Ceuta/Melilla)</span>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-if="data && !data.length" class="text-brand-soft">No hay pedidos.</p>
  </div>
</template>
