<script setup lang="ts">
import type { OrderStatus } from '../../../../shared/utils/orders'

definePageMeta({ layout: 'admin', middleware: 'admin' })

type Row = { id: number, createdAt: string, customerName: string, totalCents: number, status: OrderStatus, postalCode: string }

const status = ref<OrderStatus | ''>('')
const { data, error: loadError } = await useFetch<Row[]>('/api/admin/orders', { query: computed(() => (status.value ? { status: status.value } : {})) })
const date = (iso: string) => new Date(iso).toLocaleDateString('es-ES')
const tab = (active: boolean) => ['rounded-full px-3 py-1 text-sm', active ? 'bg-brand-dark text-white' : 'bg-white text-gray-700 hover:text-brand-gold']
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold font-serif text-brand-dark">Pedidos</h1>

    <div class="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
      <button type="button" :class="tab(status === '')" :aria-pressed="status === ''" @click="status = ''">Todos</button>
      <button v-for="s in ORDER_STATUSES" :key="s" type="button" :class="tab(status === s)" :aria-pressed="status === s" @click="status = s">{{ ORDER_STATUS_LABELS[s] }}</button>
    </div>

    <p v-if="loadError" role="alert" class="text-sm text-red-700">
      {{ loadError.statusCode === 403 ? 'Tu cuenta ya no tiene acceso al panel.' : 'No se han podido cargar los pedidos.' }}
    </p>

    <ul class="space-y-2 sm:hidden">
      <li v-for="o in data" :key="o.id" class="rounded-lg bg-white p-3 shadow-sm">
        <NuxtLink :to="`/admin/pedidos/${o.id}`" class="flex items-center justify-between font-medium text-brand-dark">
          <span>{{ formatOrderNumber(o.id) }}</span><span>{{ formatPrice(o.totalCents) }}</span>
        </NuxtLink>
        <p class="text-sm text-gray-600">{{ o.customerName }} · {{ date(o.createdAt) }}</p>
        <p class="text-xs text-gray-500">{{ ORDER_STATUS_LABELS[o.status] }}</p>
        <p v-if="isRemoteZone(o.postalCode)" class="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Revisar envío (Canarias/Ceuta/Melilla)</p>
      </li>
    </ul>

    <table class="hidden w-full rounded-lg bg-white text-left text-sm shadow-sm sm:table">
      <thead class="border-b border-gray-200 text-gray-500">
        <tr><th class="p-3">Pedido</th><th class="p-3">Fecha</th><th class="p-3">Cliente</th><th class="p-3">Total</th><th class="p-3">Estado</th></tr>
      </thead>
      <tbody>
        <tr v-for="o in data" :key="o.id" class="border-b border-gray-100 last:border-0">
          <td class="p-3"><NuxtLink :to="`/admin/pedidos/${o.id}`" class="font-medium text-brand-dark hover:text-brand-gold">{{ formatOrderNumber(o.id) }}</NuxtLink></td>
          <td class="p-3">{{ date(o.createdAt) }}</td>
          <td class="p-3">{{ o.customerName }}</td>
          <td class="p-3">{{ formatPrice(o.totalCents) }}</td>
          <td class="p-3">
            {{ ORDER_STATUS_LABELS[o.status] }}
            <span v-if="isRemoteZone(o.postalCode)" class="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Revisar envío (Canarias/Ceuta/Melilla)</span>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-if="data && !data.length" class="text-sm text-gray-500">No hay pedidos.</p>
  </div>
</template>
