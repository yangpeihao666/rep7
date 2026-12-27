import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import { useCounterStore } from '@/stores/counter'

/**
 * store 测试：每个用例前 setActivePinia(createPinia()) 给一份全新容器，
 * 避免用例间状态串扰（类比每个测试方法新建 Spring 上下文/重置单例）。
 */
describe('Pinia stores', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('counter：increment 按步长累加，double 派生，reset 归零', () => {
    const counter = useCounterStore()
    expect(counter.count).toBe(0)
    counter.increment()
    counter.increment()
    expect(counter.count).toBe(2)
    expect(counter.double).toBe(4)
    counter.setStep(5)
    counter.increment()
    expect(counter.count).toBe(7)
    counter.reset()
    expect(counter.count).toBe(0)
    expect(counter.step).toBe(1)
  })

  it('auth：login/logout/toggle 切换登录态', () => {
    const auth = useAuthStore()
    expect(auth.isLoggedIn).toBe(false)
    auth.login('山下')
    expect(auth.isLoggedIn).toBe(true)
    expect(auth.user).toBe('山下')
    auth.toggle()
    expect(auth.isLoggedIn).toBe(false)
    expect(auth.user).toBeNull()
    auth.toggle()
    expect(auth.isLoggedIn).toBe(true)
  })
})
