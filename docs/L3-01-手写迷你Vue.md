# L3 · 手写迷你 Vue：响应式与渲染器

> 演示页：Vue `apps/vue-lab/src/views/l3-mini-vue/` ｜ React `apps/react-lab/src/pages/l3-mini-vue/`（路由 `/l3-mini-vue`，双边同题对照）
> 核心逻辑：`shared/lab-core/`（`@lab/lab-core`，纯函数+单测，两边共用）

## 1. 原理

Vue3 响应式骨架三件套：**effect**（副作用函数，立即跑一次）、**track**（属性被读时把当前 effect 登记为订阅者）、**trigger**（属性被写时通知订阅者重跑）。依赖图是 target→key→effect 集合，属性级粒度——没读过的属性变了不触发你，这是与 React「整组件重跑」最根本的差异。

细节决定成败：effect 重跑前先退订旧依赖（分支切换不留僵尸订阅）；值没变（Object.is）不触发；嵌套对象惰性代理（读到哪层代理哪层）；自触发跳过自己防死循环。真实 Vue 在此之上加调度队列（微任务攒批去重）、computed（惰性+缓存）、watch、数组/集合特殊处理、ref 的 .value 包装。

迷你渲染器：VNode 描述 UI，patch 对比新旧只改差异（同 tag 复用、props 逐个比、children 递归）。编译期优化（静态提升、PatchFlag）让 Vue 的 diff 比纯运行时更省。手写一遍的验收标准：能默写 effect/track/trigger/reactive 并讲清每行为什么。

## 2. 代码导读

- `shared/lab-core/src/mini-vue.ts` — effect/track/trigger/reactive + dependencyGraph + diffVNode 全实现
- `apps/vue-lab/src/views/l3-mini-vue/L3MiniVue.vue` — 依赖图可视化 + effect 日志 + patch 清单
- `apps/react-lab/src/pages/l3-mini-vue/index.tsx` — 在 React 页里跑手写 Vue，对照心智模型

## 3. 面试 5 题

**Q1. Vue3 响应式原理？手写骨架？**
Proxy get 时 track、set 时 trigger；effect 执行收集依赖；属性级粒度。能默写三件套并讲退订与惰性代理。

**Q2. computed 为什么有缓存？**
惰性求值+dirty 标记：依赖没变直接返回缓存，变了才重算；watch 是副作用、computed 是推导值。

**Q3. 解构 reactive 为什么丢响应？**
解构拿到的是普通值、脱离 Proxy；用 toRefs 保持引用或直接用对象属性。

**Q4. Vue 更新为什么异步攒批？**
调度队列微任务去重，同一 tick 多次改只渲染一次；nextTick 等 DOM 更新后回调。

**Q5. Vue diff 有什么编译期优化？**
静态提升（不变节点只建一次）、PatchFlag 标记动态部分、Block 树缩小 diff 范围。

## 4. 练习 4 题

1. 默写 mini-vue 三件套（不看代码），跑通单测后再加 computed（惰性+缓存）。
2. 给迷你渲染器加 keyed children diff，复用 L3-02 的 diffKeyedList 思路。
3. 实现 watch：监听一个 getter，值变时回调新旧值，支持立即执行选项。
4. 对比手写版与 Vue 官方：数组 push、新增属性、Map 增删各试一遍，记录差异。
