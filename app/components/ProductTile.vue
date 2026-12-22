<script setup lang="ts">
const { product, large = false, heading = 'h3' } = defineProps<{
  product: PublicProduct
  large?: boolean
  heading?: 'h2' | 'h3'
}>()
</script>

<template>
  <NuxtLink :to="`/tienda/${product.slug}`" class="group block">
    <div class="aspect-4/5 p-[9%]" :class="tileField(product.id)">
      <img
        v-if="product.images[0]"
        :src="imageUrl(product.images[0], large ? 1000 : 600)"
        :alt="product.title"
        loading="lazy"
        class="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      >
    </div>
    <component
      :is="heading"
      class="mt-3 leading-snug line-clamp-2 group-hover:text-brand-gold-ink transition-colors"
      :class="large ? 'text-2xl' : 'text-lg sm:text-xl'"
    >
      {{ product.title }}
    </component>
    <p class="text-brand-soft tabular-nums">{{ formatPrice(product.priceCents) }}</p>
  </NuxtLink>
</template>
