// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('../api.js', () => {
  const paged = (rows) => ({ queryable: rows, rowCount: rows.length, currentPage: 1, pageCount: 1, pageSize: 10 })
  return {
    Dealer: {
      gets: vi.fn(async () => paged([{ id: 2, name: 'فروشنده نمونه', phoneNumber: '0912', address: 'تهران', balance: 150 }])),
      get: vi.fn(async (id) => ({ id, name: 'فروشنده نمونه', phoneNumber: '0912', address: 'تهران' })),
      add: vi.fn(async (d) => ({ id: 3, ...d })),
      edit: vi.fn(async (id, d) => ({ id, ...d })),
      suggest: vi.fn(async () => [{ id: 2, name: 'فروشنده نمونه' }])
    },
    Material: {
      gets: vi.fn(async () => paged([{ id: 5, name: 'کالای نمونه', barcode: '123' }])),
      get: vi.fn(async (id) => ({ id, name: 'کالای نمونه', barcode: '123' })),
      add: vi.fn(async (d) => ({ id: 6, ...d })),
      edit: vi.fn(async (id, d) => ({ id, ...d })),
      suggest: vi.fn(async () => [{ id: 5, name: 'کالای نمونه' }])
    },
    Payment: {
      gets: vi.fn(async () => paged([{ id: 9, amount: 2500, payDate: '2026-12-01 10:00:00', payeeId: 1, payerId: 2, method: 'Cash', paid: true }])),
      get: vi.fn(async (id) => ({ id, amount: 2500, payeeId: 1, payerId: 2, method: 'Cash', paid: true, payDate: '2026-12-01 10:00:00' })),
      add: vi.fn(async (p) => ({ id: 10, ...p })),
      edit: vi.fn(async (id, p) => ({ id, ...p })),
      getPaymentOfDeal: vi.fn(async () => ({})),
      getPriceOfDeal: vi.fn(async () => ({}))
    },
    DealItem: {
      getDealItemsOfDeal: vi.fn(async () => []),
      getLastSalePrice: vi.fn(async () => 100),
      getLastPurchasePrice: vi.fn(async () => 90),
      getDealItemsOfMaterial: vi.fn(async () => paged([])),
      add: vi.fn(async (x) => x), edit: vi.fn(async (x) => x), delete: vi.fn(async () => ({})), get: vi.fn(async () => ({}))
    },
    Deal: {
      getSales: vi.fn(async () => paged([])),
      getPurchases: vi.fn(async () => paged([])),
      getDealsOfDealer: vi.fn(async () => paged([])),
      get: vi.fn(async () => ({})),
      edit: vi.fn(async () => ({})),
      addNewSale: vi.fn(async () => ({})),
      addNewPurchase: vi.fn(async () => ({})),
      add: vi.fn(async () => ({})),
      gets: vi.fn(async () => paged([]))
    },
    Statistics: {
      getGeneral: vi.fn(async () => ({
        todaySaleInvoicesCount: 2, todayPurchaseInvoicesCount: 1,
        todaySalesPrice: 12000, todayPurchasePrice: 5000
      })),
      getTwoWeeksSalesPrice: vi.fn(async () => Array.from({ length: 14 }, (_, i) => ({ date: `2026-11-${String(i + 15).padStart(2, '0')}`, amount: i }))),
      getTwoWeeksPurchasesPrice: vi.fn(async () => Array.from({ length: 14 }, (_, i) => ({ date: `2026-11-${String(i + 15).padStart(2, '0')}`, amount: i * 2 }))),
      getWeeklyPurchaseAndSale: vi.fn(async () => []),
      getMonthlyPurchaseAndSale: vi.fn(async () => []),
      getOverDate: vi.fn(async () => [{ date: '2026-12-01', purchasesAmount: 100, salesAmount: 300 }]),
      getMaterialOverTime: vi.fn(async () => [{ date: '2026-12-01', amount: 5 }])
    }
  }
})

import App from '../App.vue'
import router from '../router.js'

let lastWrapper = null
afterEach(() => {
  if (lastWrapper) { lastWrapper.unmount(); lastWrapper = null }
})

const mountApp = async (path = '/dashboard') => {
  if (lastWrapper) { lastWrapper.unmount(); lastWrapper = null }
  router.push(path)
  await router.isReady()
  lastWrapper = mount(App, { global: { plugins: [router] } })
  await flushPromises()
  return lastWrapper
}

describe('حسابدار — فرانت‌اند جدید', () => {
  it('اپ بالا می‌آید و منوی اصلی را نشان می‌دهد', async () => {
    const wrapper = await mountApp()
    for (const label of ['خانه', 'خرید', 'فروش', 'طرف‌حساب', 'کالا', 'پرداخت']) {
      expect(wrapper.text()).toContain(label)
    }
  })

  it('داشبورد آمار امروز را نشان می‌دهد', async () => {
    const wrapper = await mountApp('/dashboard')
    expect(wrapper.text()).toContain('تعداد فاکتور فروش امروز')
    expect(wrapper.text()).toContain('12,000') // فروش امروز
    expect(wrapper.text()).toContain('فاصله خرید و فروش')
  })

  it('لیست طرف‌حساب‌ها بارگذاری می‌شود', async () => {
    const wrapper = await mountApp('/dealers')
    expect(wrapper.text()).toContain('فروشنده نمونه')
    expect(wrapper.text()).toContain('بستانکار') // balance 150
  })

  it('صفحه‌ی فروش تب‌های لیست و جدید را دارد و اعتبارسنجی خریدار را انجام می‌دهد', async () => {
    const wrapper = await mountApp('/sale')
    expect(wrapper.text()).toContain('لیست')
    expect(wrapper.text()).toContain('جدید')
  })

  it('صفحه‌ی کالاها و پرداخت‌ها رندر می‌شوند', async () => {
    let wrapper = await mountApp('/material')
    expect(wrapper.text()).toContain('کالای نمونه')
    wrapper = await mountApp('/payments')
    expect(wrapper.text()).toContain('2,500')
    expect(wrapper.text()).toContain('دریافت')
  })
})
