<template>
  <div id="app">
    <section class="hero is-bold app-navbar">
      <div class="hero-head">
        <nav class="navbar">
          <div class="navbar-brand">
            <a class="navbar-item app-brand" @click="sidebarOpen = !sidebarOpen">
              <i class="fa-solid fa-bars ml-1"></i>
            </a>
            <a class="navbar-item app-brand" href="#/dashboard">
              <i class="fa-solid fa-cloud"></i>&nbsp; حسابدار
            </a>
          </div>
        </nav>
      </div>
    </section>

    <div class="columns is-gapless">
      <aside class="column is-2 app-sidebar" v-show="sidebarOpen">
        <nav>
          <router-link v-for="item in menu" :key="item.path" :to="item.path">
            <span class="icon"><i :class="['fa-solid', item.icon]"></i></span>
            <span>{{ item.label }}</span>
          </router-link>
        </nav>
      </aside>
      <main class="column app-main">
        <router-view />
      </main>
    </div>

    <div class="toast-wrap">
      <div v-for="t in toasts.list" :key="t.id" class="notification toast" :class="{
        'is-success': t.type === 'success',
        'is-danger': t.type === 'danger',
        'is-warning': t.type === 'warning',
        'is-info': t.type === 'info'
      }">
        <p class="has-text-weight-bold">{{ t.title }}</p>
        <p>{{ t.message }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { toasts } from './utils.js'

const sidebarOpen = ref(window.innerWidth >= 768)

const menu = [
  { path: '/dashboard', label: 'خانه', icon: 'fa-gauge-high' },
  { path: '/purchase', label: 'خرید', icon: 'fa-bag-shopping' },
  { path: '/sale', label: 'فروش', icon: 'fa-cart-shopping' },
  { path: '/dealers', label: 'طرف‌حساب', icon: 'fa-user' },
  { path: '/material', label: 'کالا', icon: 'fa-barcode' },
  { path: '/payments', label: 'پرداخت', icon: 'fa-dollar-sign' }
]

const onResize = () => { sidebarOpen.value = window.innerWidth >= 768 }
onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))
</script>

<style scoped>
.app-brand {
  color: #fff !important;
  font-weight: bold;
  font-size: 1.05rem;
}
.navbar { background: transparent; }
.ml-1 { margin-left: 0.35rem; }
</style>
