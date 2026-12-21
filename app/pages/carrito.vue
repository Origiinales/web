<script setup lang="ts">
import { computed } from 'vue'

useHead({ title: 'Carrito - Origiinales' })

const route = useRoute()
const { lines, subtotalCents, setQuantity, remove } = useCart()
const paying = ref(false)
const serverProblems = ref<CartProblem[]>([])
const checkoutError = ref('')
watch(lines, () => { serverProblems.value = [] }, { deep: true })
const { data: settings } = await useFetch('/api/settings')

const cancelled = computed(() => route.query.cancelado === '1')

const problems = computed(() => {
  const rules = new Map(lines.value.map(l => [l.productId, {
    title: l.title,
    minQuantity: l.minQuantity,
    maxQuantity: l.maxQuantity,
    isCustomizable: l.isCustomizable
  }]))
  return cartProblems(lines.value, rules).filter(p => p.productId !== 0)
})

const allProblems = computed(() => [...problems.value, ...serverProblems.value.filter(p => p.productId !== 0)])
const problemIds = computed(() => new Set(allProblems.value.map(p => p.productId)))

async function pay() {
  paying.value = true
  serverProblems.value = []
  checkoutError.value = ''
  try {
    const { url } = await $fetch<{ url: string }>('/api/checkout', {
      method: 'POST',
      body: { lines: lines.value.map(({ productId, quantity, customization }) => ({ productId, quantity, customization })) },
    })
    await navigateTo(url, { external: true })
  } catch (e) {
    const found = (e as { data?: { data?: { problems?: CartProblem[] } } }).data?.data?.problems
    if (found) serverProblems.value = found
    else checkoutError.value = 'No hemos podido iniciar el pago. Inténtalo de nuevo.'
    paying.value = false
  }
}

function resetPaying(e: PageTransitionEvent) {
  if (e.persisted) paying.value = false
}
onMounted(() => window.addEventListener('pageshow', resetPaying))
onUnmounted(() => window.removeEventListener('pageshow', resetPaying))

const shipping = computed(() => (settings.value ? shippingCents(subtotalCents.value, settings.value) : 0))
</script>

<template>
  <div class="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-3xl mx-auto">
      <h1 class="font-serif text-3xl text-brand-dark mb-8">Tu carrito</h1>

      <p v-if="cancelled" class="bg-brand-pink/40 rounded-xl p-4 mb-6 text-sm text-brand-dark" role="status">
        El pago se ha cancelado. Tu carrito sigue aquí.
      </p>

      <div v-if="!lines.length" class="text-gray-600">
        <p class="mb-4">Tu carrito está vacío.</p>
        <NuxtLink to="/tienda" class="underline text-brand-gold">Ir a la tienda</NuxtLink>
      </div>

      <template v-else>
        <ul class="divide-y divide-gray-200 mb-8">
          <li v-for="(line, index) in lines" :key="`${line.productId}-${line.customization}`" class="flex gap-4 py-4" :class="problemIds.has(line.productId) && 'bg-brand-pink/20 -mx-2 px-2 rounded-md'">
            <div class="w-20 h-20 shrink-0 rounded-md overflow-hidden bg-gray-50">
              <img v-if="line.image" :src="imageUrl(line.image, 160)" :alt="line.title" class="w-full h-full object-cover">
            </div>
            <div class="grow">
              <NuxtLink :to="`/tienda/${line.slug}`" class="font-serif text-lg text-brand-dark hover:text-brand-gold">
                {{ line.title }}
              </NuxtLink>
              <p v-if="line.customization" class="text-sm text-gray-500">Personalización: {{ line.customization }}</p>
              <p class="text-sm text-gray-600">{{ formatPrice(line.priceCents) }} / unidad</p>
              <div class="flex items-center gap-4 mt-2">
                <div class="flex items-center border border-gray-200 rounded-full overflow-hidden">
                  <button
                    class="px-3 py-1 text-gray-600 hover:bg-gray-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    :disabled="line.quantity <= 1"
                    :aria-label="`Reducir cantidad de ${line.title}`"
                    @click="setQuantity(index, line.quantity - 1)"
                  >
                    −
                  </button>
                  <span class="px-3 py-1 text-brand-dark font-semibold min-w-8 text-center">{{ line.quantity }}</span>
                  <button
                    class="px-3 py-1 text-gray-600 hover:bg-gray-100 cursor-pointer"
                    :aria-label="`Aumentar cantidad de ${line.title}`"
                    @click="setQuantity(index, line.quantity + 1)"
                  >
                    +
                  </button>
                </div>
                <button
                  class="text-sm text-gray-500 underline hover:text-brand-dark cursor-pointer"
                  :aria-label="`Quitar ${line.title} del carrito`"
                  @click="remove(index)"
                >
                  Quitar
                </button>
              </div>
            </div>
            <p class="font-medium text-brand-dark">{{ formatPrice(line.priceCents * line.quantity) }}</p>
          </li>
        </ul>

        <ul v-if="allProblems.length" class="bg-brand-pink/40 rounded-xl p-4 mb-6 text-sm text-brand-dark space-y-1" role="alert">
          <li v-for="problem in allProblems" :key="problem.productId">
            <template v-if="!lines.some(l => problem.message.startsWith(l.title))">
              {{ lines.find(l => l.productId === problem.productId)?.title }}:
            </template>
            {{ problem.message }}
          </li>
        </ul>
        <p v-if="checkoutError" class="bg-brand-pink/40 rounded-xl p-4 mb-6 text-sm text-brand-dark" role="alert">{{ checkoutError }}</p>

        <dl class="space-y-2 mb-6 text-gray-700">
          <div class="flex justify-between"><dt>Subtotal</dt><dd>{{ formatPrice(subtotalCents) }}</dd></div>
          <div v-if="settings" class="flex justify-between">
            <dt>Envío</dt><dd>{{ shipping === 0 ? 'Gratis' : formatPrice(shipping) }}</dd>
          </div>
          <div v-if="settings" class="flex justify-between font-semibold text-brand-dark text-lg">
            <dt>Total</dt><dd>{{ formatPrice(subtotalCents + shipping) }}</dd>
          </div>
        </dl>
        <p class="text-xs text-gray-400 mb-4">El envío final y los descuentos se calculan en el pago.</p>

        <button
          class="bg-brand-dark text-white rounded-full py-3 w-full font-medium hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="problems.length > 0 || paying"
          @click="pay"
        >
          {{ paying ? 'Redirigiendo…' : 'Pagar' }}
        </button>
      </template>
    </div>
  </div>
</template>
