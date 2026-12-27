# frontend-lab：Vue 3 / React 双框架深挖实验室

为 Java 后端工程师设计的对照学习项目：**同一业务场景（集团订货订单）、同一数据源、两个框架各实现一遍**，差异只来自框架本身。中文注释与讲义，处处用后端直觉类比（Proxy≈JPA 脏检查、不可变≈DTO 快照、服务端状态≈下游服务缓存）。

## 项目目的

- 不是再做一个 CRUD，而是把 Vue 3 与 React 的核心机制**对照着吃透**，并补齐框架之外的基本功（CSS、浏览器、安全）与原理层（手写响应式/diff、SSR、状态机）。
- 每章/专题有讲义（`docs/`）+ 两边演示页 + 面试问答 + 练习题，学完能口头讲清「为什么」。
- 目标场景：日本派驻现场的前端对应、与后端全栈协作、面试深挖。

## 三层地图（L1 入门 → L2 进阶 → L3 深入/实战）

| 层 | 内容 | 前置 | 预计时长（每天 1.5–2h） | 过关标准 |
|---|---|---|---|---|
| **L1 入门** | 九章：响应式、组件、状态、路由、表单、性能、TS、测试、工程化 | Java 后端 + JS/TS 基础 | 约 4 周 | **能讲清**：每章面试题口头答要点；两边演示能独立改 |
| **L2 进阶** | CSS 布局、渲染管线与事件循环、组件设计/无障碍、前端安全 | L1 过关 | 约 2 周 | **能讲清 + 能独立做**：布局/键盘导航/转义防御不查资料能写 |
| **L3 深入/实战** | 手写迷你 Vue、迷你 React、性能剖析、SSR 与水合、状态机审批流 | L2 过关 | 约 2–3 周 | **能默写 + 能独立做**：响应式三件套默写、状态机建模新流程 |

推进顺序与每天任务见 [docs/学习路线.md](docs/学习路线.md)；面试自测见 [docs/面试速查.md](docs/面试速查.md)（57 题，标注层级）。

## 结构

```
frontend-lab/
├── apps/
│   ├── vue-lab/        # Vue 3 + Vite + Pinia + Vue Router，端口 5181
│   │   └── src/views/  # ch01…ch08（L1）+ l2-*/l3-* 专题演示页，侧栏按三层分组
│   └── react-lab/      # React + Vite + Zustand + React Router，端口 5182
│       └── src/pages/  # 与 Vue 同名对照（ch01…ch08 + l2-*/l3-*）
├── shared/
│   ├── mock-api/       # @lab/mock-api：同一数据源（确定性订单、状态机、故障注入）
│   └── lab-core/       # @lab/lab-core：L2/L3 九专题共享纯逻辑 + 单测（无框架依赖）
├── docs/               # L1 九章 + L2 四专题 + L3 五专题讲义 + 面试速查（57 题）+ 学习路线
├── package.json        # npm workspaces：apps/*、shared/*
└── README.md
```

两个共享包保证对比公平：`@lab/mock-api` 让两边数据/契约一致，`@lab/lab-core` 让 L2/L3 核心算法只写一份（特异性、事件循环模拟、转义/净化、迷你响应式、keyed diff、Hooks 链表、性能/SSR/状态机），差异只能来自框架写法。L2/L3 演示页选择**双边实现**而非单页共享：原理框架无关，但 scoped 样式 vs 内联样式、v-model vs 受控、useReducer vs ref 等工程习惯不同，面试常问，对照才有价值。

## 启动

环境要求：Node ≥ 20、npm ≥ 10。

```bash
npm install          # 根目录装全部 workspace 依赖（只需一次）
npm run dev:vue      # Vue 版 → http://localhost:5181
npm run dev:react    # React 版 → http://localhost:5182
```

汇总命令（对所有 workspace 执行，含 lab-core 单测）：

```bash
npm run test        # 全部测试
npm run typecheck   # 全部类型检查
npm run build       # 全部构建
```

## 章节索引

### L1 入门（九章）

| 章 | 讲义 | Vue 演示页 | React 演示页 |
|---|---|---|---|
| 01 响应式与渲染 | [docs/01-响应式与渲染.md](docs/01-响应式与渲染.md) | `views/ch01-reactivity/` | `pages/ch01-reactivity/` |
| 02 组件 | [docs/02-组件.md](docs/02-组件.md) | `views/ch02-components/` | `pages/ch02-components/` |
| 03 状态管理 | [docs/03-状态管理.md](docs/03-状态管理.md) | `views/ch03-state/` | `pages/ch03-state/` |
| 04 路由与页面状态 | [docs/04-路由与页面状态.md](docs/04-路由与页面状态.md) | `views/ch04-routing/` | `pages/ch04-routing/` |
| 05 表单与校验 | [docs/05-表单与校验.md](docs/05-表单与校验.md) | `views/ch05-forms/` | `pages/ch05-forms/` |
| 06 性能 | [docs/06-性能.md](docs/06-性能.md) | `views/ch06-performance/` | `pages/ch06-performance/` |
| 07 TypeScript 进阶 | [docs/07-TypeScript进阶.md](docs/07-TypeScript进阶.md) | `views/ch07-typescript/` | `pages/ch07-typescript/` |
| 08 测试 | [docs/08-测试.md](docs/08-测试.md) | `views/ch08-testing/`（说明） | `pages/ch08-testing/`（说明） |
| 09 工程化 | [docs/09-工程化.md](docs/09-工程化.md) | 整个仓库 | 整个仓库 |

### L2 进阶（四专题，双边演示，路由 `/l2-*`）

| 专题 | 讲义 | 演示要点 |
|---|---|---|
| CSS 布局 | [docs/L2-01-CSS布局.md](docs/L2-01-CSS布局.md) | Flex/Grid playground、响应式列数、层叠上下文、特异性计算器 |
| 渲染管线与事件循环 | [docs/L2-02-浏览器渲染与事件循环.md](docs/L2-02-浏览器渲染与事件循环.md) | 可步进任务队列动画、真实浏览器验证、重排/重绘/合成分级 |
| 组件设计与无障碍 | [docs/L2-03-组件设计与无障碍.md](docs/L2-03-组件设计与无障碍.md) | roving tabindex 键盘导航、aria-live、受控钳制 |
| 前端安全 | [docs/L2-04-前端安全.md](docs/L2-04-前端安全.md) | 沙箱内注入/转义/净化对照、CSRF 令牌、JWT 存储对照（呼应五系统 SSO） |

### L3 深入/实战（五专题，双边演示，路由 `/l3-*`）

| 专题 | 讲义 | 演示要点 |
|---|---|---|
| 手写迷你 Vue | [docs/L3-01-手写迷你Vue.md](docs/L3-01-手写迷你Vue.md) | effect/track/trigger、依赖收集图、迷你渲染器 patch 清单 |
| 迷你 React | [docs/L3-02-迷你React.md](docs/L3-02-迷你React.md) | keyed VDOM diff 操作清单、Hooks 链表槽位与错位报错 |
| 性能剖析 | [docs/L3-03-性能剖析.md](docs/L3-03-性能剖析.md) | 长任务拆分实测、变高虚拟列表、图片懒加载、代码分割估算 |
| SSR 与水合 | [docs/L3-04-SSR与水合.md](docs/L3-04-SSR与水合.md) | 静态预渲染对照、水合不一致定位、策略选型器 |
| 状态机建模 | [docs/L3-05-状态机建模.md](docs/L3-05-状态机建模.md) | 审批流迁移表+守卫、Vue/React 双边实现、审计历史 |

每章/专题结构统一：原理 → 代码导读 → 面试 5 题（L1 为原有问答）→ 练习 4 题。建议按 [学习路线](docs/学习路线.md) 推进。

## 与五系统项目的关系

五系统（苍穹外卖集团订货、供应链 ERP、财务系统、统一门户/SSO、MES 中央厨房）是后端主战场：Java/Spring Boot、Oracle、Kafka，业务模型来自日本餐饮集团内部订货的真实经验。本实验室是它的**前端补位**：

- 业务同源：订单、门店、菜品、状态机（草稿→提交→批准→配送）直接取自集团订货场景，学前端不换业务上下文；L3 状态机与后端订单状态机同构双层。
- 安全同源：L2 前端安全的 JWT 存储对照直接呼应统一门户/SSO 的选型讨论（HttpOnly Cookie + SameSite + CSRF Token）。
- 契约同构：`@lab/mock-api` 的接口形状（分页 `{list,total}`、服务端算价、状态机非法抛错）刻意按真实后端 API 设计，将来可平滑替换为五系统的真实接口，演示页代码基本不用改。
- 能力互补：五系统证明后端深度，本实验室证明能独立对应前端、能与前端工程师同语言沟通、能在日本现场接全栈活。面试讲稿里两者是一条线：业务理解 → 后端实现 → 前端深挖。
