import { createRouter, createWebHashHistory } from 'vue-router'

import Dashboard from './views/Dashboard.vue'
import DealPage from './views/DealPage.vue'
import DealersPage from './views/DealersPage.vue'
import MaterialsPage from './views/MaterialsPage.vue'
import PaymentsPage from './views/PaymentsPage.vue'
import Login from './views/Login.vue'

export default createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  linkActiveClass: 'is-active',
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', name: 'خانه', component: Dashboard },
    { path: '/purchase', name: 'خرید', component: DealPage, props: { type: 'purchase' } },
    { path: '/sale', name: 'فروش', component: DealPage, props: { type: 'sale' } },
    { path: '/dealers', name: 'طرف‌حساب', component: DealersPage },
    { path: '/material', name: 'کالا', component: MaterialsPage },
    { path: '/payments', name: 'پرداخت', component: PaymentsPage },
    { path: '/login', name: 'ورود', component: Login },
    { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
  ]
})
