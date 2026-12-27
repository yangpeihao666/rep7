<script setup lang="ts">
import { computed } from 'vue'
import type { OrderStatus } from '@lab/mock-api'

/**
 * 状态徽标：props 进、纯展示，无内部状态（哑组件 / presentational component）。
 * Record<OrderStatus, string> 是穷尽性检查：将来 OrderStatus 新增一个状态，
 * 这里漏写标签会直接编译报错——把「忘了处理新状态」从运行时 bug 提前到编译期。
 */
const props = defineProps<{ status: OrderStatus }>()

const LABELS: Record<OrderStatus, string> = {
  DRAFT: '草稿',
  SUBMITTED: '已提交',
  APPROVED: '已批准',
  REJECTED: '已驳回',
  DELIVERED: '已配送',
}

const label = computed(() => LABELS[props.status])
</script>

<template>
  <span class="badge" :class="`badge-${status}`">{{ label }}</span>
</template>
