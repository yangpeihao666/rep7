import { computed, ref, watch, type Ref } from 'vue'

/**
 * 分页状态组合式函数（composable）。
 * 类比 Java：把可复用的有状态逻辑抽成一个类/工具，但它返回的是响应式状态，
 * 调用方在模板里直接用，状态变了界面自动刷新——这是它和普通工具函数的根本区别。
 * 命名约定 useXxx，对应 React 的 Hook，但没有「只能在顶层调用」的规则束缚，
 * 本质就是普通函数（内部用了 ref/computed/watch）。
 */
export interface UsePaginationOptions {
  initialPage?: number
  pageSize?: number
}

export function usePagination(options: UsePaginationOptions = {}) {
  const page = ref(options.initialPage ?? 1)
  const pageSize = ref(options.pageSize ?? 10)
  /** 总条数由调用方在拿到接口结果后 setTotal 回填。 */
  const total = ref(0)

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
  const hasPrev = computed(() => page.value > 1)
  const hasNext = computed(() => page.value < totalPages.value)

  function goTo(target: number) {
    // 夹紧到 [1, totalPages]，避免翻出空页。
    page.value = Math.min(Math.max(1, Math.trunc(target) || 1), totalPages.value)
  }
  function next() { if (hasNext.value) page.value += 1 }
  function prev() { if (hasPrev.value) page.value -= 1 }
  function setTotal(value: number) { total.value = Math.max(0, value) }
  /** 筛选条件变化时回到第一页——列表页最常见的约定，收进 composable 统一处理。 */
  function reset() { page.value = 1 }

  // 总页数变小（如删数据/改 pageSize）时，若当前页越界自动拉回最后一页。
  watch(totalPages, (pages) => {
    if (page.value > pages) page.value = pages
  })

  return { page, pageSize, total, totalPages, hasPrev, hasNext, goTo, next, prev, setTotal, reset }
}

export type UsePaginationReturn = ReturnType<typeof usePagination>

/** 把外部 ref 同步进分页（ch04 里 URL query 是事实源时用，见该章注释）。 */
export function syncPageFrom(source: Ref<number>, pagination: UsePaginationReturn) {
  watch(source, (v) => pagination.goTo(v), { immediate: true })
}
