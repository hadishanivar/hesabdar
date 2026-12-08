<template>
  <div>
    <div class="box">
      <div class="columns">
        <div class="column">
          <label class="label is-small">{{ dealerLabel }}</label>
          <EntitySelect v-model="deal[dealerKey]" :entity="'dealer'" :placeholder="dealerLabel" @update:id="v => deal[dealerKey + 'Id'] = v" />
        </div>
        <div class="column">
          <label class="label is-small">{{ timeLabel }}</label>
          <JalaliPicker v-model="deal.dealTime" placeholder="اکنون" />
        </div>
        <div class="column">
          <label class="label is-small">{{ priceLabel }}</label>
          <input class="input" type="text" :placeholder="priceLabel" v-model="deal.dealPrice.amount">
        </div>
        <div class="column is-narrow" style="display:flex;align-items:flex-end">
          <button class="button is-warning" @click="add">
            <span class="icon"><i class="fa-solid fa-floppy-disk"></i></span>
            <span>ذخیره</span>
          </button>
        </div>
      </div>
    </div>

    <div class="columns">
      <div class="column is-three-quarters">
        <div class="box">
          <h4 class="title is-6">کالا</h4>
          <DealItemsEditor ref="itemsEditor" :deal="deal" :dealId="null" :saleOrPurchase="type" :syncPrice="true" />
        </div>
      </div>
      <div class="column">
        <div class="box">
          <h4 class="title is-6">{{ type === 'sale' ? 'دریافت' : 'پرداخت' }}</h4>
          <DealPaymentPanel :deal="deal" :paymentId="null" :newPayment="true" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import EntitySelect from '../../components/EntitySelect.vue'
import JalaliPicker from '../../components/JalaliPicker.vue'
import DealItemsEditor from './DealItemsEditor.vue'
import DealPaymentPanel from './DealPaymentPanel.vue'
import { Deal } from '../../api.js'
import { notify } from '../../utils.js'

const props = defineProps({
  type: { type: String, default: 'sale' } // sale | purchase
})
const emit = defineEmits(['saved'])

const dealerKey = computed(() => (props.type === 'sale' ? 'buyer' : 'seller'))
const dealerLabel = computed(() => (props.type === 'sale' ? 'خریدار' : 'فروشنده'))
const timeLabel = computed(() => (props.type === 'sale' ? 'زمان فروش' : 'زمان خرید'))
const priceLabel = computed(() => (props.type === 'sale' ? 'قیمت فروش' : 'قیمت خرید'))

const itemsEditor = ref(null)
const deal = reactive({})

function init () {
  Object.assign(deal, {
    dealPayment: { method: 'Cash', paid: true, amount: 0 },
    items: [],
    dealPrice: { amount: 0 },
    dealTime: '',
    buyer: null,
    buyerId: 0,
    seller: null,
    sellerId: 0
  })
}

watch(() => deal.dealPrice && deal.dealPrice.amount, (val) => {
  if (deal.dealPayment) deal.dealPayment.amount = val
})

init()

function add () {
  const dealerId = deal[dealerKey.value + 'Id']
  if (!dealerId) {
    notify('عملیات ناموفق', dealerLabel.value + ' انتخاب نشده است', 'danger')
    return
  }
  const payload = { ...deal }
  if (!payload.dealTime) delete payload.dealTime
  const req = props.type === 'sale' ? Deal.addNewSale(payload) : Deal.addNewPurchase(payload)
  req.then(res => {
    notify('عملیات موفق', 'تغییرات ذخیره شد', 'success')
    emit('saved', res)
    init()
    if (itemsEditor.value) itemsEditor.value.reload()
  }).catch(() => notify('عملیات ناموفق', 'دوباره سعی کنید', 'danger'))
}
</script>
