# L3 · 迷你 React：VDOM diff 与 Hooks 链表

> 演示页：Vue `apps/vue-lab/src/views/l3-mini-react/` ｜ React `apps/react-lab/src/pages/l3-mini-react/`（路由 `/l3-mini-react`，双边同题对照）
> 核心逻辑：`shared/lab-core/`（`@lab/lab-core`，纯函数+单测，两边共用）

## 1. 原理

React 路线是「不可变快照 + 重跑 + diff」：状态变了组件函数整体重跑生成新 VNode 树，diff 出最小 DOM 操作。列表 diff 按 **key 认身份**：同 key 是同一节点（移动复用 DOM 与组件状态），新 key 插入、消失 key 删除。index 当 key 时头部插入让全部身份错位——状态串行、输入框内容串位（L1 已复现）。真实 React 用 lastPlacedIndex 启发式判断移动，Vue 用最长递增子序列求最少移动，目标一致：少动 DOM。

Hooks 链表：每个组件实例在 Fiber 上维护 memoizedState 链表，Hook 按调用顺序占槽位，**没有名字只有顺序**。条件/循环里调 Hook 会让后续槽位全错位——这不是风格问题是机械必然。useState 的 set 函数身份稳定、更新排队攒批；useEffect 依赖数组是「何时重跑」的声明，不是优化开关。

与 Vue 对照：Vue 依赖追踪精准到属性、更新范围小但要懂 Proxy 边界；React 重跑范围大靠 memo/拆组件回收，但心智模型是纯函数快照。面试要能两边都讲、且说清取舍。

## 2. 代码导读

- `shared/lab-core/src/mini-react.ts` — diffKeyedList + MiniHooks 链表模拟（顺序错位抛错）
- `apps/react-lab/src/pages/l3-mini-react/index.tsx` — keyed diff 操作清单 + Hooks 两轮渲染
- `apps/vue-lab/src/views/l3-mini-react/L3MiniReact.vue` — 同题对照页

## 3. 面试 5 题

**Q1. VDOM diff 原理？key 作用？**
新旧 VNode 比对产出最小 DOM 操作；key 标识身份决定复用/移动/删除，index 会错位串状态。

**Q2. Hook 为什么不能写在条件里？**
按调用顺序存链表槽位无名字，跳过一次全错位；只能顶层调用，ESLint 规则守住。

**Q3. useEffect 依赖数组怎么理解？**
声明副作用依赖的值，变了重跑并先清理；漏写依赖=闭包过期，多写=无谓重跑。渲染期能算的不用 effect。

**Q4. React.memo 何时无效？**
props 含新建对象/函数浅比较永不等；useMemo/useCallback 稳定引用或状态下沉。简单组件 memo 是负优化。

**Q5. Vue 与 React 更新模型差异？**
Vue 属性级依赖追踪精准更新；React 组件重跑+diff，靠不可变与 memo 控制范围。取舍各表。

## 4. 练习 4 题

1. 手写 diffKeyedList 并加「最少移动」优化（最长递增子序列），对比操作数。
2. 用 MiniHooks 模拟 useMemo/useRef 槽位，验证顺序错位报错信息。
3. 复现 index-as-key 串行（输入框列表头部插入），改业务 id 后修复并写组件测试。
4. 给一个重渲染过度的页面用 Profiler 定位，memo/状态下沉修复并记录渲染次数。
