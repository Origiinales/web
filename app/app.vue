<script setup lang="ts">
useSeoMeta({
  ogSiteName: 'Origiinales',
  ogType: 'website',
  ogLocale: 'es_ES',
  ogImage: `${useRequestURL().origin}/og.jpg`,
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
