<template>
  <div>
    <h1 class="page-title">خانه</h1>

    <div class="columns is-multiline">
      <div class="column is-3">
        <div class="stat-card warning">
          <p class="heading">تعداد فاکتور فروش امروز</p>
          <p class="title">{{ fmtMoney(statistics.todaySaleInvoicesCount) }}</p>
          <p class="is-size-6">عدد</p>
        </div>
      </div>
      <div class="column is-3">
        <div class="stat-card warning">
          <p class="heading">فروش امروز</p>
          <p class="title">{{ fmtMoney(statistics.todaySalesPrice) }}</p>
          <p class="is-size-6">&nbsp;</p>
        </div>
      </div>
      <div class="column is-3">
        <div class="stat-card primary">
          <p class="heading">تعداد فاکتور خرید امروز</p>
          <p class="title">{{ fmtMoney(statistics.todayPurchaseInvoicesCount) }}</p>
          <p class="is-size-6">عدد</p>
        </div>
      </div>
      <div class="column is-3">
        <div class="stat-card primary">
          <p class="heading">خرید امروز</p>
          <p class="title">{{ fmtMoney(statistics.todayPurchasePrice) }}</p>
          <p class="is-size-6">&nbsp;</p>
        </div>
      </div>
    </div>

    <div class="columns">
      <div class="column">
        <div class="box chart-card">
          <h4 class="title is-5">مقایسه فروش هفتگی</h4>
          <ChartBox type="line" :data="weeklySaleData" />
        </div>
      </div>
      <div class="column">
        <div class="box chart-card">
          <h4 class="title is-5">مقایسه خرید هفتگی</h4>
          <ChartBox type="line" :data="weeklyPurchaseData" />
        </div>
      </div>
    </div>

    <div class="box chart-card">
      <h4 class="title is-5">فاصله خرید و فروش</h4>
      <DateRange :fromDate="fromDate" :toDate="toDate" @update:fromDate="v => { fromDate = v; loadOverDate() }" @update:toDate="v => { toDate = v; loadOverDate() }" />
      <ChartBox type="bar" :data="distanceData" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import ChartBox from '../components/ChartBox.vue'
import DateRange from '../components/DateRange.vue'
import { Statistics } from '../api.js'
import { fmtMoney, weekdayFa, fmtJalali } from '../utils.js'

const statistics = reactive({})
const weeklySaleData = ref({ labels: [], datasets: [] })
const weeklyPurchaseData = ref({ labels: [], datasets: [] })
const distanceData = ref({ labels: [], datasets: [] })

const fromDate = ref(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().slice(0, 10))
const toDate = ref(new Date().toISOString().slice(0, 10))

function twoWeeksChart (response, labelsStore) {
  const labels = []
  const prev = []
  const cur = []
  response.slice(0, 7).forEach(el => {
    prev.push(el.amount)
    labels.push(weekdayFa(el.date))
  })
  response.slice(7, 14).forEach(el => cur.push(el.amount))
  return {
    labels,
    datasets: [
      { label: 'هفته قبل', data: prev, borderColor: 'rgba(120, 200, 219, 1)', backgroundColor: 'rgba(120, 200, 219, .5)' },
      { label: 'هفته جاری', data: cur, borderColor: 'rgba(151, 100, 118, 1)', backgroundColor: 'rgba(151, 100, 118, .5)' }
    ]
  }
}

function loadOverDate () {
  Statistics.getOverDate(fromDate.value.slice(0, 10), toDate.value.slice(0, 10)).then(response => {
    distanceData.value = {
      labels: response.map(el => fmtJalali(el.date, false)),
      datasets: [
        { label: 'خرید', data: response.map(el => el.purchasesAmount), backgroundColor: 'rgba(240, 200, 30, .75)' },
        { label: 'فروش', data: response.map(el => el.salesAmount), backgroundColor: 'rgba(60, 120, 60, .75)' }
      ]
    }
  })
}

onMounted(() => {
  Statistics.getGeneral().then(res => Object.assign(statistics, res))
  Statistics.getTwoWeeksSalesPrice().then(res => { weeklySaleData.value = twoWeeksChart(res) })
  Statistics.getTwoWeeksPurchasesPrice().then(res => { weeklyPurchaseData.value = twoWeeksChart(res) })
  loadOverDate()
})
</script>
