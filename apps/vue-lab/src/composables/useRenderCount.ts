import { onMounted, onUpdated, ref } from 'vue'

/**
 * 渲染次数计数器：直观看到「状态变了几次、组件重渲染了几次」。
 *
 * 关键细节：计数故意不用响应式 ref 存。
 * 若把 count 做成 ref 并在模板里展示，onUpdated 里 count++ 会再次触发更新，
 * 形成自激循环（Vue 会报 Maximum recursive updates）。
 * 这里把数字写进 DOM 节点的 textContent，绕开响应式系统——
 * 计数本身不参与渲染依赖，只做旁路观测。类比 Java 里用 AtomicInteger 做监控计数，
 * 不进业务状态。
 *
 * 用法：const { el } = useRenderCount()，模板里 <span ref="el">1</span>。
 */
export function useRenderCount() {
  const el = ref<HTMLElement | null>(null)
  let count = 1 // 首次挂载算第 1 次渲染

  function paint() {
    if (el.value) el.value.textContent = String(count)
  }

  onMounted(paint)
  onUpdated(() => {
    count += 1
    paint()
  })

  return { el, getCount: () => count }
}
