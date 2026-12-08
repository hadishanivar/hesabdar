<template>
  <div>
    <nav class="level is-mobile" v-if="$slots.nav">
      <div class="level-left"><div class="level-item"><slot name="nav"></slot></div></div>
    </nav>

    <div class="box">
      <table class="table is-fullwidth is-striped is-hoverable">
        <thead>
          <tr>
            <th v-if="detailed" style="width:36px"></th>
            <slot name="head"></slot>
          </tr>
        </thead>
        <tbody>
          <template v-for="(row, index) in rows" :key="rowKey(row, index)">
            <tr :class="{ 'is-expanded-row': isOpen(row) }">
              <td v-if="detailed">
                <button class="icon-btn" type="button" @click="toggleDetail(row)">
                  <i class="fa-solid" :class="isOpen(row) ? 'fa-angle-down' : 'fa-angle-left'"></i>
                </button>
              </td>
              <slot name="row" :row="row" :index="index" :open="isOpen(row)"></slot>
            </tr>
            <tr v-if="detailed && isOpen(row)" class="is-expanded-row">
              <td :colspan="colspan + 1" style="background:#fafafa">
                <slot name="detail" :row="row" :index="index"></slot>
              </td>
            </tr>
          </template>
          <tr v-if="!loading && rows.length === 0">
            <td :colspan="colspan + (detailed ? 1 : 0)" class="has-text-centered has-text-grey">
              <p style="font-size:1.4rem"><i class="fa-regular fa-face-frown-open"></i></p>
              <p>اطلاعاتی برای نمایش وجود ندارد</p>
            </td>
          </tr>
          <tr v-if="loading">
            <td :colspan="colspan + (detailed ? 1 : 0)" class="has-text-centered has-text-grey">در حال بارگذاری…</td>
          </tr>
        </tbody>
        <tfoot v-if="$slots.footer">
          <tr><slot name="footer"></slot></tr>
        </tfoot>
      </table>

      <nav class="pagination is-small" v-if="total > perPage">
        <button class="pagination-previous" :disabled="page <= 1" @click="go(page - 1)">قبلی</button>
        <button class="pagination-next" :disabled="page >= pageCount" @click="go(page + 1)">بعدی</button>
        <ul class="pagination-list">
          <li v-for="p in pages" :key="p">
            <a class="pagination-link" :class="{ 'is-current': p === page }" @click="go(p)">{{ p }}</a>
          </li>
        </ul>
      </nav>

      <slot name="bottom"></slot>
    </div>

    <slot name="modals"></slot>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'

const props = defineProps({
  // { data, total, perPage, page, sortField, sortOrder, loading }
  table: { type: Object, required: true },
  detailed: { type: Boolean, default: false },
  colspan: { type: Number, default: 4 }
})
const emit = defineEmits(['load', 'sort'])

const openIds = ref([])
const rowKey = (row, i) => (row.id != null ? row.id : 'r' + i)
const isOpen = (row) => props.detailed && openIds.value.includes(row.id)
function toggleDetail (row) {
  const i = openIds.value.indexOf(row.id)
  if (i >= 0) openIds.value.splice(i, 1)
  else openIds.value.push(row.id)
}
function openRow (row) {
  if (!openIds.value.includes(row.id)) openIds.value.push(row.id)
}
const closeAll = () => { openIds.value = [] }

const rows = computed(() => props.table.data || [])
const total = computed(() => props.table.total || 0)
const perPage = computed(() => props.table.perPage || 10)
const page = computed(() => props.table.page || 1)
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / perPage.value)))
const pages = computed(() => {
  const out = []
  const n = pageCount.value
  const from = Math.max(1, page.value - 2)
  const to = Math.min(n, page.value + 2)
  for (let i = from; i <= to; i++) out.push(i)
  return out
})

function go (p) {
  if (p < 1 || p > pageCount.value) return
  props.table.page = p
  closeAll()
  emit('load')
}
function sortBy (field) {
  if (props.table.sortField === field) {
    props.table.sortOrder = props.table.sortOrder === 'desc' ? 'asc' : 'desc'
  } else {
    props.table.sortField = field
    props.table.sortOrder = 'desc'
  }
  closeAll()
  emit('load')
}
const sortIcon = (field) => {
  if (props.table.sortField !== field) return 'fa-sort'
  return props.table.sortOrder === 'desc' ? 'fa-sort-down' : 'fa-sort-up'
}
defineExpose({ closeAll, openRow })

watch(() => props.table.data, () => { /* ردیف‌های جدید → جزئیات بسته می‌ماند */ })

onMounted(() => emit('load'))
</script>
