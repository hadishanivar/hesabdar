<template>
  <div>
    <table class="table is-fullwidth is-narrow is-striped">
      <thead>
        <tr>
          <th style="width:26%">کالا</th>
          <th style="width:14%">تعداد</th>
          <th style="width:20%">فی</th>
          <th style="width:20%">قیمت</th>
          <th style="width:10%"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in rows" :key="index">
          <td>{{ row.material ? row.material.name : '' }}</td>
          <td>{{ row.quantity }}</td>
          <td>{{ fmtMoney(row.pricePerOne) }}</td>
          <td>{{ fmtMoney(row.pricePerOne * row.quantity) }}</td>
          <td>
            <button class="icon-btn has-text-danger" type="button" title="حذف" @click="remove(index)">
              <i class="fa-solid fa-trash"></i>
            </button>
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td colspan="5" class="has-text-centered has-text-grey is-size-7">کالایی اضافه نشده است</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td>
            <EntitySelect ref="newMaterial" v-model="newRow.material" entity="material" placeholder="کالا" @changed="newRowMaterialChanged" />
          </td>
          <td>
            <input class="input is-small" v-model="newRow.quantity" @keydown.enter.prevent="focusPrice">
          </td>
          <td>
            <div class="field has-addons">
              <div class="control">
                <button class="button is-small is-primary" type="button" tabindex="-1"
                  :title="'به‌صورت پیش‌فرض قیمت آخرین ' + (saleOrPurchase === 'sale' ? 'فروش' : 'خرید') + ' نمایش داده می‌شود'">؟</button>
              </div>
              <div class="control is-expanded">
                <input class="input is-small" v-model="newRow.pricePerOne" @keydown.enter.prevent="add">
              </div>
            </div>
          </td>
          <td>{{ fmtMoney((Number(newRow.pricePerOne) || 0) * (Number(newRow.quantity) || 0)) }}</td>
          <td>
            <button class="button is-small is-primary is-fullwidth" type="button" @click="add">
              <i class="fa-solid fa-plus"></i>
            </button>
          </td>
        </tr>
      </tfoot>
    </table>

    <div class="has-text-right is-ltr" style="direction:ltr">
      جمع کل: <strong>{{ fmtMoney(totalPrice) }}</strong>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import EntitySelect from '../../components/EntitySelect.vue'
import { DealItem } from '../../api.js'
import { fmtMoney, notify } from '../../utils.js'

const props = defineProps({
  deal: { type: Object, required: true },
  dealId: { type: Number, default: null },
  saleOrPurchase: { type: String, default: 'sale' },
  syncPrice: { type: Boolean, default: false } // در فرم «جدید» قیمت فاکتور = جمع اقلام
})

const rows = ref([])
const newRow = reactive({ quantity: 1, pricePerOne: 0, material: null })
const newMaterial = ref(null)

function sync () {
  props.deal.items = rows.value
}
function load () {
  if (props.deal && props.deal.id) {
    DealItem.getDealItemsOfDeal(props.deal.id).then(response => {
      rows.value = response || []
      sync()
    })
  } else {
    rows.value = (props.deal && props.deal.items) || []
    sync()
  }
}

function add () {
  const quantity = Number(newRow.quantity)
  const pricePerOne = Number(newRow.pricePerOne)
  if (!quantity) { notify('خطا', 'تعداد وارد نشده', 'danger'); return }
  if (!pricePerOne) { notify('خطا', 'قیمت وارد نشده', 'danger'); return }
  if (!newRow.material || !newRow.material.id) { notify('خطا', 'کالا انتخاب نشده است', 'danger'); return }
  rows.value.push({ quantity, pricePerOne, material: newRow.material, materialId: newRow.material.id })
  sync()
  newRow.quantity = 1
  newRow.pricePerOne = 0
  newRow.material = null
  nextTick(() => { if (newMaterial.value) newMaterial.value.$el.querySelector('input').focus() })
}

function remove (index) {
  rows.value.splice(index, 1)
  sync()
}

function newRowMaterialChanged (material) {
  if (!material || !material.id) return
  const fetchPrice = props.saleOrPurchase === 'sale' ? DealItem.getLastSalePrice : DealItem.getLastPurchasePrice
  fetchPrice(material.id).then(price => {
    if (typeof price === 'number') newRow.pricePerOne = price
  })
}

function focusPrice (e) {
  const inputs = e.target.closest('tr').querySelectorAll('input')
  if (inputs.length > 1) inputs[1].focus()
}

const totalPrice = computed(() => rows.value.reduce((sum, r) => sum + (Number(r.pricePerOne) || 0) * (Number(r.quantity) || 0), 0))
watch(totalPrice, (val) => {
  if (props.syncPrice && props.deal.dealPrice) props.deal.dealPrice.amount = val
})

onMounted(load)
defineExpose({ reload: load })
</script>
