import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce, useDebounce } from '@/composables/useDebounce'

/**
 * 防抖测试用假定时器：vi.useFakeTimers() 接管 setTimeout，
 * advanceTimersByTime 手动推进时间——不用真等 300ms，测试快且不 flaky。
 * 类比 Java 里用可控 Clock 替代 System.currentTimeMillis。
 */
describe('useDebounce / debounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('useDebounce 在停顿满 delay 后才同步新值', async () => {
    const scope = effectScope()
    const source = ref('')
    const debounced = scope.run(() => useDebounce(source, 300))!

    source.value = '饭'
    await nextTick() // 等 watch 回调执行、定时器启动
    vi.advanceTimersByTime(299)
    expect(debounced.value).toBe('')
    vi.advanceTimersByTime(1)
    expect(debounced.value).toBe('饭')
    scope.stop()
  })

  it('连续输入只保留最后一次（旧定时器被取消）', async () => {
    const scope = effectScope()
    const source = ref('')
    const debounced = scope.run(() => useDebounce(source, 300))!

    source.value = 'a'
    await nextTick()
    vi.advanceTimersByTime(200)
    source.value = 'ab'
    await nextTick()
    vi.advanceTimersByTime(200) // 距首次输入已 400ms，但距末次只有 200ms
    expect(debounced.value).toBe('')
    vi.advanceTimersByTime(100)
    expect(debounced.value).toBe('ab')
    scope.stop()
  })

  it('debounce 函数版：cancel 后不再执行', () => {
    const fn = vi.fn()
    const wrapped = debounce(fn, 300)
    wrapped('x')
    wrapped.cancel()
    vi.advanceTimersByTime(1000)
    expect(fn).not.toHaveBeenCalled()

    wrapped('y')
    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledWith('y')
  })
})
