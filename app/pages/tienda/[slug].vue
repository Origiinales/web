<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const route = useRoute()
const slug = route.params.slug as string
const { quantityOf, add } = useCart()

const { data: product, error } = await useFetch(`/api/products/${slug}`)
const { data: settings } = await useFetch('/api/settings')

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

useHead({
  title: `${product.value.title} - Origiinales`,
  meta: [
    { name: 'description', content: product.value.title }
  ]
})

// ─── Galería ───────────────────────────────────────────────────────────────
const selectedImage = ref(product.value.images[0] ?? '')

// ─── Personalización ───────────────────────────────────────────────────────
const customName = ref('')

// ─── Cantidad ──────────────────────────────────────────────────────────────
const range = computed(() => addableRange(product.value!, quantityOf(product.value!.id)))
const quantity = ref(range.value.min)
const added = ref(false)

watch(range, (r) => {
  quantity.value = Math.max(r.min, Math.min(quantity.value, r.max ?? Infinity))
})

const atMax = computed(() => range.value.max !== null && quantity.value >= range.value.max)
const canAdd = computed(() => range.value.max !== 0 && !(product.value!.isCustomizable && !customName.value.trim()))

function decreaseQuantity() {
  if (quantity.value > range.value.min) quantity.value--
}

function increaseQuantity() {
  if (!atMax.value) quantity.value++
}

function addToCart() {
  if (!canAdd.value) return
  add(product.value!, quantity.value, customName.value)
  customName.value = ''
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
</script>

<template>
  <div v-if="product" class="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-7xl mx-auto">
      <!-- Breadcrumbs -->
      <nav class="mb-8 text-sm text-gray-500 font-sans">
        <NuxtLink to="/" class="hover:text-brand-dark transition-colors">Inicio</NuxtLink>
        <span class="mx-2">/</span>
        <NuxtLink to="/tienda" class="hover:text-brand-dark transition-colors">Tienda</NuxtLink>
        <span class="mx-2">/</span>
        <span class="text-brand-gold font-medium">{{ product.title }}</span>
      </nav>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">

        <!-- ── Columna izquierda: Galería ──────────────────────────────── -->
        <div>
          <!-- Imagen principal -->
          <div class="aspect-4/5 rounded-xl overflow-hidden bg-gray-50 mb-4">
            <img
              v-if="selectedImage"
              :src="imageUrl(selectedImage, 1200)"
              :alt="product.title"
              class="w-full h-full object-cover transition-opacity duration-300"
            >
          </div>

          <!-- Thumbnails (si hay más de 1 imagen) -->
          <div v-if="product.images.length > 1" class="flex gap-2 flex-wrap">
            <button
              v-for="(img, idx) in product.images"
              :key="idx"
              class="w-16 h-16 rounded-md overflow-hidden border-2 transition-all duration-200 cursor-pointer"
              :class="selectedImage === img
                ? 'border-brand-gold opacity-100'
                : 'border-transparent opacity-60 hover:opacity-100'"
              @click="selectedImage = img"
            >
              <img :src="imageUrl(img, 160)" :alt="`${product.title} imagen ${idx + 1}`" class="w-full h-full object-cover">
            </button>
          </div>
        </div>

        <!-- ── Columna derecha: Info & Compra ──────────────────────────── -->
        <div class="flex flex-col">
          <span v-if="product.categories[0]" class="text-brand-gold uppercase tracking-wider text-sm mb-2 font-medium">
            {{ product.categories[0].name }}
          </span>
          <h1 class="font-serif text-3xl sm:text-4xl text-brand-dark mb-4 leading-tight">
            {{ product.title }}
          </h1>
          <p class="text-2xl text-gray-600 font-sans mb-6">
            {{ formatPrice(product.priceCents) }}
          </p>

          <!-- Descripción (Rich Text → HTML) -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="prose prose-stone mb-8 text-gray-600 leading-relaxed" v-html="product.descriptionHtml" />

          <!-- ── Personalización ───────────────────────────────── -->
          <div
            v-if="product.isCustomizable"
            class="bg-brand-lilac/20 rounded-xl p-5 mb-6 border border-brand-lilac/50"
          >
            <h3 class="font-serif text-lg text-brand-dark mb-3">
              ✨ Personaliza tu producto
            </h3>
            <label for="customName" class="block text-sm font-medium text-gray-700 mb-1">
              Nombre para personalizar
            </label>
            <input
              id="customName"
              v-model="customName"
              type="text"
              maxlength="200"
              placeholder="Ej: María y Juan"
              class="w-full rounded-md border border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30 py-2 px-3 text-brand-dark placeholder-gray-400 bg-white"
            >
          </div>

          <!-- ── Selector de cantidad ──────────────────────────── -->
          <div class="flex items-center gap-4 mb-4">
            <span class="text-sm font-medium text-gray-700">Cantidad:</span>
            <div class="flex items-center border border-gray-200 rounded-full overflow-hidden">
              <button
                class="px-4 py-2 text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer font-medium"
                :disabled="quantity <= range.min"
                :class="{ 'opacity-40 cursor-not-allowed': quantity <= range.min }"
                aria-label="Reducir cantidad"
                @click="decreaseQuantity"
              >
                −
              </button>
              <span class="px-4 py-2 text-brand-dark font-semibold min-w-8 text-center">{{ quantity }}</span>
              <button
                class="px-4 py-2 text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer font-medium"
                :disabled="atMax"
                :class="{ 'opacity-40 cursor-not-allowed': atMax }"
                aria-label="Aumentar cantidad"
                @click="increaseQuantity"
              >
                +
              </button>
            </div>
          </div>

          <!-- ── Aviso WhatsApp por volumen ────────────────────── -->
          <Transition name="fade-slide">
            <div
              v-if="showWhatsAppNotice"
              class="bg-brand-mint/30 rounded-xl p-4 mb-6 border border-brand-mint"
            >
              <p class="text-brand-dark text-sm mb-3">
                ¿Necesitas más de <strong>{{ product.maxQuantity }}</strong> unidades?
                Contáctanos para un presupuesto personalizado.
              </p>
              <a
                v-if="whatsappLink"
                :href="whatsappLink"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 border border-brand-gold text-brand-dark text-sm font-medium px-4 py-2 rounded-full hover:bg-brand-gold hover:text-white transition-all duration-200"
              >
                <!-- WhatsApp icon -->
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
                Solicitar presupuesto por volumen
              </a>
              <NuxtLink
                v-else
                to="/contacto"
                class="inline-flex items-center gap-2 border border-brand-gold text-brand-dark text-sm font-medium px-4 py-2 rounded-full hover:bg-brand-gold hover:text-white transition-all duration-200"
              >
                Solicitar presupuesto por volumen
              </NuxtLink>
            </div>
          </Transition>

          <button
            class="bg-brand-dark text-white rounded-full py-3 w-full font-medium hover:opacity-90 transition-all duration-200 shadow-lg hover:shadow-xl active:scale-[0.99] cursor-pointer mt-auto"
            :disabled="!canAdd"
            :class="{ 'opacity-50 cursor-not-allowed': !canAdd }"
            @click="addToCart"
          >
            <span v-if="range.max === 0">
              Ya tienes el máximo en el carrito
            </span>
            <span v-else-if="product.isCustomizable && !customName.trim()">
              Introduce un nombre para añadir
            </span>
            <span v-else>
              Añadir al carrito — {{ formatPrice(product.priceCents * quantity) }}
            </span>
          </button>

          <p v-if="added" class="text-sm text-center text-brand-dark mt-3" role="status">
            Añadido al carrito.
            <NuxtLink to="/carrito" class="underline text-brand-gold">Ver carrito</NuxtLink>
          </p>

          <p v-if="settings" class="text-xs text-center text-gray-400 mt-4">
            Envío gratuito en pedidos desde {{ formatPrice(settings.freeShippingThresholdCents) }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}
.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
