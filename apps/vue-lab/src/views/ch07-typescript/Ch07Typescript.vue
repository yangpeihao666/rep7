<script setup lang="ts">
import { ref } from 'vue'
import { DISHES, fetchOrders, STORES, type Order, type OrderStatus } from '@lab/mock-api'
import ChapterIntro from '@/components/ChapterIntro.vue'
import GenericList from './GenericList.vue'

/**
 * 第 07 章：TypeScript 进阶——泛型组件、联合类型状态机、类型守卫。
 * 对照 Java：泛型 ≈ <T extends ...>；可辨识联合 ≈ sealed interface + record
 * （Java 17+ 的模式匹配 switch）；类型守卫 ≈ instanceof 后自动收窄，
 * 但 TS 是结构化类型，守卫函数要自己写运行时检查并用 `x is T` 声明。
 */

// --- 1) 可辨识联合状态机：每种状态携带的数据不同，非法组合无法表达 ---
// 若用 { loading: boolean; data?: Order[]; error?: string }，
// loading=true 且 error 有值这种矛盾状态也能写出来；联合类型从源头杜绝。
type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: Order[]; total: number }
  | { status: 'error'; message: string }

const loadState = ref<LoadState>({ status: 'idle' })

async function load() {
  loadState.value = { status: 'loading' }
  try {
    const result = await fetchOrders({ page: 1, pageSize: 3 })
    loadState.value = { status: 'success', data: result.list, total: result.total }
  } catch (e) {
    loadState.value = { status: 'error', message: e instanceof Error ? e.message : String(e) }
  }
}

/** 穷尽性检查：将来 LoadState 新增分支，这里漏处理会因 never 赋值报错。 */
function describeState(state: LoadState): string {
  switch (state.status) {
    case 'idle': return '尚未加载'
    case 'loading': return '加载中…'
    case 'success': return `成功：本页 ${state.data.length} 条 / 共 ${state.total} 条`
    case 'error': return `失败：${state.message}`
    default: {
      const exhaustive: never = state
      return exhaustive
    }
  }
}

// --- 2) 类型守卫：unknown 数据（如 JSON.parse 结果）安全收窄 ---
const ORDER_STATUSES: OrderStatus[] = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'DELIVERED']

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as string[]).includes(value)
}

function isOrder(value: unknown): value is Order {
  if (typeof value !== 'object' || value === null) return false
  const o = value as Record<string, unknown>
  return (
    typeof o.id === 'number' &&
    typeof o.no === 'string' &&
    isOrderStatus(o.status) &&
    typeof o.total === 'number' &&
    Array.isArray(o.items)
  )
}

const jsonInput = ref('{"id":1,"no":"ORD-TEST-0001","status":"DRAFT","total":980,"items":[]}')
const guardResult = ref('')
function checkJson() {
  try {
    const parsed: unknown = JSON.parse(jsonInput.value)
    // 守卫通过后，TS 把 parsed 收窄为 Order，可安全访问字段（自动补全也生效）。
    guardResult.value = isOrder(parsed)
      ? `✅ 是合法 Order：${parsed.no}，状态 ${parsed.status}，总额 ¥${parsed.total}`
      : '❌ 不是合法 Order（缺字段或类型不对）'
  } catch {
    guardResult.value = '❌ JSON 解析失败'
  }
}
</script>

<template>
  <ChapterIntro
    title="07 · TypeScript 进阶"
    doc="docs/07-typescript.md"
    :points="[
      '泛型组件 GenericList<T extends {id}>：一份组件复用 Dish/Store，插槽参数类型自动推导',
      '可辨识联合状态机：非法状态组合无法表达，switch + never 做穷尽性检查',
      '类型守卫（x is T）：把 unknown 安全收窄，运行时检查与编译期类型对齐',
    ]"
  />

  <div class="grid2">
    <div class="card">
      <h3>泛型组件 · 菜品（T = Dish）</h3>
      <GenericList :items="DISHES.slice(0, 4)">
        <template #item="{ item }">{{ item.code }} {{ item.name }} — ¥{{ item.price }}/{{ item.unit }}</template>
      </GenericList>
    </div>
    <div class="card">
      <h3>泛型组件 · 门店（T = Store）</h3>
      <GenericList :items="STORES.slice(0, 4)">
        <template #item="{ item }">{{ item.code }} {{ item.name }}（{{ item.region }}）</template>
      </GenericList>
      <p class="muted">同一组件两处使用，模板里 item 的字段提示/报错分别按 Dish、Store 推导。</p>
    </div>
  </div>

  <div class="card">
    <h3>联合类型状态机</h3>
    <p>当前状态：<strong>{{ describeState(loadState) }}</strong></p>
    <div class="row">
      <button class="btn btn-primary" :disabled="loadState.status === 'loading'" @click="load">
        {{ loadState.status === 'loading' ? '加载中…' : '加载订单（状态机演示）' }}
      </button>
      <button class="btn" @click="loadState = { status: 'idle' }">回到 idle</button>
    </div>
    <pre>type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: Order[]; total: number }
  | { status: 'error'; message: string }</pre>
    <p class="muted">模板里 v-if="loadState.status === 'success'" 后访问 loadState.data 类型安全，其余分支访问 data 会编译报错。</p>
    <ul v-if="loadState.status === 'success'">
      <li v-for="o in loadState.data" :key="o.id">{{ o.no }} · {{ o.storeName }} · ¥{{ o.total.toLocaleString('ja-JP') }}</li>
    </ul>
  </div>

  <div class="card">
    <h3>类型守卫 · 校验未知 JSON</h3>
    <textarea v-model="jsonInput" class="input" rows="3" style="width: 100%" aria-label="待校验 JSON" />
    <div class="row" style="margin-top: 10px">
      <button class="btn btn-primary" @click="checkJson">用 isOrder 守卫校验</button>
      <span>{{ guardResult }}</span>
    </div>
    <p class="muted">试着把 status 改成 "UNKNOWN" 或删掉 total，守卫应拒绝。接口返回、localStorage 读取、JSON.parse 都应先过守卫再用。</p>
  </div>
</template>
