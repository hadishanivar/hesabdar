<template>
  <div>
    <h1 class="page-title">طرف‌حساب</h1>

    <HDataTable ref="dataTable" :table="table" :detailed="true" :colspan="6" @load="load">
      <template #nav>
        <button class="button is-warning" @click="openNew">
          <span class="icon"><i class="fa-solid fa-plus"></i></span><span>جدید</span>
        </button>
      </template>

      <template #head>
        <ThSort :table="table" field="id" label="#" @load="load" />
        <ThSort :table="table" field="name" label="نام" @load="load" />
        <ThSort :table="table" field="phoneNumber" label="تلفن" @load="load" />
        <ThSort :table="table" field="address" label="آدرس" @load="load" />
        <ThSort :table="table" field="balance" label="بدهی/طلب" @load="load" />
        <th style="width:110px"></th>
      </template>

      <template #row="{ row }">
        <td>{{ row.id }}</td>
        <td>{{ row.name }}</td>
        <td>{{ row.phoneNumber || ' ... ' }}</td>
        <td>{{ row.address || ' ... ' }}</td>
        <td>
          {{ fmtMoney(Math.abs(Number(row.balance || 0))) }}
          <span class="tag is-light">{{ balanceText(row.balance) }}</span>
        </td>
        <td>
          <button class="button is-light is-small" @click="openEdit(row.id)">
            <span class="icon"><i class="fa-solid fa-pen"></i></span><span>ویرایش</span>
          </button>
        </td>
      </template>

      <template #detail="{ row }">
        <DealListTable kind="dealer" :dealerId="row.id" />
      </template>
    </HDataTable>

    <div class="modal" :class="{ 'is-active': formVisible }">
      <div class="modal-background" @click="formVisible = false"></div>
      <div class="modal-card">
        <header class="modal-card-head">
          <p class="modal-card-title">{{ editId ? 'ویرایش طرف‌حساب' : 'ثبت طرف‌حساب جدید' }}</p>
          <button class="delete" @click="formVisible = false"></button>
        </header>
        <section class="modal-card-body">
          <div class="field">
            <label class="label">نام طرف‌حساب</label>
            <div class="control"><input class="input" v-model="draft.name" placeholder="نام طرف‌حساب" ref="nameInput"></div>
          </div>
          <div class="field">
            <label class="label">تلفن</label>
            <div class="control"><input class="input" v-model="draft.phoneNumber" placeholder="تلفن"></div>
          </div>
          <div class="field">
            <label class="label">آدرس</label>
            <div class="control"><input class="input" v-model="draft.address" placeholder="آدرس"></div>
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
import DealListTable from './deal/DealListTable.vue'
import { Dealer } from '../api.js'
import { fmtMoney, balanceText, notify } from '../utils.js'

const table = reactive({ data: [], total: 0, perPage: 10, page: 1, sortField: '', sortOrder: 'desc', loading: false })
const dataTable = ref(null)
const formVisible = ref(false)
const editId = ref(null)
const draft = reactive({ name: '', phoneNumber: '', address: '' })
const nameInput = ref(null)

function load () {
  table.loading = true
  Dealer.gets(table.page, table.perPage, table.sortField, table.sortOrder).then(response => {
    table.data = response.queryable || []
    table.total = response.rowCount
    table.perPage = response.pageSize
    table.loading = false
  }).catch(() => { table.loading = false })
}

function openNew () {
  editId.value = null
  Object.assign(draft, { name: '', phoneNumber: '', address: '' })
  formVisible.value = true
  nextTick(() => nameInput.value && nameInput.value.focus())
}

function openEdit (id) {
  Dealer.get(id).then(d => {
    editId.value = id
    Object.assign(draft, { name: d.name, phoneNumber: d.phoneNumber, address: d.address })
    formVisible.value = true
    nextTick(() => nameInput.value && nameInput.value.focus())
  })
}

function save () {
  if (!draft.name) { notify('خطا', 'نام وارد نشده است', 'danger'); return }
  const req = editId.value ? Dealer.edit(editId.value, { id: editId.value, ...draft }) : Dealer.add({ ...draft })
  req.then(() => {
    notify('عملیات موفق', 'تغییرات ذخیره شد', 'success')
    formVisible.value = false
    load()
  }).catch(() => notify('عملیات ناموفق', 'دوباره سعی کنید', 'danger'))
}
</script>
