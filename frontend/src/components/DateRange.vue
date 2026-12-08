<template>
  <div class="columns">
    <div class="column">
      <label class="label is-small">از</label>
      <JalaliPicker :modelValue="fromDate" :withTime="false" placeholder="اکنون" @update:modelValue="v => $emit('update:fromDate', v)" />
    </div>
    <div class="column">
      <label class="label is-small">تا</label>
      <JalaliPicker :modelValue="toDate" :withTime="false" placeholder="اکنون" @update:modelValue="v => $emit('update:toDate', v)" />
    </div>
  </div>
</template>

<script setup>
import JalaliPicker from './JalaliPicker.vue'
defineProps({
  fromDate: { type: String, default: '' },
  toDate: { type: String, default: '' }
})
defineEmits(['update:fromDate', 'update:toDate'])
</script>
