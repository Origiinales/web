<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const route = useRoute()
const slug = route.params.slug as string
const { quantityOf, add } = useCart()

const { data: product, error } = await useFetch(`/api/products/${slug}`)
const [{ data: settings }, { data: products }] = await Promise.all([
  useFetch('/api/settings'),
  useFetch('/api/products'),
])

if (error.value) {
  const statusCode = error.value.statusCode ?? 500
  throw createError({
    statusCode,
    statusMessage: statusCode === 404 ? 'Producto no encontrado' : error.value.statusMessage
  })
}

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado' })
}

const mainImage = product.value.images[0]
useSeoMeta({
  title: `${product.value.title} - Origiinales`,
  description: metaDescription(product.value.descriptionHtml) || product.value.title,
  ...(mainImage ? { ogImage: `${useRequestURL().origin}${imageUrl(mainImage, 1200)}` } : {}),
})

// ─── Galería ───────────────────────────────────────────────────────────────
const selectedImage = ref(product.value.images[0] ?? '')

// ─── Personalización ───────────────────────────────────────────────────────
const customText = ref('')

// ─── Cantidad ──────────────────────────────────────────────────────────────
const range = computed(() => addableRange(product.value!, quantityOf(product.value!.id)))
const quantity = ref(range.value.min)
const added = ref(false)

watch(range, (r) => {
  quantity.value = Math.max(r.min, Math.min(quantity.value, r.max ?? Infinity))
})

const atMax = computed(() => range.value.max !== null && quantity.value >= range.value.max)
const canAdd = computed(() => range.value.max !== 0 && !(product.value!.isCustomizable && !customText.value.trim()))

function decreaseQuantity() {
  if (quantity.value > range.value.min) quantity.value--
}

function increaseQuantity() {
  if (!atMax.value) quantity.value++
}

function addToCart() {
  if (!canAdd.value) return
  add(product.value!, quantity.value, customText.value)
  customText.value = ''
  added.value = true
}

// ─── WhatsApp volumen ──────────────────────────────────────────────────────
const showWhatsAppNotice = computed(() => range.value.max === 0 || quantity.value === range.value.max)

const whatsappLink = computed(() => {
  const text = encodeURIComponent(
    `Hola, me interesa pedir gran volumen del producto ${product.value!.title}`
  )
  const number = settings.value?.whatsappNumber
  return number ? `https://wa.me/${number}?text=${text}` : null
})


const related = computed(() => {
  const slug = product.value?.categories[0]?.slug
  if (!slug) return []
  return (products.value ?? [])
    .filter(p => p.id !== product.value!.id && p.images[0] && p.categories.some(c => c.slug === slug))
    .slice(0, 4)
})
</script>

<template>
  <div v-if="product" class="mx-auto max-w-7xl px-5 sm:px-8 pt-6 sm:pt-10">
    <nav class="mb-8 text-base text-brand-soft" aria-label="Migas de pan">
      <NuxtLink to="/tienda" class="hover:text-brand-dark transition-colors">Tienda</NuxtLink>
      <template v-if="product.categories[0]">
        <span class="mx-2" aria-hidden="true">/</span>
        <NuxtLink :to="`/tienda?categoria=${product.categories[0].slug}`" class="hover:text-brand-dark transition-colors">{{ product.categories[0].name }}</NuxtLink>
      </template>
    </nav>

    <div class="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-16">
      <div class="md:col-span-7">
        <div class="aspect-square md:aspect-4/5 p-[7%]" :class="tileField(product.id)">
          <img
            v-if="selectedImage"
            :src="imageUrl(selectedImage, 1200)"
            :alt="product.title"
            class="size-full object-contain"
          >
        </div>

        <div v-if="product.images.length > 1" class="mt-3 flex gap-3 flex-wrap">
          <button
            v-for="(img, idx) in product.images"
            :key="idx"
            type="button"
            class="size-20 overflow-hidden outline-2 outline-offset-2 transition cursor-pointer"
            :class="selectedImage === img ? 'outline-brand-dark' : 'outline-transparent opacity-70 hover:opacity-100'"
            :aria-label="`Ver imagen ${idx + 1}`"
            :aria-pressed="selectedImage === img"
            @click="selectedImage = img"
          >
            <img :src="imageUrl(img, 160)" alt="" class="size-full object-cover">
          </button>
        </div>
      </div>

      <div class="md:col-span-5 flex flex-col">
        <h1 class="text-[clamp(2.25rem,1.6rem+2.4vw,3.5rem)] leading-[1.05] tracking-[-0.015em] text-balance">
          {{ product.title }}
        </h1>
        <p class="mt-3 text-2xl tabular-nums">
          {{ formatPrice(product.priceCents) }}
        </p>


        <div v-if="product.isCustomizable" class="mt-8 bg-brand-lilac p-5 sm:p-6">
          <label for="customText" class="block text-xl mb-1">Personalízalo</label>
          <p id="customHint" class="text-brand-soft mb-3">{{ product.customizationHint || 'Escribe el texto tal como quieres que aparezca.' }}</p>
          <textarea
            id="customText"
            v-model="customText"
            rows="3"
            maxlength="500"
            aria-describedby="customHint"
            class="block w-full px-4 py-3 bg-white text-lg focus:outline-2 focus:outline-brand-gold-ink"
          />
        </div>

        <div class="mt-8 flex items-center gap-4">
          <span id="qty-label" class="text-lg">Cantidad</span>
          <div class="flex items-center rounded-full bg-brand-dark/5" role="group" aria-labelledby="qty-label">
            <button
              type="button"
              class="size-11 rounded-full text-xl hover:bg-brand-dark/10 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              :disabled="quantity <= range.min"
              aria-label="Reducir cantidad"
              @click="decreaseQuantity"
            >
              −
            </button>
            <span class="min-w-10 text-center text-lg tabular-nums" aria-live="polite">{{ quantity }}</span>
            <button
              type="button"
              class="size-11 rounded-full text-xl hover:bg-brand-dark/10 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              :disabled="atMax"
              aria-label="Aumentar cantidad"
              @click="increaseQuantity"
            >
              +
            </button>
          </div>
        </div>

        <Transition name="fade-slide">
          <div v-if="showWhatsAppNotice" class="mt-6 bg-brand-mint p-5">
            <p class="mb-4">
              ¿Necesitas más de {{ product.maxQuantity }} unidades? Te preparo un presupuesto a medida.
            </p>
            <a
              v-if="whatsappLink"
              :href="whatsappLink"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white hover:bg-brand-paper transition-colors"
            >
              <svg class="size-4" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
              Pedir presupuesto por WhatsApp
            </a>
            <NuxtLink v-else to="/contacto" class="inline-flex items-center h-11 px-5 rounded-full bg-white hover:bg-brand-paper transition-colors">
              Pedir presupuesto
            </NuxtLink>
          </div>
        </Transition>

        <button
          type="button"
          class="mt-8 h-14 w-full rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.99] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
          :disabled="!canAdd"
          @click="addToCart"
        >
          <span v-if="range.max === 0">Ya tienes el máximo en el carrito</span>
          <span v-else-if="product.isCustomizable && !customText.trim()">Escribe la personalización para añadirlo</span>
          <span v-else>Añadir al carrito · {{ formatPrice(product.priceCents * quantity) }}</span>
        </button>

        <p v-if="added" class="mt-3 text-center" role="status">
          Añadido al carrito.
          <NuxtLink to="/carrito" class="underline underline-offset-4 decoration-brand-gold decoration-2">Ver carrito</NuxtLink>
        </p>

        <p v-if="settings" class="mt-4 text-center text-base text-brand-soft">
          Envío gratis en pedidos desde {{ formatPrice(settings.freeShippingThresholdCents) }}
        </p>

        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="prose prose-lg mt-10 text-brand-dark font-serif prose-p:my-3 prose-li:my-1 prose-li:marker:text-brand-gold" v-html="product.descriptionHtml" />
      </div>
    </div>
    <section v-if="related.length" class="mt-28 sm:mt-36">
      <h2 class="text-[clamp(2rem,1.4rem+2.4vw,3.5rem)] leading-tight tracking-[-0.015em] mb-10">También te puede gustar</h2>
      <ul class="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-4">
        <li v-for="item in related" :key="item.id" class="reveal">
          <ProductTile :product="item" />
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
