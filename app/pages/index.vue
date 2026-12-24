<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

useHead({
  title: 'Origiinales · Detalles personalizados para tus celebraciones',
  meta: [
    { name: 'description', content: 'Puzles, carteles, portalianzas y recuerdos personalizados para bautizos, comuniones, bodas y cumpleaños, hechos con mimo.' }
  ]
})

const [{ data: products }, { data: settings }] = await Promise.all([
  useFetch('/api/products'),
  useFetch('/api/settings'),
])

const withImage = computed(() => (products.value ?? []).filter(p => p.images[0]))

const occasions = computed(() =>
  ['bautizo', 'comunion', 'boda', 'cumpleanos'].flatMap((slug) => {
    const product = withImage.value.find(p => p.categories.some(c => c.slug === slug))
    const name = product?.categories.find(c => c.slug === slug)?.name
    return product && name ? [{ slug, name, product }] : []
  })
)

const active = ref(0)
const current = computed(() => occasions.value[active.value])
const paused = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setInterval(() => {
    if (!paused.value && !document.hidden && occasions.value.length) {
      active.value = (active.value + 1) % occasions.value.length
    }
  }, 5500)
})
onUnmounted(() => clearInterval(timer))

const rest = computed(() => {
  const heroIds = new Set(occasions.value.map(o => o.product.id))
  const others = withImage.value.filter(p => !heroIds.has(p.id))
  const seen = new Set(occasions.value.map(o => o.slug))
  const variety = others.filter((p) => {
    const slug = p.categories[0]?.slug
    if (!slug || seen.has(slug)) return false
    seen.add(slug)
    return true
  })
  return [...variety, ...others.filter(p => !variety.includes(p))]
})
const showcase = computed(() => rest.value.slice(0, 9))
</script>

<template>
  <div>
    <section class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
      <div class="lg:col-span-6 lg:pr-8">
        <h1 class="text-[clamp(2.75rem,1.6rem+4.2vw,5.25rem)] leading-[1.02] tracking-[-0.02em] text-balance">
          Detalles que cuentan historias
        </h1>
        <p class="mt-6 text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug max-w-[34ch]">
          Puzles, carteles, portalianzas y recuerdos personalizados para bautizos, comuniones, bodas y cumpleaños, hechos con mimo.
        </p>
        <div class="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
          <NuxtLink
            to="/tienda"
            class="inline-flex items-center h-13 px-8 rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.98] transition"
          >
            Ver la tienda
          </NuxtLink>
          <NuxtLink to="/contacto" class="text-lg underline underline-offset-6 decoration-brand-gold decoration-2 hover:text-brand-gold-ink transition-colors">
            Pedir algo a medida
          </NuxtLink>
        </div>
      </div>

      <div
        v-if="current"
        class="lg:col-span-6"
        @mouseenter="paused = true"
        @mouseleave="paused = false"
        @focusin="paused = true"
        @focusout="paused = false"
      >
        <NuxtLink
          :to="`/tienda/${current.product.slug}`"
          class="group block relative aspect-4/5 sm:aspect-square transition-colors duration-[1600ms]"
          :class="tileField(active)"
        >
          <img
            v-for="(o, i) in occasions"
            :key="o.slug"
            :src="imageUrl(o.product.images[0]!, 900)"
            :alt="i === active ? o.product.title : ''"
            :aria-hidden="i !== active"
            class="absolute inset-[9%] size-[82%] object-cover transition-opacity duration-[1600ms] ease-out"
            :class="i === active ? 'opacity-100' : 'opacity-0'"
          >
        </NuxtLink>
        <div class="mt-4 flex items-baseline justify-between gap-4">
          <NuxtLink :to="`/tienda/${current.product.slug}`" class="text-xl hover:text-brand-gold-ink transition-colors">
            {{ current.product.title }}
          </NuxtLink>
          <span class="text-brand-soft tabular-nums">{{ formatPrice(current.product.priceCents) }}</span>
        </div>
        <div class="mt-5 flex flex-wrap gap-2" role="group" aria-label="Elige una celebración">
          <button
            v-for="(o, i) in occasions"
            :key="o.slug"
            type="button"
            class="h-11 px-5 rounded-full text-lg transition-colors cursor-pointer"
            :class="i === active ? 'bg-brand-dark text-white' : 'bg-brand-dark/5 hover:bg-brand-dark/10'"
            :aria-pressed="i === active"
            @click="active = i"
          >
            {{ o.name }}
          </button>
        </div>
      </div>
    </section>

    <section v-if="showcase.length" class="mx-auto max-w-7xl px-5 sm:px-8 mt-28 sm:mt-40">
      <div class="flex flex-wrap items-end justify-between gap-4 mb-10">
        <h2 class="text-[clamp(2rem,1.4rem+2.4vw,3.5rem)] leading-tight tracking-[-0.015em]">Hechos para cada ocasión</h2>
        <NuxtLink to="/tienda" class="text-lg underline underline-offset-6 decoration-brand-gold decoration-2 hover:text-brand-gold-ink transition-colors">
          Ver los {{ withImage.length }} productos
        </NuxtLink>
      </div>
      <ul class="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-4">
        <li
          v-for="(product, i) in showcase"
          :key="product.id"
          class="reveal"
          :class="i === 0 && 'col-span-2 row-span-2'"
        >
          <ProductTile :product="product" :large="i === 0" />
        </li>
      </ul>
    </section>

    <section class="mx-auto max-w-7xl px-5 sm:px-8 mt-28 sm:mt-40 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 items-center">
      <img
        :src="'/.netlify/images?url=/logo_sin_fondo.png&w=754'"
        alt="Logotipo de Origiinales"
        width="754"
        height="754"
        loading="lazy"
        class="md:col-span-5 w-full max-w-md justify-self-center mix-blend-multiply reveal"
      >
      <div class="md:col-span-6 md:col-start-7 reveal">
        <h2 class="text-[clamp(2rem,1.4rem+2.4vw,3.5rem)] leading-tight tracking-[-0.015em]">Hola, soy Laura</h2>
        <div class="mt-6 space-y-4 text-xl leading-relaxed max-w-[52ch]">
          <p>
            Detrás de Origiinales estoy yo: preparo cada detalle con mimo y lo personalizo con los nombres, la fecha
            o la frase que quieras para tu día.
          </p>
          <p>
            Si buscas algo que no está en la tienda, cuéntamelo y lo diseñamos juntos.
          </p>
        </div>
        <NuxtLink to="/contacto" class="mt-8 inline-flex items-center h-13 px-8 rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.98] transition">
          Escríbeme
        </NuxtLink>
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-5 sm:px-8 mt-28 sm:mt-40">
      <div class="bg-brand-pink px-6 py-14 sm:px-14 sm:py-20 grid grid-cols-1 md:grid-cols-12 gap-8 items-end reveal">
        <div class="md:col-span-7">
          <h2 class="text-[clamp(2rem,1.4rem+2.4vw,3.5rem)] leading-tight tracking-[-0.015em] text-balance">¿Un pedido grande o una idea propia?</h2>
          <p class="mt-4 text-xl leading-relaxed max-w-[46ch]">
            Para recordatorios de muchos invitados o un diseño desde cero, te preparo un presupuesto sin compromiso.
          </p>
        </div>
        <div class="md:col-span-5 flex flex-wrap md:justify-end gap-3">
          <a
            v-if="settings?.whatsappNumber"
            :href="`https://wa.me/${settings.whatsappNumber}`"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center h-13 px-8 rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.98] transition"
          >
            WhatsApp
          </a>
          <NuxtLink
            to="/contacto"
            class="inline-flex items-center h-13 px-8 rounded-full bg-white text-lg hover:bg-brand-paper active:scale-[0.98] transition"
          >
            Formulario de contacto
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
