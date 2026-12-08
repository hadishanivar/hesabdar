<template>
  <div class="box">
    <div class="gap-row mb-1">
      <label class="radio">
        <input type="radio" value="Cash" v-model="pay.method"> نقدی
      </label>
      <label class="radio" style="margin-right:1.25rem">
        <input type="radio" value="Cheque" v-model="pay.method"> چک
      </label>
    </div>

    <div class="gap-row mb-1">
      <label class="switch-label">
        <input type="checkbox" v-model="pay.paid">
        &nbsp; {{ pay.paid ? 'پرداخت شده' : 'پرداخت نشده' }}
      </label>
    </div>

    <div class="field is-horizontal" v-if="pay.method === 'Cheque'">
      <div class="field-label is-normal"><label class="label">سررسید چک:</label></div>
      <div class="field-body"><div class="field"><JalaliPicker v-model="pay.dueDate" :withTime="false" :placeholder="newPayment ? 'اکنون' : ''" /></div></div>
    </div>

    <template v-if="pay.method === 'Cheque' || (pay.method === 'Cash' && pay.paid)">
      <div class="field is-horizontal">
        <div class="field-label is-normal"><label class="label">مقدار پرداخت:</label></div>
        <div class="field-body"><div class="field"><input class="input" v-model="pay.amount" placeholder="مقدار پرداخت"></div></div>
      </div>
      <div class="field is-horizontal">
        <div class="field-label is-normal"><label class="label">تاریخ پرداخت:</label></div>
        <div class="field-body"><div class="field"><JalaliPicker v-model="pay.payDate" :placeholder="newPayment ? 'اکنون' : ''" /></div></div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { reactive, watch, onMounted } from 'vue'
import JalaliPicker from '../../components/JalaliPicker.vue'
import { Payment } from '../../api.js'

const props = defineProps({
  deal: { type: Object, required: true },
  paymentId: { type: Number, default: null },
  newPayment: { type: Boolean, default: false }
})

const pay = reactive(props.deal.dealPayment || (props.deal.dealPayment = { method: 'Cash', paid: true, amount: 0 }))

watch(() => props.deal.dealPayment, (val) => {
  if (val && val !== pay) Object.assign(pay, val)
}, { deep: true })

function load () {
  if (!props.newPayment && props.paymentId) {
    Payment.get(props.paymentId).then(response => {
      props.deal.dealPayment = response
      Object.assign(pay, response)
    })
  }
}
onMounted(load)
defineExpose({ reload: load })
</script>

<style scoped>
.switch-label { display: inline-flex; align-items: center; cursor: pointer; }
.field-label { text-align: right; white-space: nowrap; }
</style>
