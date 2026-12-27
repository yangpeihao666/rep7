/**
 * L3 手写迷你 Vue 响应式：effect / track / trigger + 迷你渲染器。
 * 这是 Vue3 响应式的骨架（真实实现多了调度、computed、watch、数组/集合特殊处理）。
 * 后端类比：依赖图 ≈ 发布订阅的订阅表；effect ≈ 订阅者；trigger ≈ 发布事件后逐个回调。
 * 关键洞察：不是「数据变了通知所有人」，而是「谁读过这个属性，通知谁」——属性级粒度。
 */

type EffectFn = () => void
interface ReactiveEffect {
  fn: EffectFn
  /** 本 effect 订阅了哪些依赖集合（清理过期依赖时要用） */
  deps: Set<ReactiveEffect>[]
  name: string
}

/** 全局依赖图：target -> key -> 订阅该属性的 effect 集合 */
const targetMap = new WeakMap<object, Map<string, Set<ReactiveEffect>>>()
let activeEffect: ReactiveEffect | null = null
const effectStack: ReactiveEffect[] = []

/** 注册副作用：立即执行一次，执行期间读到的响应式属性都会把本 effect 记为订阅者。 */
export function effect(fn: EffectFn, name = 'effect'): () => void {
  const eff: ReactiveEffect = { fn, deps: [], name }
  const run = () => {
    // 重跑前先退订旧依赖：条件分支切换后，不再读的属性不应再触发本 effect
    for (const dep of eff.deps) dep.delete(eff)
    eff.deps.length = 0
    activeEffect = eff
    effectStack.push(eff)
    try { fn() } finally {
      effectStack.pop()
      activeEffect = effectStack[effectStack.length - 1] ?? null
    }
  }
  run()
  return run
}

/** 收集依赖：属性被读时，把当前 effect 登记到该属性的订阅表。 */
export function track(target: object, key: string): void {
  if (!activeEffect) return
  let depsMap = targetMap.get(target)
  if (!depsMap) targetMap.set(target, (depsMap = new Map()))
  let dep = depsMap.get(key)
  if (!dep) depsMap.set(key, (dep = new Set()))
  if (!dep.has(activeEffect)) {
    dep.add(activeEffect)
    activeEffect.deps.push(dep)
  }
}

/** 触发更新：属性被写时，通知订阅者重跑（跳过正在执行的自己，防自触发死循环）。 */
export function trigger(target: object, key: string): void {
  const dep = targetMap.get(target)?.get(key)
  if (!dep) return
  for (const eff of [...dep]) {
    if (eff !== activeEffect) {
      // 用 effect() 的 run 闭包重跑：这里保存的是 ReactiveEffect，需借 fn 重跑并重新收集
      const prev = activeEffect
      for (const d of eff.deps) d.delete(eff)
      eff.deps.length = 0
      activeEffect = eff
      effectStack.push(eff)
      try { eff.fn() } finally {
        effectStack.pop()
        activeEffect = prev
      }
    }
  }
}

/** Proxy 响应式：get 时 track、set 时 trigger（值真变了才触发，Object.is 比较）。 */
export function reactive<T extends object>(obj: T): T {
  return new Proxy(obj, {
    get(target, key, receiver) {
      track(target, String(key))
      const value = Reflect.get(target, key, receiver)
      // 嵌套对象惰性代理：读到哪层才代理哪层（Vue3 也是惰性的，不是一次深遍历）
      return value !== null && typeof value === 'object' ? reactive(value) : value
    },
    set(target, key, value, receiver) {
      const old = Reflect.get(target, key, receiver)
      const ok = Reflect.set(target, key, value, receiver)
      if (!Object.is(old, value)) trigger(target, String(key))
      return ok
    },
  })
}

/** 依赖图快照（演示页可视化用）：列出某对象每个属性的订阅者名字。 */
export function dependencyGraph(target: object): { key: string; subscribers: string[] }[] {
  const depsMap = targetMap.get(target)
  if (!depsMap) return []
  return [...depsMap.entries()].map(([key, dep]) => ({
    key, subscribers: [...dep].map((e) => e.name),
  }))
}

/* ---------------- 迷你渲染器：VNode -> HTML 字符串 + 补丁清单 ---------------- */

export interface MiniVNode {
  tag: string
  props?: Record<string, string>
  children?: (MiniVNode | string)[]
  key?: string
}

/** 把 VNode 渲染成 HTML（真实渲染器是创建/更新真实 DOM，这里输出字符串便于观察与单测）。 */
export function renderToHtml(vnode: MiniVNode | string): string {
  if (typeof vnode === 'string') return vnode
  const attrs = Object.entries(vnode.props ?? {})
    .map(([k, v]) => ` ${k}="${v}"`).join('')
  const inner = (vnode.children ?? []).map(renderToHtml).join('')
  return `<${vnode.tag}${attrs}>${inner}</${vnode.tag}>`
}

/**
 * 迷你 patch：对比新旧 VNode，产出操作清单（真实 Vue 在这里直接改 DOM）。
 * 同 tag 复用、逐个比 props 与 children；tag 不同则整棵替换。
 */
export function diffVNode(oldV: MiniVNode | string, newV: MiniVNode | string, path = 'root'): string[] {
  if (typeof oldV === 'string' || typeof newV === 'string') {
    return oldV === newV ? [] : [`${path}: 文本 "${String(oldV)}" -> "${String(newV)}"`]
  }
  if (oldV.tag !== newV.tag) return [`${path}: 替换 <${oldV.tag}> 为 <${newV.tag}>（整棵子树重建）`]
  const ops: string[] = []
  const keys = new Set([...Object.keys(oldV.props ?? {}), ...Object.keys(newV.props ?? {})])
  for (const k of keys) {
    if (oldV.props?.[k] !== newV.props?.[k]) {
      ops.push(`${path}: 属性 ${k} "${oldV.props?.[k] ?? ''}" -> "${newV.props?.[k] ?? ''}"`)
    }
  }
  const oldC = oldV.children ?? []
  const newC = newV.children ?? []
  for (let i = 0; i < Math.max(oldC.length, newC.length); i++) {
    if (i >= oldC.length) ops.push(`${path}/${i}: 新增节点`)
    else if (i >= newC.length) ops.push(`${path}/${i}: 删除节点`)
    else ops.push(...diffVNode(oldC[i], newC[i], `${path}/${newC[i] && typeof newC[i] !== 'string' ? (newC[i] as MiniVNode).tag : 'text'}[${i}]`))
  }
  return ops
}
