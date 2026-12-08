<template>
  <HDataTable ref="dataTable" :table="table" :detailed="true" :colspan="colspan" @load="load">
    <template #nav>
      <slot name="nav"></slot>
    </template>

    <template #head>
      <ThSort :table="table" field="id" label="#" @load="load" />
      <ThSort v-if="kind !== 'dealer'" :table="table" :field="dealerSortField" :label="dealerLabel" @load="load" />
      <ThSort v-else :table="table" field="seller.id" label="فروش / خرید" @load="load" />
      <ThSort :table="table" field="dealTime" :label="timeLabel" @load="load" />
      <ThSort :table="table" field="dealPrice.amount" :label="priceLabel" @load="load" />
      <th v-if="kind === 'dealer'">پرداخت</th>
      <th style="width:110px"></th>
    </template>

    <template #row="{ row, open }">
      <td>{{ row.id }}</td>
      <td v-if="kind === 'sale'">
        <EntitySelect v-model="row.buyer" :entity="'dealer'" :disabled="!open" placeholder="خریدار" @update:id="v => row.buyerId = v" />
      </td>
      <td v-else-if="kind === 'purchase'">
        <EntitySelect v-model="row.seller" :entity="'dealer'" :disabled="!open" placeholder="فروشنده" @update:id="v => row.sellerId = v" />
      </td>
      <td v-else>
        <span class="tag" :class="row.sellerId === dealerId ? 'is-info' : 'is-success'">
          {{ row.sellerId === dealerId ? 'خرید' : 'فروش' }}
        </span>
      </td>
      <td :class="{ 'disable-event': !open }">
        <JalaliPicker v-model="row.dealTime" :disabled="!open" />
      </td>
      <td>
        <input class="input is-small" v-if="open" v-model="row.dealPrice.amount" :placeholder="priceLabel">
        <span v-else>{{ fmtMoney(row.dealPrice && row.dealPrice.amount) }}</span>
      </td>
      <td v-if="kind === 'dealer'">
        {{ fmtMoney(row.dealPayment && row.dealPayment.paid ? row.dealPayment.amount : 0) }}
      </td>
      <td>
        <button v-if="open" class="button is-warning is-small" @click="save(row, $event)">
          <span class="icon"><i class="fa-solid fa-floppy-disk"></i></span><span>ذخیره</span>
        </button>
        <button v-else class="button is-light is-small" @click="startEdit(row)">
          <span class="icon"><i class="fa-solid fa-pen"></i></span><span>ویرایش</span>
        </button>
      </td>
    </template>

    <template #detail="{ row }">
      <DealDetail :ref="el => setDetailRef(row.id, el)" :deal="row" :saleOrPurchase="rowKind(row)" />
    </template>
  </HDataTable>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import HDataTable from '../../components/HDataTable.vue'
import ThSort from '../../components/ThSort.vue'
import EntitySelect from '../../components/EntitySelect.vue'
import JalaliPicker from '../../components/JalaliPicker.vue'
import DealDetail from './DealDetail.vue'
import { Deal } from '../../api.js'
import { fmtMoney, notify } from '../../utils.js'

const props = defineProps({
  kind: { type: String, default: 'sale' }, // sale | purchase | dealer
  dealerId: { type: Number, default: null }
})

const table = reactive({ data: [], total: 0, perPage: 10, page: 1, sortField: '', sortOrder: 'desc', loading: false })
const dataTable = ref(null)
const detailRefs = new Map()

const colspan = computed(() => (props.kind === 'dealer' ? 6 : 5))
const dealerLabel = computed(() => (props.kind === 'sale' ? 'خریدار' : 'فروشنده'))
const dealerSortField = computed(() => (props.kind === 'sale' ? 'buyer.name' : 'seller.name'))
const timeLabel = computed(() => (props.kind === 'sale' ? 'زمان فروش' : props.kind === 'purchase' ? 'زمان خرید' : 'زمان خرید / فروش'))
const priceLabel = computed(() => (props.kind === 'sale' ? 'قیمت فروش' : props.kind === 'purchase' ? 'قیمت خرید' : 'قیمت خرید / فروش'))

function rowKind (row) {
  if (props.kind !== 'dealer') return props.kind
  return row.sellerId === props.dealerId ? 'purchase' : 'sale'
}

function setDetailRef (id, el) {
  if (el) detailRefs.set(id, el)
  else detailRefs.delete(id)
}

function load () {
  table.loading = true
  const args = [table.page, table.perPage, table.sortField, table.sortOrder]
  const req = props.kind === 'sale'
    ? Deal.getSales(...args)
    : props.kind === 'purchase'
      ? Deal.getPurchases(...args)
      : Deal.getDealsOfDealer(props.dealerId, ...args)
  req.then(response => {
    table.data = response.queryable || []
    table.total = response.rowCount
    table.perPage = response.pageSize
    table.loading = false
  }).catch(() => { table.loading = false })
}

function startEdit (row) {
  if (dataTable.value) dataTable.value.openRow(row)
}

function save (row) {
  Deal.edit(row.id, row).then(() => {
    notify('عملیات موفق', 'تغییرات ذخیره شد', 'success')
    reloadRow(row)
  }).catch(() => {
    notify('عملیات ناموفق', 'دوباره سعی کنید', 'danger')
    reloadRow(row)
  })
}

function reloadRow (row) {
  Deal.get(row.id).then(fresh => {
    const i = table.data.findIndex(r => r.id === row.id)
    if (i >= 0) table.data.splice(i, 1, fresh)
    const d = detailRefs.get(row.id)
    if (d) d.reload()
  })
}

defineExpose({ reload: load })
</script>
