<script setup lang="ts">
import type { Order } from '@lab/mock-api'
import StatusBadge from './StatusBadge.vue'

/**
 * 订单表格：props 下行、emit 上行——Vue 组件通信的基本盘。
 * 类比 Java：props ≈ 方法入参（只读，子组件不许改父组件的数据，
 * 单向数据流）；emit ≈ 回调接口 / 事件监听器，子组件通知父组件「发生了什么」，
 * 由父组件决定怎么处理（跳详情、弹确认框……）。表格本身不做导航、不发请求，
 * 因此可在 ch03（Vue Query 列表）和 ch04（路由列表）两处复用。
 */
defineProps<{
  orders: Order[]
  loading?: boolean
}>()

const emit = defineEmits<{
  /** 点击某行时把整单抛给父组件。 */
  select: [order: Order]
}>()

function formatDate(iso: string): string {
  // ISO 字符串转本地可读格式；真实项目注意时区，这里只做演示。
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}
function formatYen(n: number): string {
  return `¥${n.toLocaleString('ja-JP')}`
}
</script>

<template>
  <div>
    <p v-if="loading" class="muted">加载中…</p>
    <!-- 空状态走具名插槽：父组件可自定义文案，不传则用默认内容 -->
    <slot v-else-if="orders.length === 0" name="empty">
      <p class="muted">暂无订单</p>
    </slot>
    <table v-else>
      <thead>
        <tr><th>单号</th><th>门店</th><th>状态</th><th>金额</th><th>创建时间</th></tr>
      </thead>
      <tbody>
        <!-- :key 用业务 id：列表重排/增删时 Vue 靠它复用 DOM，避免错位渲染 -->
        <tr v-for="order in orders" :key="order.id" class="clickable" @click="emit('select', order)">
          <td>{{ order.no }}</td>
          <td>{{ order.storeName }}</td>
          <td><StatusBadge :status="order.status" /></td>
          <td>{{ formatYen(order.total) }}</td>
          <td>{{ formatDate(order.createdAt) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
