/**
 * L2 浏览器渲染管线与事件循环（纯模拟器，可单测、可步进）。
 * 后端类比：调用栈 ≈ 线程栈；微任务 ≈ 事务提交前的同步回调队列（每个宏任务后必须排空）；
 * 宏任务 ≈ 线程池任务队列；rAF ≈ 下一帧渲染前的钩子。JS 单线程：长任务直接堵住渲染与输入。
 */

export type TaskKind = 'sync' | 'micro' | 'macro' | 'raf'

export interface ScriptStep {
  label: string
  kind: TaskKind
  /** 该步执行时再排入的后续任务（如 setTimeout 回调里再 Promise.then） */
  spawns?: ScriptStep[]
}

export interface LoopSnapshot {
  /** 本步执行的标签 */
  ran: string
  kind: TaskKind
  callStack: string[]
  microQueue: string[]
  macroQueue: string[]
  rafQueue: string[]
  /** 累计输出顺序（console.log 的等价物） */
  output: string[]
}

/**
 * 事件循环模拟：先跑完所有同步代码（一个宏任务），排空微任务，
 * 再跑 rAF（渲染前），然后取下一个宏任务，循环。
 * 每个宏任务之后都重新排空微任务——这是面试题的核心。
 */
export function simulateEventLoop(script: ScriptStep[]): LoopSnapshot[] {
  const snapshots: LoopSnapshot[] = []
  const output: string[] = []
  const micro: ScriptStep[] = []
  const macro: ScriptStep[] = []
  const raf: ScriptStep[] = []

  const enqueue = (steps: ScriptStep[] | undefined) => {
    for (const s of steps ?? []) {
      if (s.kind === 'micro') micro.push(s)
      else if (s.kind === 'macro') macro.push(s)
      else if (s.kind === 'raf') raf.push(s)
      else run(s) // spawns 里的 sync 立即执行（嵌套同步调用）
    }
  }
  const snap = (ran: string, kind: TaskKind, stack: string[]) =>
    snapshots.push({
      ran, kind, callStack: [...stack],
      microQueue: micro.map((t) => t.label),
      macroQueue: macro.map((t) => t.label),
      rafQueue: raf.map((t) => t.label),
      output: [...output],
    })
  const run = (step: ScriptStep) => {
    output.push(step.label)
    enqueue(step.spawns)
    snap(step.label, step.kind, [step.label])
  }

  // 1) 主脚本：同步代码全部执行，异步的只登记不执行
  for (const s of script) {
    if (s.kind === 'sync') run(s)
    else enqueue([s])
  }
  snap('（主脚本结束，开始排空微任务）', 'sync', [])
  // 2) 循环：排空微任务 → rAF → 一个宏任务 → 再排空微任务……
  while (micro.length || macro.length || raf.length) {
    while (micro.length) run(micro.shift()!)
    while (raf.length) run(raf.shift()!)
    if (macro.length) run(macro.shift()!)
  }
  return snapshots
}

/** 经典面试题预置脚本：输出应为 A D C B（同步→微→宏，setTimeout 0 也是宏）。 */
export const CLASSIC_SCRIPT: ScriptStep[] = [
  { label: 'A 同步 log', kind: 'sync' },
  { label: 'B setTimeout(0)', kind: 'macro' },
  { label: 'C Promise.then', kind: 'micro' },
  { label: 'D 同步 log', kind: 'sync' },
]

/** 嵌套脚本：宏任务里再排微任务，验证「每个宏任务后排空微任务」。 */
export const NESTED_SCRIPT: ScriptStep[] = [
  { label: '1 同步', kind: 'sync' },
  {
    label: '2 setTimeout 外层', kind: 'macro',
    spawns: [{ label: '3 宏任务内的 Promise.then', kind: 'micro' }],
  },
  { label: '4 Promise.then', kind: 'micro' },
  { label: '5 setTimeout 第二个', kind: 'macro' },
]

/** 改某 CSS 属性触发哪一级渲染管线：layout(重排) > paint(重绘) > composite(仅合成)。 */
export function renderCost(prop: string): 'layout' | 'paint' | 'composite' {
  const layout = ['width', 'height', 'margin', 'padding', 'top', 'left', 'font-size', 'display', 'border-width']
  const paint = ['color', 'background', 'background-color', 'box-shadow', 'visibility', 'outline']
  if (layout.includes(prop)) return 'layout'
  if (paint.includes(prop)) return 'paint'
  return 'composite' // transform / opacity 等只走合成层，最便宜，动画首选
}
