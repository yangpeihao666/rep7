<script setup lang="ts">
/**
 * 受控组件：值由父组件持有，子组件只负责展示与上报输入。
 * defineModel 是 Vue 3.4+ 的 v-model 语法糖，等价于
 * props.modelValue + emit('update:modelValue') 这对经典约定。
 * 好处：父组件随时能读/改/校验/重置这个值（如一键清空、联动筛选）。
 */
const model = defineModel<string>({ required: true })
defineProps<{ placeholder?: string }>()
</script>

<template>
  <input v-model="model" class="input" :placeholder="placeholder ?? '搜索…'" />
</template>
