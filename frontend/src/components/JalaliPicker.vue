<template>
  <div class="jalali-picker">
    <div class="field has-addons">
      <div class="control is-expanded">
        <input
          class="input jp-input"
          type="text"
          :placeholder="placeholder"
          :disabled="disabled"
          :value="display"
          readonly
          @click="open = !open"
        >
      </div>
      <div class="control">
        <button class="button" type="button" :disabled="disabled" @click="open = !open">
          <span class="icon"><i class="fa-solid fa-calendar-days"></i></span>
        </button>
      </div>
    </div>

    <div class="jp-popup" v-if="open">
      <div class="jp-head">
        <button class="icon-btn" type="button" @click="moveMonth(1)"><i class="fa-solid fa-chevron-right"></i></button>
        <strong>{{ jMonthNames[jm - 1] }} {{ jy }}</strong>
        <button class="icon-btn" type="button" @click="moveMonth(-1)"><i class="fa-solid fa-chevron-left"></i></button>
      </div>
      <div class="jp-grid" style="margin-bottom:4px">
        <div v-for="d in ['ش','ی','د','س','چ','پ','ج']" :key="d" class="jp-day" style="font-weight:bold;cursor:default">{{ d }}</div>
      </div>
      <div class="jp-grid">
        <div
          v-for="(cell, i) in cells"
          :key="i"
          class="jp-day"
          :class="{ muted: !cell.inMonth, selected: cell.selected }"
          @click="pick(cell)"
        >{{ cell.jd }}</div>
      </div>
      <div class="gap-row" style="margin-top:0.55rem" v-if="withTime">
        <input class="input is-small" style="width:64px;direction:ltr;text-align:center" v-model="hh" @change="emitTime"> :
        <input class="input is-small" style="width:64px;direction:ltr;text-align:center" v-model="mi" @change="emitTime">
        <button class="button is-small is-primary mr-auto" type="button" @click="now">اکنون</button>
      </div>
      <div class="gap-row" style="margin-top:0.55rem" v-else>
        <button class="button is-small is-primary mr-auto" type="button" @click="now">امروز</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import jalaali from 'jalaali-js'
import { fmtJalali, toGregorian, todayJalali, parseAny } from '../utils.js'

const props = defineProps({
  modelValue: { type: String, default: '' }, // میلادی: "YYYY-MM-DD HH:mm"
  withTime: { type: Boolean, default: true },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])

const jMonthNames = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

const open = ref(false)
const today = todayJalali()
const jy = ref(today.jy)
const jm = ref(today.jm)
const hh = ref('00')
const mi = ref('00')

const display = computed(() => (props.modelValue ? fmtJalali(props.modelValue, props.withTime) : ''))

const cells = computed(() => {
  const out = []
  const first = jalaali.toGregorian(jy.value, jm.value, 1)
  const firstD = new Date(first.gy, first.gm - 1, first.gd)
  // شنبه شروع هفته
  const shift = (firstD.getDay() + 1) % 7
  const dim = jalaali.jalaaliMonthLength(jy.value, jm.value)
  for (let i = 0; i < shift; i++) out.push({ jd: '', inMonth: false })
  const sel = props.modelValue ? parseAny(props.modelValue) : null
  for (let jd = 1; jd <= dim; jd++) {
    const g = jalaali.toGregorian(jy.value, jm.value, jd)
    const selected = !!(sel && sel.getFullYear() === g.gy && sel.getMonth() + 1 === g.gm && sel.getDate() === g.gd)
    out.push({ jd, inMonth: true, selected, jy: jy.value, jm: jm.value })
  }
  return out
})

function moveMonth (delta) {
  let m = jm.value + delta
  let y = jy.value
  if (m < 1) { m = 12; y-- }
  if (m > 12) { m = 1; y++ }
  jm.value = m
  jy.value = y
}

function pick (cell) {
  if (!cell.inMonth) return
  emit('update:modelValue', toGregorian(cell.jy, cell.jm, cell.jd, Number(hh.value) || 0, Number(mi.value) || 0))
  open.value = false
}

function emitTime () {
  const cur = props.modelValue ? parseAny(props.modelValue) : new Date()
  if (!cur) return
  const j = jalaali.toJalaali(cur.getFullYear(), cur.getMonth() + 1, cur.getDate())
  emit('update:modelValue', toGregorian(j.jy, j.jm, j.jd, Number(hh.value) || 0, Number(mi.value) || 0))
}

function now () {
  const d = new Date()
  hh.value = String(d.getHours()).padStart(2, '0')
  mi.value = String(d.getMinutes()).padStart(2, '0')
  const j = jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate())
  emit('update:modelValue', toGregorian(j.jy, j.jm, j.jd, d.getHours(), d.getMinutes()))
  open.value = false
}

watch(() => props.modelValue, (val) => {
  const d = val ? parseAny(val) : null
  if (d) {
    hh.value = String(d.getHours()).padStart(2, '0')
    mi.value = String(d.getMinutes()).padStart(2, '0')
    const j = jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate())
    jy.value = j.jy
    jm.value = j.jm
  }
}, { immediate: true })

const outside = (e) => {
  if (open.value && !e.target.closest('.jalali-picker')) open.value = false
}
onMounted(() => document.addEventListener('click', outside))
onUnmounted(() => document.removeEventListener('click', outside))
</script>

<style scoped>
.mr-auto { margin-right: auto; }
</style>
