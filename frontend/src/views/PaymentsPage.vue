<template>
  <div>
    <h1 class="page-title">پرداخت</h1>

    <HDataTable ref="dataTable" :table="table" :colspan="6" @load="load">
      <template #nav>
        <button class="button is-warning" @click="openNew">
          <span class="icon"><i class="fa-solid fa-plus"></i></span><span>جدید</span>
        </button>
      </template>

      <template #head>
        <ThSort :table="table" field="id" label="#" @load="load" />
        <ThSort :table="table" field="amount" label="مقدار" @load="load" />
        <ThSort :table="table" field="payDate" label="تاریخ" @load="load" />
        <th>طرف حساب</th>
        <th>نوع</th>
        <th style="width:110px"></th>
      </template>

      <template #row="{ row }">
        <td>{{ row.id }}</td>
        <td>{{ fmtMoney(row.amount) }}</td>
        <td>{{ fmtJalali(row.payDate) }}</td>
        <td>{{ otherParty(row) }}</td>
        <td>
          <span class="tag" :class="row.payeeId === 1 ? 'is-success' : 'is-warning'">
            {{ row.payeeId === 1 ? 'دریافت' : 'پرداخت' }}
          </span>
          <span class="tag is-light" v-if="row.method === 'Cheque'">چک</span>
        </td>
        <td>
          <button class="button is-light is-small" @click="openEdit(row.id)">
            <span class="icon"><i class="fa-solid fa-pen"></i></span><span>ویرایش</span>
          </button>
        </td>
      </template>
    </HDataTable>

    <div class="modal" :class="{ 'is-active': formVisible }">
      <div class="modal-background" @click="formVisible = false"></div>
      <div class="modal-card">
        <header class="modal-card-head">
          <p class="modal-card-title">{{ editId ? 'ویرایش پرداخت' : 'ثبت پرداخت جدید' }}</p>
          <button class="delete" @click="formVisible = false"></button>
        </header>
        <section class="modal-card-body">
          <div class="field">
            <label class="label">طرف حساب</label>
            <EntitySelect v-model="draft.party" entity="dealer" placeholder="طرف‌حساب" @update:id="v => draft.partyId = v" />
          </div>
          <div class="field">
            <label class="label">نوع</label>
            <div class="gap-row">
              <label class="radio"><input type="radio" value="in" v-model="draft.kind"> دریافت از طرف حساب</label>
              <label class="radio"><input type="radio" value="out" v-model="draft.kind"> پرداخت به طرف حساب</label>
            </div>
          </div>
          <div class="field">
            <label class="label">مقدار</label>
            <div class="control"><input class="input" v-model="draft.amount" placeholder="مقدار"></div>
          </div>
          <div class="field">
            <label class="label">روش</label>
            <div class="gap-row">
              <label class="radio"><input type="radio" value="Cash" v-model="draft.method"> نقدی</label>
              <label class="radio"><input type="radio" value="Cheque" v-model="draft.method"> چک</label>
            </div>
          </div>
          <div class="field">
            <label class="label">تاریخ پرداخت</label>
            <JalaliPicker v-model="draft.payDate" placeholder="اکنون" />
          </div>
          <div class="field">
            <label class="switch-label">
              <input type="checkbox" v-model="draft.paid">
              &nbsp; {{ draft.paid ? 'پرداخت شده' : 'پرداخت نشده' }}
            </label>
          </div>
        </section>
        <footer class="modal-card-foot">
          <button class="button is-primary" @click="save">تایید</button>
          <button class="button" @click="formVisible = false">انصراف</button>
        </footer>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import HDataTable from '../components/HDataTable.vue'
import ThSort from '../components/ThSort.vue'
import EntitySelect from '../components/EntitySelect.vue'
import JalaliPicker from '../components/JalaliPicker.vue'
import { Payment, Dealer } from '../api.js'
import { fmtMoney, fmtJalali, notify } from '../utils.js'

const table = reactive({ data: [], total: 0, perPage: 10, page: 1, sortField: '', sortOrder: 'desc', loading: false })
const formVisible = ref(false)
const editId = ref(null)
const draft = reactive({ party: null, partyId: 0, kind: 'in', amount: '', method: 'Cash', payDate: '', paid: true })

function load () {
  table.loading = true
  Payment.gets(table.page, table.perPage, table.sortField, table.sortOrder).then(response => {
    table.data = response.queryable || []
    table.total = response.rowCount
    table.perPage = response.pageSize
    table.loading = false
  }).catch(() => { table.loading = false })
}

function otherParty (row) {
  if (row.payee && row.payee.id !== 1) return row.payee.name
  if (row.payer && row.payer.id !== 1) return row.payer.name
  return (row.payee && row.payee.name) || (row.payer && row.payer.name) || '...'
}

function openNew () {
  editId.value = null
  Object.assign(draft, { party: null, partyId: 0, kind: 'in', amount: '', method: 'Cash', payDate: '', paid: true })
  formVisible.value = true
}

function openEdit (id) {
  Payment.get(id).then(p => {
    editId.value = id
    const party = p.payeeId === 1 ? p.payer : p.payee
    Object.assign(draft, {
      party: party || null,
      partyId: party ? party.id : 0,
      kind: p.payeeId === 1 ? 'in' : 'out',
      amount: p.amount,
      method: p.method === 'Cheque' ? 'Cheque' : 'Cash',
      payDate: p.payDate || '',
      paid: !!p.paid
    })
    formVisible.value = true
  })
}

function save () {
  if (!draft.partyId) { notify('خطا', 'طرف حساب انتخاب نشده است', 'danger'); return }
  const amount = Number(draft.amount)
  if (!amount) { notify('خطا', 'مقدار وارد نشده است', 'danger'); return }
  const payload = {
    amount,
    method: draft.method,
    paid: !!draft.paid,
    payDate: draft.payDate || undefined
  }
  if (draft.kind === 'in') {
    payload.payeeId = 1
    payload.payerId = draft.partyId
  } else {
    payload.payeeId = draft.partyId
    payload.payerId = 1
  }
  const req = editId.value ? Payment.edit(editId.value, { id: editId.value, ...payload }) : Payment.add(payload)
  req.then(() => {
    notify('عملیات موفق', 'تغییرات ذخیره شد', 'success')
    formVisible.value = false
    load()
  }).catch(() => notify('عملیات ناموفق', 'دوباره سعی کنید', 'danger'))
}
</script>

<style scoped>
.switch-label { display: inline-flex; align-items: center; cursor: pointer; }
</style>
