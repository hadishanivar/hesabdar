// لایه‌ی دسترسی به API — همان قرارداد بک‌اند (camelCase، صفحه‌بندی {queryable,rowCount,...})
import axios from 'axios'

const http = axios.create({ baseURL: '/api' })

const listQuery = (page, perPage, sortField, sortOrder) =>
  `?page=${page}&perPage=${perPage}` + (sortField ? `&sort=${encodeURIComponent(sortField + ' ' + sortOrder)}` : '')

function unwrap (p) {
  return p.then(res => res.data)
}

export const Dealer = {
  add: (param) => unwrap(http.post('/dealer', param)),
  gets: (page, perPage, sortField, sortOrder) => unwrap(http.get('/dealer' + listQuery(page, perPage, sortField, sortOrder))),
  get: (id) => unwrap(http.get('/dealer/' + id)),
  edit: (id, param) => unwrap(http.put('/dealer/' + id, param)),
  suggest: (text) => unwrap(http.get('/dealer/suggest/' + encodeURIComponent(text || '')))
}

export const Material = {
  add: (param) => unwrap(http.post('/material', param)),
  gets: (page, perPage, sortField, sortOrder) => unwrap(http.get('/material' + listQuery(page, perPage, sortField, sortOrder))),
  get: (id) => unwrap(http.get('/material/' + id)),
  edit: (id, param) => unwrap(http.put('/material/' + id, param)),
  suggest: (text) => unwrap(http.get('/material/suggest/' + encodeURIComponent(text || '')))
}

export const Payment = {
  add: (param) => unwrap(http.post('/payment', param)),
  gets: (page, perPage, sortField, sortOrder) => unwrap(http.get('/payment' + listQuery(page, perPage, sortField, sortOrder))),
  get: (id) => unwrap(http.get('/payment/' + id)),
  getPaymentOfDeal: (dealId) => unwrap(http.get('/payment/Deal/' + dealId)),
  getPriceOfDeal: (dealId) => unwrap(http.get('/payment/Deal/Price/' + dealId)),
  edit: (id, param) => unwrap(http.put('/payment/' + id, param))
}

export const DealItem = {
  add: (param) => unwrap(http.post('/dealItem', param)),
  getDealItemsOfDeal: (dealId) => unwrap(http.get('/dealItem/Deal/' + dealId)),
  get: (id) => unwrap(http.get('/dealItem/' + id)),
  edit: (id, param) => unwrap(http.put('/dealItem/' + id, param)),
  delete: (id) => unwrap(http.delete('/dealItem/' + id)),
  getLastSalePrice: (materialId) => unwrap(http.get('/dealItem/LastSalePrice/' + materialId)),
  getLastPurchasePrice: (materialId) => unwrap(http.get('/dealItem/LastPurchasePrice/' + materialId)),
  getDealItemsOfMaterial: (materialId, page, perPage, sortField, sortOrder) =>
    unwrap(http.get('/dealItem/Material/' + materialId + listQuery(page, perPage, sortField, sortOrder)))
}

export const Deal = {
  add: (param) => unwrap(http.post('/deal', param)),
  addNewSale: (param) => unwrap(http.post('/deal/sale', param)),
  addNewPurchase: (param) => unwrap(http.post('/deal/purchase', param)),
  gets: (page, perPage, sortField, sortOrder) => unwrap(http.get('/deal' + listQuery(page, perPage, sortField, sortOrder))),
  getPurchases: (page, perPage, sortField, sortOrder) => unwrap(http.get('/deal/dealer/purchases' + listQuery(page, perPage, sortField, sortOrder))),
  getSales: (page, perPage, sortField, sortOrder) => unwrap(http.get('/deal/dealer/sales' + listQuery(page, perPage, sortField, sortOrder))),
  get: (id) => unwrap(http.get('/deal/' + id)),
  edit: (id, param) => unwrap(http.put('/deal/' + id, param)),
  getDealsOfDealer: (dealerId, page, perPage, sortField, sortOrder) =>
    unwrap(http.get('/deal/dealer/' + dealerId + listQuery(page, perPage, sortField, sortOrder)))
}

export const Statistics = {
  getGeneral: () => unwrap(http.get('/statistics/general')),
  getTwoWeeksSalesPrice: () => unwrap(http.get('/statistics/sales/price/twoweeks')),
  getTwoWeeksPurchasesPrice: () => unwrap(http.get('/statistics/purchases/price/twoweeks')),
  getWeeklyPurchaseAndSale: () => unwrap(http.get('/statistics/purchaseAndSale/price/weekly')),
  getMonthlyPurchaseAndSale: () => unwrap(http.get('/statistics/purchaseAndSale/price/monthly')),
  getOverDate: (start, end) => unwrap(http.get(`/statistics/purchaseAndSale/price/overdate?start=${start}&end=${end}`)),
  getMaterialOverTime: (materialId, start, end) =>
    unwrap(http.get(`/statistics/material/overtime/${materialId}?start=${start}&end=${end}`))
}
