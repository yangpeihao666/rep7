/**
 * L3 性能剖析核心逻辑：长任务拆分、变高虚拟列表窗口、懒加载判定、代码分割估算。
 * 后端类比：长任务拆分 ≈ 批处理分片提交、让出线程；虚拟列表 ≈ 游标分页的连续版；
 * 代码分割 ≈ 按模块拆 jar、按需加载，而不是一个 fat jar 全下。
 */

/** 把总量按每片上限切成批次计划（长任务拆分：每片跑完让出主线程给渲染/输入）。 */
export function chunkPlan(total: number, perChunk: number): { start: number; end: number }[] {
  if (total <= 0 || perChunk <= 0) return []
  const plan: { start: number; end: number }[] = []
  for (let start = 0; start < total; start += perChunk) {
    plan.push({ start, end: Math.min(total, start + perChunk) })
  }
  return plan
}

/**
 * 分时执行：每片之间 await 让出（scheduler.yield 优先，退化 setTimeout 0 / rAF）。
 * 报告每片耗时与总耗时——INP 优化的核心就是别让单任务超过 ~50ms。
 */
export async function runChunked<T>(
  items: T[], perChunk: number, work: (item: T, index: number) => void,
): Promise<{ chunks: number; maxChunkMs: number; totalMs: number }> {
  const t0 = performance.now()
  let maxChunkMs = 0
  const plan = chunkPlan(items.length, perChunk)
  for (const { start, end } of plan) {
    const c0 = performance.now()
    for (let i = start; i < end; i++) work(items[i], i)
    maxChunkMs = Math.max(maxChunkMs, performance.now() - c0)
    // 让出主线程：浏览器趁机处理输入与渲染，用户感觉「不卡」
    await new Promise((r) => setTimeout(r, 0))
  }
  return { chunks: plan.length, maxChunkMs, totalMs: performance.now() - t0 }
}

/** 变高虚拟列表：前缀和 + 二分查找可视窗口（定高版在 L1 ch06，这里进阶到不定高）。 */
export function variableWindow(
  heights: number[], scrollTop: number, viewportHeight: number, overscan = 3,
): { start: number; end: number; offsetTop: number; totalHeight: number } {
  const prefix: number[] = [0]
  for (const h of heights) prefix.push(prefix[prefix.length - 1] + h)
  const totalHeight = prefix[prefix.length - 1]
  // 二分找第一个底边 > scrollTop 的行
  let lo = 0, hi = heights.length - 1, start = heights.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (prefix[mid + 1] > scrollTop) { start = mid; hi = mid - 1 } else lo = mid + 1
  }
  let end = start
  while (end < heights.length && prefix[end] < scrollTop + viewportHeight) end++
  start = Math.max(0, start - overscan)
  end = Math.min(heights.length, end + overscan)
  return { start, end, offsetTop: prefix[start], totalHeight }
}

/** 图片懒加载判定：元素顶边进入「视口 + 预加载边距」才加载（IntersectionObserver 的等价逻辑）。 */
export function shouldLazyLoad(elementTop: number, scrollTop: number, viewportHeight: number, margin = 200): boolean {
  return elementTop <= scrollTop + viewportHeight + margin
}

export interface ChunkInfo { name: string; kb: number; route: string }

/** 代码分割收益估算：首屏只下当前路由 chunk + 共享 chunk，其余按需。 */
export function splitSaving(chunks: ChunkInfo[], currentRoute: string): {
  upfrontKb: number; deferredKb: number; savingPct: number
} {
  const upfrontKb = chunks.filter((c) => c.route === currentRoute || c.route === 'shared')
    .reduce((s, c) => s + c.kb, 0)
  const total = chunks.reduce((s, c) => s + c.kb, 0)
  const deferredKb = total - upfrontKb
  return { upfrontKb, deferredKb, savingPct: total === 0 ? 0 : Math.round((deferredKb / total) * 100) }
}
