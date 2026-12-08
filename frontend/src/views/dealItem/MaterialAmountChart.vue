<template>
  <div class="box chart-card">
    <h4 class="title is-6">موجودی کالا</h4>
    <DateRange :fromDate="fromDate" :toDate="toDate" @update:fromDate="v => { fromDate = v; load() }" @update:toDate="v => { toDate = v; load() }" />
    <ChartBox type="bar" :data="chartData" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import ChartBox from '../../components/ChartBox.vue'
import DateRange from '../../components/DateRange.vue'
import { Statistics } from '../../api.js'
import { fmtJalali } from '../../utils.js'

const props = defineProps({
  materialId: { type: Number, required: true }
})

const fromDate = ref(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().slice(0, 10))
const toDate = ref(new Date().toISOString().slice(0, 10))
const chartData = ref({ labels: [], datasets: [] })

function load () {
  Statistics.getMaterialOverTime(props.materialId, fromDate.value.slice(0, 10), toDate.value.slice(0, 10)).then(response => {
    chartData.value = {
      labels: response.map(el => fmtJalali(el.date, false)),
      datasets: [
        { label: 'موجودی', data: response.map(el => el.amount), backgroundColor: 'rgba(240, 200, 30, .75)' }
      ]
    }
  })
}
onMounted(load)
</script>
