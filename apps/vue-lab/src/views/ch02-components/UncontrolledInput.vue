<script setup lang="ts">
import { ref } from 'vue'

/**
 * 非受控组件：值存在子组件内部，父组件平时读不到，
 * 只在提交时通过 emit 拿到最终结果。适合「填完才需要」的场景
 * （如备注、一次性输入），父组件更省心；代价是无法实时联动/校验。
 * 受控 vs 非受控的选型口诀：父组件需要实时知道 → 受控；只需结果 → 非受控。
 */
const emit = defineEmits<{ submit: [value: string] }>()
const draft = ref('')

function onSubmit() {
  emit('submit', draft.value)
  draft.value = ''
}
</script>

<template>
  <form class="row" @submit.prevent="onSubmit">
    <input v-model="draft" class="input" placeholder="非受控：内部草稿，提交才上报" />
    <button class="btn" type="submit">提交</button>
  </form>
</template>
