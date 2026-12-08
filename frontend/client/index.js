// babel 6 transpiles async/await to generators; provide the runtime globally
import 'regenerator-runtime/runtime'
import { app } from './app'

app.$mount('#app')
