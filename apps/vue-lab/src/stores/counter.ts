import { defineStore } from 'pinia'

/**
 * 计数器 store —— Options 写法（与 auth.ts 的 Setup 写法对照）。
 * 结构刻意对齐 Vuex / 类组件思维：state / getters / actions 三段式。
 * 类比 Java：state = 字段，getters = 只读派生属性（带缓存的 getXxx），
 * actions = 方法（可以是 async，里面可以调接口再改 state）。
 * 两写法能力等价；新项目优先 Setup 写法，读老代码时要认得 Options 写法。
 */
interface CounterState {
  count: number
  /** 每次 increment 的步长，演示 state 不止一个字段。 */
  step: number
}

export const useCounterStore = defineStore('counter', {
  state: (): CounterState => ({ count: 0, step: 1 }),
  getters: {
    // getter 接收 state，返回值会被缓存：count 不变时多次访问只算一次。
    double: (state) => state.count * 2,
    // getter 里用 this 访问其他 getter 也可以（需要标注返回类型防循环推导）。
    label(): string {
      return `count=${this.count}，double=${this.double}`
    },
  },
  actions: {
    increment() {
      // action 里用 this 改 state；Pinia 允许直接赋值（底层是响应式 Proxy）。
      this.count += this.step
    },
    setStep(step: number) {
      this.step = step
    },
    reset() {
      // $reset() 是 Options 写法自带的：把 state 恢复成初始值。
      // Setup 写法没有 $reset，要自己写（auth 的 logout 就是手动版）。
      this.$reset()
    },
  },
})
