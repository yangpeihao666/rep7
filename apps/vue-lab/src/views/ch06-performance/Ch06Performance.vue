<script setup lang="ts">
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { fetchBigList } from '@lab/mock-api'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { useDebounce } from '@/composables/useDebounce'

/**
 * 第 06 章：性能优化——手写虚拟列表、防抖搜索、computed 缓存。
 *
 * 虚拟列表原理：10000 行数据若全渲染成 DOM，浏览器布局/绘制直接卡死。
 * 技巧是「假装」容器有全部高度（内层 div 高 = 行数 × 行高，滚动条比例正确），
 * 但只渲染可视区附近的几十行，用 transform/绝对定位把它们摆到正确位置。
 * DOM 节点数从 10000 降到 ~25，滚动依然流畅。生产环境可用成熟库，
 * 但手写一遍才懂原理（面试高频题）。
 */

const ROW_HEIGHT = 36
const VIEWPORT_HEIGHT = 360
const OVERSCAN = 5 // 可视区上下各多渲染几行，快速滚动时不露白

const bigQuery = useQuery({
  queryKey: ['big-list', 10000],
  queryFn: () => fetchBigList(10000),
  staleTime: Infinity, // 静态演示数据，缓存永不过期
})
const allRows = computed(() => bigQuery.data.value ?? [])

// 防抖搜索：敲字不立刻过滤万级数据，停顿 300ms 后才算。
const keyword = ref('')
const debouncedKeyword = useDebounce(keyword, 300)

let filterEvalCount = 0
const filteredRows = computed(() => {
  filterEvalCount += 1
  const kw = debouncedKeyword.value.trim()
  if (!kw) return allRows.value
  return allRows.value.filter((r) => r.label.includes(kw) || String(r.value).includes(kw))
})

// --- 虚拟窗口计算 ---
const scrollTop = ref(0)
function onScroll(e: Event) {
  scrollTop.value = (e.target as HTMLElement).scrollTop
}
const startIndex = computed(() =>
  Math.max(0, Math.floor(scrollTop.value / ROW_HEIGHT) - OVERSCAN),
)
const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2
const visibleRows = computed(() =>
  filteredRows.value.slice(startIndex.value, startIndex.value + visibleCount),
)
const totalHeight = computed(() => filteredRows.value.length * ROW_HEIGHT)

// computed 缓存演示：无关状态变化不重算过滤（filterEvalCount 不涨）。
const unrelated = ref(0)
</script>

<template>
  <ChapterIntro
    title="06 · 性能优化"
    doc="docs/06-performance.md"
    :points="[
      '手写虚拟列表：万级数据只渲染可视区 ~25 行 DOM，容器高度撑出正确滚动条',
      '防抖搜索：输入停顿 300ms 后才过滤，避免每敲一字扫一遍万级数组',
      'computed 缓存：依赖不变不重算，用求值计数器验证',
    ]"
  />

  <div class="card">
    <div class="row" style="margin-bottom: 12px">
      <input v-model="keyword" class="input" placeholder="搜索万级列表（防抖，如：第 999 / 数字）" style="width: 320px" />
      <button class="btn" @click="unrelated++">无关状态 +1（{{ unrelated }}）</button>
      <span class="muted">
        数据 {{ allRows.length }} 行 · 过滤后 {{ filteredRows.length }} 行 ·
        实际渲染 {{ visibleRows.length }} 行 DOM · 过滤求值 {{ filterEvalCount }} 次
      </span>
    </div>

    <p v-if="bigQuery.isLoading.value" class="muted">加载万级数据中…</p>
    <div v-else-if="bigQuery.isError.value" class="alert-error">
      加载失败：{{ bigQuery.error.value?.message }}
      <button class="btn" style="margin-left: 10px" @click="bigQuery.refetch()">重试</button>
    </div>
    <!-- 滚动容器：固定高度 + overflow-y auto；scroll 事件更新 scrollTop 驱动窗口滑动 -->
    <div v-else class="virtual-viewport" @scroll="onScroll">
      <!-- 内层撑高到全部数据高度，滚动条长度/位置与真实全量渲染一致 -->
      <div :style="{ height: `${totalHeight}px`, position: 'relative' }">
        <div
          v-for="(row, i) in visibleRows" :key="row.id" class="virtual-row"
          :style="{ top: `${(startIndex + i) * ROW_HEIGHT}px`, height: `${ROW_HEIGHT}px` }"
        >
          <span class="muted" style="width: 70px">#{{ row.id }}</span>
          <span style="flex: 1">{{ row.label }}</span>
          <span>¥{{ row.value.toLocaleString('ja-JP') }}</span>
        </div>
        <p v-if="filteredRows.length === 0" class="muted" style="padding: 14px">无匹配行</p>
      </div>
    </div>
    <p class="muted" style="margin-top: 10px">
      快速滚动观察：DOM 始终只有约 {{ visibleCount }} 行，行号连续不跳。
      若全量渲染 10000 行，首屏布局与滚动帧率都会崩——这就是虚拟列表存在的意义。
    </p>
  </div>
</template>
