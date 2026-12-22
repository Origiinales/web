import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  nitro: { preset: 'netlify' },
  devtools: { enabled: true },
  modules: ['@nuxt/eslint', 'nuxt-auth-utils'],
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [
      tailwindcss(),
    ],
  },
  app: {
    head: {
      title: 'Origiinales',
      htmlAttrs: { lang: 'es' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/logo_sin_fondo.png' }
      ]
    }
  },
  runtimeConfig: {
    siteUrl: '',
    adminEmails: '',
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    smtp: { host: '', port: '', user: '', pass: '', from: '' },
    public: { devLogin: false }
  }
})