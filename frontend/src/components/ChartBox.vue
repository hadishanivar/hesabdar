<template>
  <div class="chart-box">
    <canvas ref="canvas"></canvas>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, shallowRef } from 'vue'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)
Chart.defaults.font.family = 'IRANSansWeb'

const props = defineProps({
  type: { type: String, default: 'line' },
  data: { type: Object, required: true },
  options: { type: Object, default: () => ({}) }
})

const canvas = ref(null)
const chart = shallowRef(null)

function render () {
  if (!canvas.value) return
  if (chart.value) chart.value.destroy()
  chart.value = new Chart(canvas.value, {
    type: props.type,
    data: JSON.parse(JSON.stringify(props.data)),
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'IRANSansWeb' } } },
        tooltip: { rtl: true, titleFont: { family: 'IRANSansWeb' }, bodyFont: { family: 'IRANSansWeb' } }
      },
      scales: {
        x: { ticks: { font: { family: 'IRANSansWeb' } } },
        y: { beginAtZero: true, ticks: { font: { family: 'IRANSansWeb' } } }
      },
      ...props.options
    }
  })
}

onMounted(render)
watch(() => [props.type, props.data], () => render(), { deep: true })
onUnmounted(() => { if (chart.value) chart.value.destroy() })
</script>

<style scoped>
.chart-box { position: relative; height: 300px; width: 100%; }
</style>
