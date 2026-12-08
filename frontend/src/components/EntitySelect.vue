<template>
  <div class="entity-select" style="position:relative">
    <div class="field has-addons" style="margin-bottom:0">
      <div class="control is-expanded">
        <input
          class="input"
          type="text"
          :placeholder="placeholder"
          :disabled="disabled"
          v-model="text"
          @focus="onFocus"
          @input="onInput"
          @keydown.enter.prevent="selectFirst"
        >
      </div>
      <div class="control" v-if="isNew">
        <button class="button is-warning" type="button" title="جدید" @click="createVisible = true">
          <i class="fa-solid fa-plus"></i>
        </button>
      </div>
      <div class="control" v-if="showHistory && selected && selected.id">
        <button class="button is-primary" type="button" title="تاریخچه / گردش" @click="$emit('history', selected.id)">
          <i class="fa-solid fa-clock-rotate-left"></i>
        </button>
      </div>
    </div>

    <div class="jp-popup" v-if="open && suggestions.length" style="padding:0.25rem">
      <a
        v-for="s in suggestions"
        :key="s.id"
        class="dropdown-item"
        style="padding:0.45rem 0.75rem;cursor:pointer"
        @mousedown.prevent="choose(s)"
      >
        {{ s.name }}
        <span class="has-text-grey is-size-7" v-if="s.address"> — {{ s.address }}</span>
      </a>
    </div>

    <div class="modal" :class="{ 'is-active': createVisible }">
      <div class="modal-background" @click="createVisible = false"></div>
      <div class="modal-card">
        <header class="modal-card-head">
          <p class="modal-card-title">{{ createTitle }}</p>
          <button class="delete" @click="createVisible = false"></button>
        </header>
        <section class="modal-card-body">
          <div class="field">
            <label class="label">نام</label>
            <div class="control">
              <input class="input" v-model="draft.name" type="text" :placeholder="placeholder">
            </div>
          </div>
          <template v-if="entity === 'dealer'">
            <div class="field">
              <label class="label">تلفن</label>
              <div class="control">
                <input class="input" v-model="draft.phoneNumber" type="text" placeholder="تلفن">
              </div>
            </div>
            <div class="field">
              <label class="label">آدرس</label>
              <div class="control">
                <input class="input" v-model="draft.address" type="text" placeholder="آدرس">
              </div>
            </div>
          </template>
          <template v-if="entity === 'material'">
            <div class="field">
              <label class="label">بارکد</label>
              <div class="control">
                <input class="input" v-model="draft.barcode" type="text" placeholder="بارکد">
              </div>
            </div>
          </template>
        </section>
        <footer class="modal-card-foot">
          <button class="button is-primary" @click="create">تایید</button>
          <button class="button" @click="createVisible = false">انصراف</button>
        </footer>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Dealer, Material } from '../api.js'
import { notify } from '../utils.js'

const props = defineProps({
  modelValue: { type: Object, default: null },
  entity: { type: String, default: 'dealer' }, // dealer | material
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: 'طرف‌حساب' },
  showHistory: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'update:id', 'changed', 'history'])

const api = computed(() => (props.entity === 'dealer' ? Dealer : Material))
const createTitle = computed(() => (props.entity === 'dealer' ? 'ثبت طرف‌حساب جدید' : 'ثبت کالای جدید'))

const text = ref('')
const selected = ref(props.modelValue || null)
const suggestions = ref([])
const open = ref(false)
const createVisible = ref(false)
const draft = ref({ name: '', phoneNumber: '', address: '', barcode: '' })
let timer = null

const isNew = computed(() =>
  text.value.length > 0 && text.value !== (selected.value ? selected.value.name : '')
)

function search (q) {
  api.value.suggest(q || '').then(res => {
    suggestions.value = res || []
    open.value = true
  })
}
function onFocus () {
  search('')
}
function onInput () {
  clearTimeout(timer)
  timer = setTimeout(() => search(text.value), 250)
}
function selectFirst () {
  if (suggestions.value.length) choose(suggestions.value[0])
}
function choose (s) {
  selected.value = s
  text.value = s.name
  open.value = false
  emit('update:modelValue', s)
  emit('update:id', s.id)
  emit('changed', s)
}
function create () {
  if (!draft.value.name) { notify('خطا', 'نام وارد نشده است', 'danger'); return }
  api.value.add({ ...draft.value }).then(res => {
    createVisible.value = false
    draft.value = { name: '', phoneNumber: '', address: '', barcode: '' }
    choose(res)
    notify('عملیات موفق', 'ثبت شد', 'success')
  }).catch(() => notify('عملیات ناموفق', 'دوباره سعی کنید', 'danger'))
}

watch(() => props.modelValue, (val) => {
  selected.value = val || null
  text.value = val ? val.name : ''
}, { immediate: true })
</script>
