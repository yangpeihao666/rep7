<script setup lang="ts">
/**
 * 子组件示例：props 进、emit 出。
 * props 是只读的——子组件想改 count 不能直接 props.count++，
 * 必须 emit 通知父组件去改（单向数据流，状态归属清晰，类比 Java 里
 * 通过回调接口通知调用方，而不是直接改调用方的字段）。
 * withDefaults 给可选 props 设默认值。
 */
withDefaults(defineProps<{ label: string; count?: number }>(), { count: 0 })

const emit = defineEmits<{ increment: [step: number] }>()
</script>

<template>
  <button class="btn" @click="emit('increment', 1)">
    {{ label }}：{{ count }}（点我 +1，事件抛给父组件）
  </button>
</template>
