<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import {
  fetchOrders, setMockConfig, transitionOrder,
  type Order, type OrderAction, type OrderStatus,
} from '@lab/mock-api'
import ChapterIntro from '@/components/ChapterIntro.vue'
import OrderTable from '@/components/OrderTable.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useDebounce } from '@/composables/useDebounce'
import { usePagination } from '@/composables/usePagination'
import { useAuthStore } from '@/stores/auth'
import { useCounterStore } from '@/stores/counter'

/**
 * 第 03 章：状态管理——先分清两类状态，再选工具。
 *
 * 客户端状态（Pinia）：登录态、计数器、UI 开关。数据生于前端、归前端所有，
 * 没有「过期」概念，改了就是最新。类比 Java 进程内的单例 Bean 字段。
 *
 * 服务端状态（Vue Query）：订单列表。权威副本在服务端，前端这份只是缓存，
 * 会过期、会失败、需要重试与失效。手写 loading/error/缓存极易出竞态 bug，
 * Vue Query 把这套样板收走：queryKey 即缓存键，staleTime 内直接用缓存，
 * mutation 成功后 invalidate 相关 key 触发重拉。
 * 口诀：接口数据别塞 Pinia 手工同步，交给 Query；本地状态别用 Query 硬凑。
 */

const auth = useAuthStore()
const counter = useCounterStore()
const queryClient = useQueryClient()

// --- 查询条件（客户端状态，普通 ref 即可，不必进 Pinia）---
const keyword = ref('')
const debouncedKeyword = useDebounce(keyword, 300)
const status = ref<OrderStatus | ''>('')
const pagination = usePagination({ pageSize: 8 })

watch([debouncedKeyword, status], () => pagination.reset())

// --- 服务端状态：useQuery ---
// queryKey 包含全部查询条件：任一条件变 → 新 key → 自动发新请求；
// 切回旧条件 → 命中旧缓存（staleTime 内不重发），这就是「缓存」演示点。
const ordersQuery = useQuery({
  queryKey: computed(() => [
    'orders',
    { keyword: debouncedKeyword.value, status: status.value, page: pagination.page.value, pageSize: pagination.pageSize.value },
  ]),
  queryFn: () => fetchOrders({
    keyword: debouncedKeyword.value || undefined,
    status: status.value || undefined,
    page: pagination.page.value,
    pageSize: pagination.pageSize.value,
  }),
  // 翻页时保留上一页数据直到新数据到达，避免表格闪空（isFetching 指示后台刷新）。
  placeholderData: keepPreviousData,
})

watch(() => ordersQuery.data.value?.total, (total) => {
  if (total !== undefined) pagination.setTotal(total)
})

const orders = computed(() => ordersQuery.data.value?.list ?? [])
const updatedAt = computed(() =>
  ordersQuery.dataUpdatedAt.value
    ? new Date(ordersQuery.dataUpdatedAt.value).toLocaleTimeString('zh-CN', { hour12: false })
    : '—',
)

// --- 写操作：useMutation + 失效缓存 ---
const selected = ref<Order | null>(null)
const actionError = ref('')
const transitionMutation = useMutation({
  mutationFn: (vars: { id: number; action: OrderAction }) => transitionOrder(vars.id, vars.action),
  onSuccess: (updated) => {
    selected.value = updated
    actionError.value = ''
    // 状态已在服务端变更：让所有 ['orders', ...] 缓存失效并重拉当前页，
    // 而不是手工改本地列表（手工改容易与服务端不一致）。
    void queryClient.invalidateQueries({ queryKey: ['orders'] })
  },
  onError: (e) => { actionError.value = e instanceof Error ? e.message : String(e) },
})

/** 当前状态允许的动作（与 mock 状态机一致；前端显隐只是体验，服务端仍会校验）。 */
const allowedActions = computed<{ action: OrderAction; label: string }[]>(() => {
  switch (selected.value?.status) {
    case 'DRAFT': return [{ action: 'submit', label: '提交' }]
    case 'SUBMITTED': return [
      { action: 'approve', label: '批准' },
      { action: 'reject', label: '驳回' },
    ]
    case 'APPROVED': return [{ action: 'deliver', label: '配送' }]
    default: return []
  }
})

// --- 错误 / 延迟模拟开关 ---
const delayMs = ref(300)
watch(delayMs, (v) => setMockConfig({ delayMs: v }))
function failNextAndRefetch() {
  // failNext 只失败一次：Query 会按 retry 配置自动重试，观察错误态与恢复。
  setMockConfig({ failNext: true })
  void ordersQuery.refetch()
}

const STATUS_OPTIONS: { value: OrderStatus | ''; label: string }[] = [
  { value: '', label: '全部状态' },
  { value: 'DRAFT', label: '草稿' },
  { value: 'SUBMITTED', label: '已提交' },
  { value: 'APPROVED', label: '已批准' },
  { value: 'REJECTED', label: '已驳回' },
  { value: 'DELIVERED', label: '已配送' },
]
</script>

<template>
  <ChapterIntro
    title="03 · 状态管理（Pinia + Vue Query）"
    doc="docs/03-state.md"
    :points="[
      '客户端状态进 Pinia（登录态/计数器），服务端状态交 Vue Query（缓存/失效/重试）',
      'queryKey 含全部查询条件：切回旧条件命中缓存，staleTime 30s 内不重发请求',
      'mutation 成功后 invalidateQueries 失效列表缓存，而不是手工改本地数据',
      '错误模拟开关：failNext 注入一次失败，观察重试与错误态；延迟滑杆看 loading',
    ]"
  />

  <div class="grid2">
    <div class="card">
      <h3>Pinia · 客户端状态</h3>
      <p>计数器（Options 写法）：{{ counter.label }}，步长 {{ counter.step }}</p>
      <div class="row">
        <button class="btn btn-primary" @click="counter.increment()">+{{ counter.step }}</button>
        <button class="btn" @click="counter.setStep(counter.step === 1 ? 5 : 1)">切换步长</button>
        <button class="btn" @click="counter.reset()">$reset 重置</button>
      </div>
      <p style="margin-top: 12px">
        登录态（Setup 写法）：{{ auth.isLoggedIn ? `已登录 ${auth.user}` : '未登录' }}
        <button class="btn" @click="auth.toggle()">{{ auth.isLoggedIn ? '退出' : '登录' }}</button>
      </p>
      <p class="muted">侧边栏与本页读同一份 store，切到其他章再回来状态仍在。</p>
    </div>

    <div class="card">
      <h3>故障注入（mock 配置）</h3>
      <label class="field">
        请求延迟 {{ delayMs }}ms
        <input v-model.number="delayMs" type="range" min="0" max="2000" step="100" />
      </label>
      <div class="row">
        <button class="btn btn-danger" @click="failNextAndRefetch">下一次请求失败并刷新</button>
        <button class="btn" @click="ordersQuery.refetch()">手动 refetch</button>
        <button class="btn" @click="queryClient.invalidateQueries({ queryKey: ['orders'] })">失效全部订单缓存</button>
      </div>
      <p class="muted">
        数据更新于 {{ updatedAt }}；
        isLoading={{ ordersQuery.isLoading.value }}（首次无数据），
        isFetching={{ ordersQuery.isFetching.value }}（含后台刷新）。
      </p>
    </div>
  </div>

  <div class="card">
    <h3>Vue Query · 订单列表（服务端状态）</h3>
    <div class="row" style="margin-bottom: 12px">
      <input v-model="keyword" class="input" placeholder="按单号/门店搜索（防抖）" />
      <select v-model="status" class="input" aria-label="状态筛选">
        <option v-for="o in STATUS_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <span v-if="ordersQuery.isFetching.value" class="muted">刷新中…</span>
    </div>

    <div v-if="ordersQuery.isError.value" class="alert-error">
      加载失败：{{ ordersQuery.error.value?.message }}
      <button class="btn" style="margin-left: 10px" @click="ordersQuery.refetch()">重试</button>
    </div>
    <div v-if="actionError" class="alert-error">{{ actionError }}</div>

    <OrderTable :orders="orders" :loading="ordersQuery.isLoading.value" @select="(o) => (selected = o)" />

    <div class="row" style="margin-top: 12px">
      <button class="btn" :disabled="!pagination.hasPrev.value" @click="pagination.prev()">上一页</button>
      <span>第 {{ pagination.page.value }} / {{ pagination.totalPages.value }} 页（共 {{ pagination.total.value }} 条）</span>
      <button class="btn" :disabled="!pagination.hasNext.value" @click="pagination.next()">下一页</button>
    </div>
  </div>

  <div v-if="selected" class="card">
    <h3>选中订单 {{ selected.no }} <StatusBadge :status="selected.status" /></h3>
    <p class="muted">{{ selected.storeName }} · ¥{{ selected.total.toLocaleString('ja-JP') }} · {{ selected.items.length }} 行明细</p>
    <div class="row">
      <button
        v-for="a in allowedActions" :key="a.action" class="btn btn-primary"
        :disabled="transitionMutation.isPending.value"
        @click="transitionMutation.mutate({ id: selected.id, action: a.action })"
      >
        {{ a.label }}
      </button>
      <span v-if="allowedActions.length === 0" class="muted">终态，无可用动作（状态机在服务端校验）</span>
      <span v-if="transitionMutation.isPending.value" class="muted">提交中…（防重复点击）</span>
    </div>
  </div>
</template>
