import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import vuetify from './plugins/vuetify'

const app = createApp(App).use(createPinia()).use(router).use(vuetify)

// The first search reads its filters from the URL, so wait for the route.
await router.isReady()
app.mount('#app')
