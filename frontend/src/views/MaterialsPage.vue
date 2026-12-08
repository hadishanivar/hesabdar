<template>
  <div>
    <h1 class="page-title">کالا</h1>

    <HDataTable ref="dataTable" :table="table" :colspan="4" @load="load">
      <template #nav>
        <button class="button is-warning" @click="openNew">
          <span class="icon"><i class="fa-solid fa-plus"></i></span><span>جدید</span>
        </button>
      </template>

      <template #head>
        <ThSort :table="table" field="id" label="#" @load="load" />
        <ThSort :table="table" field="name" label="نام" @load="load" />
        <th>بارکد</th>
        <th style="width:230px"></th>
      </template>

      <template #row="{ row }">
        <td>{{ row.id }}</td>
        <td>{{ row.name }}</td>
        <td>{{ row.barcode || ' ... ' }}</td>
        <td>
          <div class="gap-row">
            <button class="button is-primary is-small" @click="historyVisible = true; historyId = row.id">
              <span class="icon"><i class="fa-solid fa-clock-rotate-left"></i></span><span>تاریخچه</span>
            </button>
            <button class="button is-light is-small" @click="openEdit(row.id)">
              <span class="icon"><i class="fa-solid fa-pen"></i></span><span>ویرایش</span>
            </button>
          </div>
        </td>
      </template>
    </HDataTable>

    <div class="modal" :class="{ 'is-active': formVisible }">
      <div class="modal-background" @click="formVisible = false"></div>
      <div class="modal-card">
        <header class="modal-card-head">
          <p class="modal-card-title">{{ editId ? 'ویرایش کالا' : 'ثبت کالای جدید' }}</p>
          <button class="delete" @click="formVisible = false"></button>
        </header>
        <section class="modal-card-body">
          <div class="field">
            <label class="label">نام کالا</label>
            <div class="control"><input class="input" v-model="draft.name" placeholder="نام کالا" ref="nameInput"></div>
          </div>
          <div class="field">
            <label class="label">بارکد</label>
            <div class="control"><input class="input" v-model="draft.barcode" placeholder="بارکد"></div>
          </div>
        </section>
        <footer class="modal-card-foot">
          <button class="button is-primary" @click="save">تایید</button>
          <button class="button" @click="formVisible = false">انصراف</button>
        </footer>
      </div>
    </div>

    <div class="modal" :class="{ 'is-active': historyVisible }">
      <div class="modal-background" @click="historyVisible = false"></div>
      <div class="modal-card" style="width:900px;max-width:95vw;max-height:90vh">
        <header class="modal-card-head">
          <p class="modal-card-title">تاریخچه قیمت / گردش کالا</p>
          <button class="delete" @click="historyVisible = false"></button>
        </header>
        <section class="modal-card-body" style="overflow:auto">
          <PriceHistory v-if="historyVisible" :materialId="historyId" />
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import HDataTable from '../components/HDataTable.vue'
import ThSort from '../components/ThSort.vue'
import PriceHistory from './dealItem/PriceHistory.vue'
import { Material } from '../api.js'
import { notify } from '../utils.js'

const table = reactive({ data: [], total: 0, perPage: 10, page: 1, sortField: '', sortOrder: 'desc', loading: false })
const formVisible = ref(false)
const editId = ref(null)
const draft = reactive({ name: '', barcode: '' })
const nameInput = ref(null)
const historyVisible = ref(false)
const historyId = ref(null)

function load () {
  table.loading = true
  Material.gets(table.page, table.perPage, table.sortField, table.sortOrder).then(response => {
    table.data = response.queryable || []
    table.total = response.rowCount
    table.perPage = response.pageSize
    table.loading = false
  }).catch(() => { table.loading = false })
}

function openNew () {
  editId.value = null
  Object.assign(draft, { name: '', barcode: '' })
  formVisible.value = true
  nextTick(() => nameInput.value && nameInput.value.focus())
}

function openEdit (id) {
  Material.get(id).then(m => {
    editId.value = id
    Object.assign(draft, { name: m.name, barcode: m.barcode })
    formVisible.value = true
    nextTick(() => nameInput.value && nameInput.value.focus())
  })
}

function save () {
  if (!draft.name) { notify('خطا', 'نام وارد نشده است', 'danger'); return }
  const req = editId.value ? Material.edit(editId.value, { id: editId.value, ...draft }) : Material.add({ ...draft })
  req.then(() => {
    notify('عملیات موفق', 'تغییرات ذخیره شد', 'success')
    formVisible.value = false
    load()
  }).catch(() => notify('عملیات ناموفق', 'دوباره سعی کنید', 'danger'))
}
</script>
