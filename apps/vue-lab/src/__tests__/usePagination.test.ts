import { describe, expect, it } from 'vitest'
import { usePagination } from '@/composables/usePagination'

/** composable 测试：不需要挂载组件，直接调函数、改状态、断言派生值。 */
describe('usePagination', () => {
  it('根据 total 与 pageSize 计算总页数', () => {
    const p = usePagination({ pageSize: 8 })
    p.setTotal(72)
    expect(p.totalPages.value).toBe(9)
    expect(p.hasNext.value).toBe(true)
    expect(p.hasPrev.value).toBe(false)
  })

  it('goTo 夹紧到合法页码范围', () => {
    const p = usePagination({ pageSize: 10 })
    p.setTotal(25) // 共 3 页
    p.goTo(99)
    expect(p.page.value).toBe(3)
    p.goTo(0)
    expect(p.page.value).toBe(1)
    p.goTo(-5)
    expect(p.page.value).toBe(1)
  })

  it('next/prev 不越界，reset 回第一页', () => {
    const p = usePagination({ pageSize: 10 })
    p.setTotal(20)
    p.prev() // 已在第一页
    expect(p.page.value).toBe(1)
    p.next()
    expect(p.page.value).toBe(2)
    p.next() // 已在最后一页
    expect(p.page.value).toBe(2)
    p.reset()
    expect(p.page.value).toBe(1)
  })
})
