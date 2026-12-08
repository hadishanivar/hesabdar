<template>
  <div class="columns">
    <div class="column is-three-quarters">
      <div class="box">
        <h4 class="title is-6">کالا</h4>
        <DealItemsEditor ref="items" :deal="deal" :dealId="deal.id" :saleOrPurchase="saleOrPurchase" />
      </div>
    </div>
    <div class="column">
      <div class="box">
        <h4 class="title is-6">{{ paymentTitle }}</h4>
        <DealPaymentPanel ref="payment" :deal="deal" :paymentId="deal.dealPaymentId || null" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import DealItemsEditor from './DealItemsEditor.vue'
import DealPaymentPanel from './DealPaymentPanel.vue'

const props = defineProps({
  deal: { type: Object, required: true },
  saleOrPurchase: { type: String, default: 'sale' }
})

const items = ref(null)
const payment = ref(null)
const paymentTitle = computed(() => (props.saleOrPurchase === 'sale' ? 'دریافت' : 'پرداخت'))

function reload () {
  if (items.value) items.value.reload()
  if (payment.value) payment.value.reload()
}
defineExpose({ reload })
</script>
