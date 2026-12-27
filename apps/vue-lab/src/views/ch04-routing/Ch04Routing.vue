<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { fetchOrders, type Order, type OrderStatus } from '@lab/mock-api'
import ChapterIntro from '@/components/ChapterIntro.vue'
import OrderTable from '@/components/OrderTable.vue'
import { useDebounce } from '@/composables/useDebounce'
import { useAuthStore } from '@/stores/auth'

// KeepAlive 按组件名缓存（App.vue 里 include="Ch04Routing"），
// 去详情页再返回时本组件不销毁，筛选与滚动位置保留。
defineOptions({ name: 'Ch04Routing' })

/**
 * 第 04 章：路由与 URL 状态。
 *
 * 核心思想：筛选/分页状态同步到 URL query（?keyword=&status=&page=）。
 * 好处：刷新不丢、链接可分享、浏览器前进/后退能恢复——URL 就是状态的持久化层。
 * 类比 Java Web：GET 请求参数即状态，书签/分享链接天然带条件；
 * SPA 里用 router.replace/push 改 query 而不刷新页面。
 * 约定：改筛选条件用 replace（不污染历史栈），翻页用 push（后退能回上一页）。
 */
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const PAGE_SIZE = 8
const VALID_STATUS: OrderStatus[] = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'DELIVERED']

// URL query 是事实源：status/page 直接从 route.query 派生（computed 只读），
// 修改时写回 URL，界面随路由变化自动更新——单向数据流，不维护第二份状态。
const status = computed<OrderStatus | ''>(() => {
  const s = route.query.status
  return typeof s === 'string' && (VALID_STATUS as string[]).includes(s) ? (s as OrderStatus) : ''
})
const page = computed(() => {
  const p = Number(route.query.page)
  return Number.isInteger(p) && p >= 1 ? p : 1
})
const keywordFromUrl = computed(() =>
  typeof route.query.keyword === 'string' ? route.query.keyword : '',
)

// 输入框需要本地即时值（打字不能等路由往返），防抖后再写 URL。
const keywordInput = ref(keywordFromUrl.value)
const debouncedKeyword = useDebounce(keywordInput, 300)
// 浏览器后退/分享链接打开时，URL 变了要把输入框同步回来。
watch(keywordFromUrl, (v) => { if (v !== keywordInput.value) keywordInput.value = v })

function updateQuery(patch: Record<string, string | undefined>, mode: 'push' | 'replace') {
  const query = { ...route.query, ...patch }
  // 空值不进 URL，保持链接干净；denied/redirect 是守卫的一次性标记，操作后清掉。
  for (const k of Object.keys(query)) {
    if (query[k] === '' || query[k] === undefined) delete query[k]
  }
  delete query.denied
  delete query.redirect
  void router[mode]({ query })
}

watch(debouncedKeyword, (v) => {
  if (v !== keywordFromUrl.value) {
    updateQuery({ keyword: v || undefined, page: undefined }, 'replace')
  }
})

function onStatusChange(e: Event) {
  const v = (e.target as HTMLSelectElement).value
  updateQuery({ status: v || undefined, page: undefined }, 'replace')
}
function goPage(target: number) {
  updateQuery({ page: target > 1 ? String(target) : undefined }, 'push')
}

const ordersQuery = useQuery({
  queryKey: computed(() => ['orders', 'ch04', keywordFromUrl.value, status.value, page.value]),
  queryFn: () => fetchOrders({
    keyword: keywordFromUrl.value || undefined,
    status: status.value || undefined,
    page: page.value,
    pageSize: PAGE_SIZE,
  }),
  placeholderData: keepPreviousData,
})
const orders = computed(() => ordersQuery.data.value?.list ?? [])
const total = computed(() => ordersQuery.data.value?.total ?? 0)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

function openDetail(order: Order) {
  // 命名路由 + params，避免手拼路径字符串（改路径只改路由表一处）。
  void router.push({ name: 'ch04-order-detail', params: { id: order.id } })
}

const denied = computed(() => route.query.denied === 'admin')
</script>

<template>
  <ChapterIntro
    title="04 · 路由与 URL 状态"
    doc="docs/04-routing.md"
    :points="[
      '筛选/分页同步 URL query：刷新不丢、链接可分享、前进/后退可恢复',
      '改条件用 router.replace，翻页用 push；query 是事实源，界面从它派生',
      '详情页用命名路由 + params 跳转，props: true 把 id 作为 prop 传入',
      '守卫演示：/ch04-routing/admin 需登录，未登录被 beforeEach 拦回本页',
    ]"
  />

  <div v-if="denied" class="alert-error">
    守卫拦截：管理页需要登录。请先
    <button class="btn" @click="auth.login()">模拟登录</button>
    再访问管理页（前端守卫只防误入，真实权限校验在服务端）。
  </div>

  <div class="card">
    <div class="row" style="margin-bottom: 12px">
      <input v-model="keywordInput" class="input" placeholder="按单号/门店搜索（同步到 URL）" />
      <select class="input" :value="status" aria-label="状态筛选" @change="onStatusChange">
        <option value="">全部状态</option>
        <option value="DRAFT">草稿</option>
        <option value="SUBMITTED">已提交</option>
        <option value="APPROVED">已批准</option>
        <option value="REJECTED">已驳回</option>
        <option value="DELIVERED">已配送</option>
      </select>
      <span class="spacer" />
      <RouterLink class="btn" to="/ch04-routing/admin">进入管理页（守卫演示）</RouterLink>
      <span class="muted">登录态：{{ auth.isLoggedIn ? auth.user : '未登录' }}</span>
    </div>
    <p class="muted">当前 URL query：<code>{{ JSON.stringify(route.query) }}</code>（复制链接新开标签页，筛选应一致）</p>

    <div v-if="ordersQuery.isError.value" class="alert-error">
      加载失败：{{ ordersQuery.error.value?.message }}
      <button class="btn" style="margin-left: 10px" @click="ordersQuery.refetch()">重试</button>
    </div>
    <OrderTable :orders="orders" :loading="ordersQuery.isLoading.value" @select="openDetail" />

    <div class="row" style="margin-top: 12px">
      <button class="btn" :disabled="page <= 1" @click="goPage(page - 1)">上一页</button>
      <span>第 {{ page }} / {{ totalPages }} 页（共 {{ total }} 条）</span>
      <button class="btn" :disabled="page >= totalPages" @click="goPage(page + 1)">下一页</button>
      <span class="muted">点行进详情，返回后筛选/页码保持（URL + KeepAlive 双保险）</span>
    </div>
  </div>
</template>
