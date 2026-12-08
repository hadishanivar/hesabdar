<template>
  <div>
    <h1 class="page-title">{{ type === 'sale' ? 'فروش' : 'خرید' }}</h1>

    <div class="tabs is-boxed">
      <ul>
        <li :class="{ 'is-active': tab === 'list' }">
          <a @click="tab = 'list'"><span class="icon"><i class="fa-solid fa-list"></i></span><span>لیست</span></a>
        </li>
        <li :class="{ 'is-active': tab === 'new' }">
          <a @click="tab = 'new'"><span class="icon"><i class="fa-solid fa-plus"></i></span><span>جدید</span></a>
        </li>
      </ul>
    </div>

    <DealListTable v-show="tab === 'list'" ref="list" :kind="type" />
    <DealForm v-show="tab === 'new'" :type="type" @saved="onSaved" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import DealListTable from './deal/DealListTable.vue'
import DealForm from './deal/DealForm.vue'

defineProps({
  type: { type: String, default: 'sale' }
})

const tab = ref('list')
const list = ref(null)

function onSaved () {
  tab.value = 'list'
  if (list.value) list.value.reload()
}
</script>
