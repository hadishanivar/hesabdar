<template>
  <th @click="sort" style="cursor:pointer;white-space:nowrap" :class="{ 'has-text-centered': center }">
    {{ label }}
    <i class="fa-solid" :class="icon" style="opacity:0.55;font-size:0.75rem"></i>
  </th>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  table: { type: Object, required: true },
  field: { type: String, required: true },
  label: { type: String, default: '' },
  center: { type: Boolean, default: false }
})
const emit = defineEmits(['load'])

const icon = computed(() => {
  if (props.table.sortField !== props.field) return 'fa-sort'
  return props.table.sortOrder === 'desc' ? 'fa-sort-down' : 'fa-sort-up'
})

function sort () {
  if (props.table.sortField === props.field) {
    props.table.sortOrder = props.table.sortOrder === 'desc' ? 'asc' : 'desc'
  } else {
    props.table.sortField = props.field
    props.table.sortOrder = 'desc'
  }
  emit('load')
}
</script>
