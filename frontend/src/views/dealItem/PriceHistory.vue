<template>
  <div>
    <div class="tabs is-boxed">
      <ul>
        <li :class="{ 'is-active': tab === 'list' }">
          <a @click="tab = 'list'"><span class="icon"><i class="fa-solid fa-list"></i></span><span>لیست</span></a>
        </li>
        <li :class="{ 'is-active': tab === 'chart' }">
          <a @click="tab = 'chart'"><span class="icon"><i class="fa-solid fa-chart-column"></i></span><span>نمودار</span></a>
        </li>
      </ul>
    </div>

    <div v-show="tab === 'list'">
      <HDataTable :table="table" :colspan="5" @load="load">
        <template #head>
          <ThSort :table="table" field="deal.buyerId" label="فروش / خرید" @load="load" />
          <ThSort :table="table" field="quantity" label="تعداد" @load="load" />
          <ThSort :table="table" field="pricePerOne" label="فی" @load="load" />
          <th>فروشنده / خریدار</th>
          <ThSort :table="table" field="deal.dealTime" label="زمان" @load="load" />
        </template>
        <template #row="{ row }">
          <td>
            <span class="tag" :class="row.deal && row.deal.buyerId === 1 ? 'is-info' : 'is-success'">
              {{ row.deal && row.deal.buyerId === 1 ? 'خرید' : 'فروش' }}
            </span>
          </td>
          <td>{{ row.quantity }}</td>
          <td>{{ fmtMoney(row.pricePerOne) }}</td>
          <td>{{ row.deal ? (row.deal.buyerId === 1 ? (row.deal.seller && row.deal.seller.name) : (row.deal.buyer && row.deal.buyer.name)) : '' }}</td>
          <td>{{ fmtJalali(row.deal && row.deal.dealTime) }}</td>
        </template>
      </HDataTable>
    </div>

    <div v-show="tab === 'chart'">
      <MaterialAmountChart :materialId="materialId" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import HDataTable from '../../components/HDataTable.vue'
import ThSort from '../../components/ThSort.vue'
import MaterialAmountChart from './MaterialAmountChart.vue'
import { DealItem } from '../../api.js'
import { fmtMoney, fmtJalali } from '../../utils.js'

const props = defineProps({
  materialId: { type: Number, required: true }
})

const tab = ref('list')
const table = reactive({ data: [], total: 0, perPage: 10, page: 1, sortField: '', sortOrder: 'desc', loading: false })

function load () {
  table.loading = true
  DealItem.getDealItemsOfMaterial(props.materialId, table.page, table.perPage, table.sortField, table.sortOrder).then(response => {
    table.data = response.queryable || []
    table.total = response.rowCount
    table.perPage = response.pageSize
    table.loading = false
  }).catch(() => { table.loading = false })
}
</script>
