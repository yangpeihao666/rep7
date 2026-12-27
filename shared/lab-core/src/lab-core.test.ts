/**
 * L2/L3 九专题核心逻辑单测（一份覆盖两边演示页共用的 @lab/lab-core）。
 * 每专题至少：正常路径 + 边界/非法路径。运行：npm run test --workspace=@lab/lab-core
 */
import { describe, expect, it } from 'vitest'
import {
  ApprovalMachine, CLASSIC_SCRIPT, MiniHooks, NESTED_SCRIPT, allowedEvents,
  breakpointForWidth, checkAriaRefs, chunkPlan, clampControlled, compareSpecificity,
  dependencyGraph, diffKeyedList, diffVNode, effect, escapeHtml, findHydrationMismatch,
  gridColumns, looksLikeInjection, nextFocusIndex, reactive, renderCost, renderOrdersHtml,
  renderToHtml, renderingStrategy, sanitizeHtml, shouldLazyLoad, simulateEventLoop,
  specificity, splitSaving, stackingOrder, transition, variableWindow, verifyCsrfToken,
} from './index'

describe('L2 CSS 布局', () => {
  it('特异性：ID > 类 > 元素，10 个类也赢不了 1 个 ID', () => {
    expect(specificity('#nav .item a')).toEqual([1, 1, 1])
    expect(compareSpecificity(specificity('#a'), specificity('.a.b.c.d.e.f.g.h.i.j.k'))).toBeGreaterThan(0)
    expect(specificity('ul li::before')).toEqual([0, 0, 3])
  })
  it('断点与 Grid 列数', () => {
    expect(breakpointForWidth(375)).toBe('mobile')
    expect(breakpointForWidth(768)).toBe('tablet')
    expect(breakpointForWidth(1280)).toBe('desktop')
    expect(gridColumns(1000, 220, 16)).toBe(4)
    expect(gridColumns(100, 220, 16)).toBe(1)
  })
  it('层叠上下文：子元素 z 再大也越不过祖先上下文', () => {
    const order = stackingOrder([
      { name: '弹窗内按钮 z=9999', contextZ: 1, z: 9999 },
      { name: '页眉 z=2', contextZ: 2, z: 2 },
    ])
    expect(order).toEqual(['弹窗内按钮 z=9999', '页眉 z=2'])
  })
})

describe('L2 事件循环与渲染管线', () => {
  it('经典题输出顺序：同步 → 微任务 → 宏任务', () => {
    const snaps = simulateEventLoop(CLASSIC_SCRIPT)
    expect(snaps[snaps.length - 1].output).toEqual([
      'A 同步 log', 'D 同步 log', 'C Promise.then', 'B setTimeout(0)',
    ])
  })
  it('每个宏任务后都排空微任务', () => {
    const snaps = simulateEventLoop(NESTED_SCRIPT)
    expect(snaps[snaps.length - 1].output).toEqual([
      '1 同步', '4 Promise.then', '2 setTimeout 外层', '3 宏任务内的 Promise.then', '5 setTimeout 第二个',
    ])
  })
  it('渲染管线成本分级', () => {
    expect(renderCost('width')).toBe('layout')
    expect(renderCost('color')).toBe('paint')
    expect(renderCost('transform')).toBe('composite')
    expect(renderCost('opacity')).toBe('composite')
  })
})

describe('L2 无障碍与受控组件', () => {
  it('roving tabindex：方向键循环、Home/End、非导航键不动', () => {
    expect(nextFocusIndex(2, 'ArrowRight', 3)).toBe(0)
    expect(nextFocusIndex(0, 'ArrowLeft', 3)).toBe(2)
    expect(nextFocusIndex(1, 'End', 3)).toBe(2)
    expect(nextFocusIndex(1, 'Enter', 3)).toBe(1)
    expect(nextFocusIndex(0, 'ArrowDown', 3, { orientation: 'vertical' })).toBe(1)
    expect(nextFocusIndex(2, 'ArrowRight', 3, { loop: false })).toBe(2)
  })
  it('受控钳制与 aria 引用校验', () => {
    expect(clampControlled('999', 0, 100, 0)).toBe(100)
    expect(clampControlled('abc', 0, 100, 7)).toBe(7)
    expect(checkAriaRefs('hint error', ['hint'])).toEqual(['error'])
  })
})

describe('L2 前端安全', () => {
  it('转义让注入载荷变成纯文本', () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).not.toContain('<img')
    expect(looksLikeInjection('<script>alert(1)</script>')).toBe(true)
    expect(looksLikeInjection('普通订单备注')).toBe(false)
  })
  it('白名单净化保留安全标签、剥除事件属性', () => {
    expect(sanitizeHtml('<b onclick="x()">粗</b><script>alert(1)</script>')).toBe('<b>粗</b>alert(1)')
  })
  it('CSRF token 校验', () => {
    expect(verifyCsrfToken('tok123', 'tok123')).toBe(true)
    expect(verifyCsrfToken('tok123', 'forged')).toBe(false)
    expect(verifyCsrfToken('tok123', null)).toBe(false)
  })
})

describe('L3 迷你 Vue 响应式', () => {
  it('effect 只被读过的属性触发（属性级粒度）', () => {
    const state = reactive({ price: 100, qty: 2, note: 'x' })
    let total = 0
    let runs = 0
    effect(() => { runs++; total = state.price * state.qty }, 'total')
    expect(total).toBe(200)
    state.note = 'y' // 没人读 note，不应触发
    expect(runs).toBe(1)
    state.qty = 3
    expect(total).toBe(300)
    expect(runs).toBe(2)
    state.qty = 3 // 值没变不触发
    expect(runs).toBe(2)
  })
  it('分支切换后过期依赖被清理', () => {
    const s = reactive({ flag: true, a: 1, b: 10 })
    let seen = 0
    effect(() => { seen = s.flag ? s.a : s.b }, 'branch')
    s.flag = false
    expect(seen).toBe(10)
    s.a = 99 // 已退订 a，不应再触发
    expect(seen).toBe(10)
  })
  it('依赖图可视化数据与迷你渲染器', () => {
    const raw = { count: 0 }
    const s = reactive(raw)
    effect(() => { void s.count }, 'counter-effect')
    expect(dependencyGraph(raw)).toEqual([{ key: 'count', subscribers: ['counter-effect'] }])
    expect(renderToHtml({ tag: 'p', props: { class: 'x' }, children: ['hi'] })).toBe('<p class="x">hi</p>')
    const ops = diffVNode(
      { tag: 'p', children: ['旧'] }, { tag: 'p', children: ['新'] },
    )
    expect(ops[0]).toContain('文本')
  })
})

describe('L3 迷你 React', () => {
  it('keyed diff：移动复用、插入、删除', () => {
    const ops = diffKeyedList(
      [{ key: 'a', text: 'A' }, { key: 'b', text: 'B' }, { key: 'c', text: 'C' }],
      [{ key: 'c', text: 'C' }, { key: 'a', text: 'A' }, { key: 'd', text: 'D' }],
    )
    expect(ops.find((o) => o.key === 'c')?.type).toBe('move')
    expect(ops.find((o) => o.key === 'd')?.type).toBe('insert')
    expect(ops.find((o) => o.key === 'b')?.type).toBe('remove')
  })
  it('Hooks 链表：顺序稳定可复用，条件跳过必报错', () => {
    const hooks = new MiniHooks()
    hooks.beginRender()
    const [, setCount] = hooks.useState(0)
    hooks.useEffect('订阅')
    hooks.endRender()
    setCount(5)
    hooks.beginRender()
    const [count] = hooks.useState(0)
    hooks.useEffect('订阅')
    hooks.endRender()
    expect(count).toBe(5)
    expect(hooks.snapshot()).toHaveLength(2)
    // 条件里跳过一个 Hook：数量变化被抓
    hooks.beginRender()
    hooks.useState(0)
    expect(() => hooks.endRender()).toThrow(/Hook 数量变化/)
  })
})

describe('L3 性能剖析', () => {
  it('长任务拆分计划', () => {
    expect(chunkPlan(10, 3)).toEqual([
      { start: 0, end: 3 }, { start: 3, end: 6 }, { start: 6, end: 9 }, { start: 9, end: 10 },
    ])
    expect(chunkPlan(0, 3)).toEqual([])
  })
  it('变高虚拟列表窗口', () => {
    const w = variableWindow([10, 20, 30, 40, 50], 25, 40, 0)
    expect(w.start).toBe(1) // 第 2 行（10..30）覆盖 scrollTop=25
    expect(w.totalHeight).toBe(150)
    expect(w.offsetTop).toBe(10)
  })
  it('懒加载判定与代码分割收益', () => {
    expect(shouldLazyLoad(1000, 0, 800, 200)).toBe(true)
    expect(shouldLazyLoad(2000, 0, 800, 200)).toBe(false)
    const s = splitSaving([
      { name: 'shared', kb: 100, route: 'shared' },
      { name: 'home', kb: 50, route: 'home' },
      { name: 'admin', kb: 150, route: 'admin' },
    ], 'home')
    expect(s).toEqual({ upfrontKb: 150, deferredKb: 150, savingPct: 50 })
  })
})

describe('L3 SSR 与水合', () => {
  it('服务端渲染转义数据', () => {
    const html = renderOrdersHtml([{ store: '<b>店</b>', total: 100, status: 'APPROVED' }], '10:00')
    expect(html).toContain('&lt;b&gt;')
  })
  it('水合不一致定位第一处差异', () => {
    const server = renderOrdersHtml([], '服务端 10:00:00')
    const client = renderOrdersHtml([], '客户端 10:00:01')
    const r = findHydrationMismatch(server, client)
    expect(r.match).toBe(false)
    expect(r.serverContext).toContain('服务端')
    expect(findHydrationMismatch(server, server).match).toBe(true)
  })
  it('渲染策略选型', () => {
    expect(renderingStrategy({ changesPerDay: 1, personalized: false, seoCritical: true })).toBe('SSG')
    expect(renderingStrategy({ changesPerDay: 1000, personalized: false, seoCritical: true })).toBe('SSR')
    expect(renderingStrategy({ changesPerDay: 1000, personalized: true, seoCritical: false })).toBe('CSR')
  })
})

describe('L3 状态机审批流', () => {
  it('合法迁移与非法迁移', () => {
    const m = new ApprovalMachine({ amount: 5000, seniorApproved: false })
    expect(allowedEvents(m.state)).toEqual(['SUBMIT', 'CANCEL'])
    expect(m.send('APPROVE').ok).toBe(false) // 草稿不能直接批准
    expect(m.send('SUBMIT').ok).toBe(true)
    expect(m.send('APPROVE').ok).toBe(true)
    expect(m.send('DELIVER').ok).toBe(true)
    expect(allowedEvents(m.state)).toEqual([]) // 终态无事件
  })
  it('守卫：大额需上级审批、零金额不能提交、驳回可修改重提', () => {
    const big = new ApprovalMachine({ amount: 200_000, seniorApproved: false })
    big.send('SUBMIT')
    const blocked = big.send('APPROVE')
    expect(blocked.ok).toBe(false)
    expect(blocked.reason).toContain('守卫拦截')
    big.ctx.seniorApproved = true
    expect(big.send('APPROVE').ok).toBe(true)
    expect(transition('DRAFT', 'SUBMIT', { amount: 0, seniorApproved: false }).ok).toBe(false)
    const m = new ApprovalMachine({ amount: 100, seniorApproved: false })
    m.send('SUBMIT'); m.send('REJECT')
    expect(m.send('REVISE').state).toBe('DRAFT')
  })
})
