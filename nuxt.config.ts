import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // Netlify's Node cannot require() ES modules, which sanitize-html does with htmlparser2, so it is bundled
  nitro: { preset: 'netlify', externals: { inline: ['sanitize-html'] } },
  // Hidden from search engines until the shop opens; remove at opening (docs/apertura.md)
  routeRules: { '/**': { headers: { 'X-Robots-Tag': 'noindex' } } },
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
        { rel: 'icon', type: 'image/png', href: '/.netlify/images?url=/logo_sin_fondo.png&w=96&fm=png' }
      ]
    }
  },
  runtimeConfig: {
    siteUrl: '',
    databaseUrl: '',
    adminEmails: '',
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    smtp: { host: '', port: '', user: '', pass: '', from: '' },
    public: { devLogin: false }
  }
})