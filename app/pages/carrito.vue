<script setup lang="ts">
import { computed } from 'vue'

useHead({ title: 'Carrito - Origiinales' })

const route = useRoute()
const { lines, subtotalCents, setQuantity, remove, startPayment } = useCart()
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
    const { url, sessionId } = await $fetch<{ url: string, sessionId: string }>('/api/checkout', {
      method: 'POST',
      body: { lines: lines.value.map(({ productId, quantity, customization }) => ({ productId, quantity, customization })) },
    })
    startPayment(sessionId)
    await navigateTo(url, { external: true })
  } catch (e) {
    const found = (e as { data?: { data?: { problems?: CartProblem[] } } }).data?.data?.problems
    if (found) serverProblems.value = found
    else checkoutError.value = ((e as { statusCode?: number }).statusCode === 429 && serverMessage(e)) || 'No hemos podido iniciar el pago. Inténtalo de nuevo.'
    paying.value = false
  }
}

function resetPaying(e: PageTransitionEvent) {
  if (e.persisted) paying.value = false
}
onMounted(() => window.addEventListener('pageshow', resetPaying))
onUnmounted(() => window.removeEventListener('pageshow', resetPaying))

const shipping = computed(() => (settings.value ? shippingCents(subtotalCents.value, settings.value) : 0))
const shippingNote = computed(() => {
  if (!settings.value?.shippingCents || !settings.value.freeShippingThresholdCents) return ''
  const threshold = settings.value.freeShippingThresholdCents
  return shipping.value === 0
    ? `Envío gratis porque tu pedido llega a ${formatPrice(threshold)}.`
    : `Te faltan ${formatPrice(threshold - subtotalCents.value)} para el envío gratis, desde ${formatPrice(threshold)}.`
})
</script>

<template>
  <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14">
    <h1 class="text-[clamp(2.75rem,1.6rem+4.2vw,5.25rem)] leading-[1.02] tracking-[-0.02em] mb-10">Tu carrito</h1>

    <p v-if="cancelled" class="bg-brand-pink p-5 mb-8" role="status">
      El pago se ha cancelado. Tu carrito sigue aquí.
    </p>

    <div v-if="!lines.length" class="text-xl">
      <p class="mb-6 text-brand-soft">Tu carrito está vacío.</p>
      <NuxtLink to="/tienda" class="inline-flex items-center h-13 px-8 rounded-full bg-brand-dark text-white text-lg hover:bg-black transition">Ir a la tienda</NuxtLink>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
      <ul class="lg:col-span-7 space-y-3">
        <li
          v-for="(line, index) in lines"
          :key="`${line.productId}-${line.customization}`"
          class="flex gap-4 sm:gap-5 p-3 sm:p-4"
          :class="problemIds.has(line.productId) ? 'bg-brand-pink' : 'bg-brand-dark/[0.03]'"
        >
          <div class="size-24 sm:size-28 shrink-0 p-2" :class="tileField(line.productId)">
            <img v-if="line.image" :src="imageUrl(line.image, 240)" :alt="line.title" class="size-full object-cover">
          </div>
          <div class="grow min-w-0">
            <div class="flex items-baseline justify-between gap-3">
              <NuxtLink :to="`/tienda/${line.slug}`" class="text-xl leading-snug hover:text-brand-gold-ink transition-colors">
                {{ line.title }}
              </NuxtLink>
              <p class="text-lg tabular-nums shrink-0">{{ formatPrice(line.priceCents * line.quantity) }}</p>
            </div>
            <p v-if="line.customization" class="text-brand-soft whitespace-pre-line">Personalización: {{ line.customization }}</p>
            <p class="text-brand-soft tabular-nums">{{ formatPrice(line.priceCents) }} / unidad</p>
            <div class="flex items-center gap-4 mt-3">
              <div class="flex items-center rounded-full bg-white">
                <button
                  type="button"
                  class="size-11 rounded-full text-xl hover:bg-brand-dark/5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  :disabled="line.quantity <= 1"
                  :aria-label="`Reducir cantidad de ${line.title}`"
                  @click="setQuantity(index, line.quantity - 1)"
                >
                  −
                </button>
                <span class="min-w-8 text-center tabular-nums">{{ line.quantity }}</span>
                <button
                  type="button"
                  class="size-11 rounded-full text-xl hover:bg-brand-dark/5 cursor-pointer"
                  :aria-label="`Aumentar cantidad de ${line.title}`"
                  @click="setQuantity(index, line.quantity + 1)"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                class="h-11 px-2 text-brand-soft underline underline-offset-4 hover:text-brand-dark cursor-pointer"
                :aria-label="`Quitar ${line.title} del carrito`"
                @click="remove(index)"
              >
                Quitar
              </button>
            </div>
          </div>
        </li>
      </ul>

      <div class="lg:col-span-5 lg:sticky lg:top-24 bg-brand-lilac p-6 sm:p-8">
        <h2 class="text-2xl mb-5">Resumen</h2>

        <ul v-if="allProblems.length" class="bg-brand-pink p-4 mb-6 space-y-1" role="alert">
          <li v-for="problem in allProblems" :key="problem.productId">
            <template v-if="!lines.some(l => problem.message.startsWith(l.title))">
              {{ lines.find(l => l.productId === problem.productId)?.title }}:
            </template>
            {{ problem.message }}
          </li>
        </ul>
        <p v-if="checkoutError" class="bg-brand-pink p-4 mb-6" role="alert">{{ checkoutError }}</p>

        <dl class="space-y-2 tabular-nums">
          <div class="flex justify-between"><dt>Subtotal</dt><dd>{{ formatPrice(subtotalCents) }}</dd></div>
          <div v-if="settings" class="flex justify-between">
            <dt>Envío</dt><dd>{{ shipping === 0 ? 'Gratis' : formatPrice(shipping) }}</dd>
          </div>
          <div v-if="settings" class="flex justify-between text-2xl pt-3">
            <dt>Total</dt><dd>{{ formatPrice(subtotalCents + shipping) }}</dd>
          </div>
        </dl>
        <p v-if="shippingNote" class="mt-3 text-base" role="status">{{ shippingNote }}</p>
        <p class="mt-3 text-base text-brand-soft">El envío final y los descuentos se calculan en el pago.</p>

        <button
          type="button"
          class="mt-6 h-14 w-full rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.99] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="problems.length > 0 || paying"
          @click="pay"
        >
          {{ paying ? 'Redirigiendo…' : 'Pagar' }}
        </button>
      </div>
    </div>
  </div>
</template>
