// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // Pinia holds the campaign list and its filters, so they survive
  // navigating to a campaign and back.
  modules: ['@pinia/nuxt'],

  css: ['~/assets/css/main.css'],

  // Port 3000 is used by front-end-vue-3, so the dashboard runs on 3100.
  devServer: { port: 3100 },

  app: {
    head: {
      title: 'Campaign Dashboard',
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap' },
      ],
    },
  },

  runtimeConfig: {
    public: {
      // Where the back-end lives once the real endpoints exist.
      // Override without editing code: NUXT_PUBLIC_API_BASE=http://localhost:8080
      apiBase: 'http://localhost:8080',
      // true  -> pages read the fake data in app/mock/data.ts
      // false -> pages call the real endpoints (see README.md)
      // Override without editing code: NUXT_PUBLIC_USE_MOCK_DATA=false
      useMockData: true,
    },
  },
})
