/**
 * L3 迷你 React：VDOM keyed diff + Hooks 链表原理。
 * 后端类比：VDOM diff ≈ 两份 DTO 快照的增量比对（只发变更集）；
 * Hooks 链表 ≈ 按调用顺序编号的槽位数组——没有名字，只有顺序，所以条件里调 Hook 必错位。
 */

export interface ListItem { key: string; text: string }

export interface DiffOp {
  type: 'insert' | 'remove' | 'move' | 'update' | 'keep'
  key: string
  from?: number
  to?: number
  detail: string
}

/**
 * Keyed 列表 diff（教学简化版，真实 React 用 lastPlacedIndex 启发式，Vue 用最长递增子序列求最少移动）：
 * 按 key 认身份——同 key 是「同一个」节点（可移动/更新），新 key 插入、消失 key 删除。
 * 这就是为什么 key 不能用 index：插入一项后所有 index 错位，身份全乱、状态串行。
 */
export function diffKeyedList(oldList: ListItem[], newList: ListItem[]): DiffOp[] {
  const ops: DiffOp[] = []
  const oldIndex = new Map(oldList.map((it, i) => [it.key, i]))
  const newKeys = new Set(newList.map((it) => it.key))
  newList.forEach((it, to) => {
    const from = oldIndex.get(it.key)
    if (from === undefined) {
      ops.push({ type: 'insert', key: it.key, to, detail: `插入 ${it.key} 到位置 ${to}` })
    } else if (oldList[from].text !== it.text) {
      ops.push({ type: 'update', key: it.key, from, to, detail: `更新 ${it.key} 文本（复用 DOM）` })
    } else if (from !== to) {
      ops.push({ type: 'move', key: it.key, from, to, detail: `移动 ${it.key}：${from} -> ${to}（复用 DOM 与状态）` })
    } else {
      ops.push({ type: 'keep', key: it.key, from, to, detail: `${it.key} 原地不动` })
    }
  })
  oldList.forEach((it, from) => {
    if (!newKeys.has(it.key)) ops.push({ type: 'remove', key: it.key, from, detail: `删除 ${it.key}` })
  })
  return ops
}

/* ---------------- Hooks 链表模拟 ---------------- */

interface HookSlot { kind: 'state' | 'effect'; value: unknown }

/**
 * 迷你 Hooks 运行时：每个组件实例维护一条链表（数组模拟），
 * 每次渲染从头按顺序取槽位。首次渲染建槽，后续渲染复用——顺序变了就取错槽。
 */
export class MiniHooks {
  private slots: HookSlot[] = []
  private cursor = 0
  private firstRender = true
  /** 渲染日志（演示页展示链表形状） */
  log: string[] = []

  beginRender(): void { this.cursor = 0 }

  useState<T>(initial: T): [T, (next: T) => void] {
    const idx = this.cursor++
    if (this.firstRender) {
      this.slots[idx] = { kind: 'state', value: initial }
    } else if (this.slots[idx]?.kind !== 'state') {
      throw new Error(`Hook 顺序错位：槽位 ${idx} 期望 state，实际是 ${this.slots[idx]?.kind ?? '空'}（条件里调用 Hook 的后果）`)
    }
    const slot = this.slots[idx]
    return [slot.value as T, (next: T) => { slot.value = next }]
  }

  useEffect(label: string): void {
    const idx = this.cursor++
    if (this.firstRender) {
      this.slots[idx] = { kind: 'effect', value: label }
    } else if (this.slots[idx]?.kind !== 'effect') {
      throw new Error(`Hook 顺序错位：槽位 ${idx} 期望 effect，实际是 ${this.slots[idx]?.kind ?? '空'}`)
    }
  }

  endRender(): void {
    if (!this.firstRender && this.cursor !== this.slots.length) {
      throw new Error(`Hook 数量变化：上次 ${this.slots.length} 个，本次 ${this.cursor} 个（条件分支跳过了 Hook）`)
    }
    this.firstRender = false
    this.log.push(this.slots.map((s, i) => `[${i}]${s.kind}=${String(s.value)}`).join(' -> '))
  }

  snapshot(): string[] {
    return this.slots.map((s, i) => `[${i}] ${s.kind}: ${String(s.value)}`)
  }
}
