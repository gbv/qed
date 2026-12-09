import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
    modules: ['@nuxt/content', '@nuxtjs/i18n', '@pinia/nuxt', '@nuxt/image'],
    experimental: {
      externalVue: true
    },
    css: [
        '@/assets/scss/prototype.scss',
        "bootstrap-icons/font/bootstrap-icons.css"
    ],
    i18n: {
        lazy: true,
        strategy: 'no_prefix',
        bundle: {
          optimizeTranslationDirective: false
        },
        detectBrowserLanguage: {
          useCookie: true,
          alwaysRedirect: false,
        },
        locales: [
          { code: 'de', file: 'de.json', name: 'Deutsch' },
          { code: 'en', file: 'en.json', name: 'English' },
          { code: 'fr', file: 'fr.json', name: 'Français' }
        ]
    },
    runtimeConfig: {
        public: {
            backendURL: 'http://localhost:8000/backend/',
            backendURLServer: 'http://backend:8291/backend/',
            solrURL: 'http://localhost:8000/solr/',
            solrURLServer: 'http://solr:8983/solr/',
            cms: 'https://ditav.gbv.de/',
            cmsServer: 'https://ditav.gbv.de/',
            sovietSurvivorsURLServer: 'https://ditav-test.gbv.de/',
            sovietSurvivorsURL: 'https://ditav-test.gbv.de/',
            sovietSurvivorsSolrURL: 'https://ditav-test.gbv.de/api/v1/search/',
            sovietSurvivorsSolrURLServer: 'https://ditav-test.gbv.de/api/v1/search/',
            /*
            ditavURL: 'https://ditav-test.gbv.de/',
            ditavURLServer: 'https://ditav-test.gbv.de/',
            ditavSolrURL: 'https://ditav-test.gbv.de/api/v1/search/',
            ditavSolrURLServer: 'https://ditav-test.gbv.de/api/v1/search/',
            geonamesURL: 'https://ditav-test.gbv.de/api/geonames/',
            geonamesURLServer: 'https://ditav-test.gbv.de/api/geonames/'
            */
            ditavURL: 'https://ditav.gbv.de/',
            ditavURLServer: 'https://ditav.gbv.de/',
            ditavSolrURL: 'https://ditav.gbv.de/api/v1/search/',
            ditavSolrURLServer: 'https://ditav.gbv.de/api/v1/search/',
            geonamesURL: 'https://ditav.gbv.de/api/geonames/',
            geonamesURLServer: 'https://ditav.gbv.de/api/geonames/'

        }
    },
    typescript: {
        /* strict: true, */
        typeCheck: true
    },
   image: {
      provider: 'ipx',
      presets:{
        ipx:{
          modifiers: {
            format: "webp"
          }
        }
      }
   },
  vue: {
      runtimeCompiler: true,
  }
})
//
