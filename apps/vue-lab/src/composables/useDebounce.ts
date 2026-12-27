import { onScopeDispose, ref, watch, type Ref } from 'vue'

/**
 * 防抖：输入停下来 delay 毫秒后，debounced 才跟上 source。
 * 典型场景：搜索框每敲一个字都发请求太浪费，防抖后只在停顿时发一次。
 * 类比 Java：ScheduledExecutorService 每次 schedule 前 cancel 上一个 Future。
 */
export function useDebounce<T>(source: Ref<T>, delayMs = 300): Ref<T> {
  const debounced = ref(source.value) as Ref<T>
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(source, (value) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => { debounced.value = value }, delayMs)
  })

  // 组件卸载 / effect scope 销毁时清掉未触发的定时器，防内存泄漏与「卸载后改状态」。
  onScopeDispose(() => { if (timer) clearTimeout(timer) })

  return debounced
}

/**
 * 函数版防抖（不依赖响应式）：返回一个被防抖包装的函数，附 cancel。
 * 单测里用假定时器验证它最方便（见 __tests__/useDebounce.test.ts）。
 */
export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  delayMs = 300,
): ((...args: A) => void) & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined
  const wrapped = (...args: A) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delayMs)
  }
  wrapped.cancel = () => { if (timer) clearTimeout(timer) }
  return wrapped
}
