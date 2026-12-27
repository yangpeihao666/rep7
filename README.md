# frontend-lab：Vue 3 / React 双框架深挖实验室

为 Java 后端工程师设计的对照学习项目：**同一业务场景（集团订货订单）、同一数据源、两个框架各实现一遍**，差异只来自框架本身。中文注释与讲义，处处用后端直觉类比（Proxy≈JPA 脏检查、不可变≈DTO 快照、服务端状态≈下游服务缓存）。

## 项目目的

- 不是再做一个 CRUD，而是把 Vue 3 与 React 的核心机制**对照着吃透**：响应式、组件、状态、路由、表单、性能、TypeScript、测试、工程化。
- 每章有讲义（`docs/`）+ 两边演示页 + 面试问答 + 练习题，学完能口头讲清「为什么」。
- 目标场景：日本派驻现场的前端对应、与后端全栈协作、面试深挖。

## 结构

```
frontend-lab/
├── apps/
│   ├── vue-lab/        # Vue 3 + Vite + Pinia + Vue Router，端口 5181
│   │   └── src/views/  # ch01-reactivity … ch08-testing 分章演示页
│   └── react-lab/      # React + Vite + Zustand + React Router，端口 5182
│       └── src/pages/  # ch01-reactivity … ch08-testing 分章演示页（与 Vue 同名对照）
├── shared/
│   └── mock-api/       # @lab/mock-api：两边共用的同一数据源（纯 TS 无框架依赖）
│       └── src/index.ts# 门店/菜品/72 条确定性订单、状态机、延迟与失败模拟
├── docs/               # 9 章讲义 + 面试速查（30 题）+ 4 周学习路线
├── package.json        # npm workspaces：apps/*、shared/*
└── README.md
```

`@lab/mock-api` 是本实验室保证对比公平的核心：两边 import 同一个包、同样的确定性数据（固定种子生成，刷新不变）、同样的状态机校验与故障注入（`setMockConfig` 模拟延迟/失败）。列表快慢、错误处理有差异，只能是框架差异。

## 启动

环境要求：Node ≥ 20、npm ≥ 10。

```bash
# 在仓库根目录安装全部 workspace 依赖（只需一次）
npm install

# 分别启动两边（各开一个终端）
npm run dev:vue     # Vue 版 → http://localhost:5181
npm run dev:react   # React 版 → http://localhost:5182
```

汇总命令（对所有 workspace 执行）：

```bash
npm run test        # 全部测试
npm run typecheck   # 全部类型检查
npm run build       # 全部构建
```

## 章节索引

| 章 | 讲义 | Vue 演示页 | React 演示页 |
|---|---|---|---|
| 01 响应式与渲染 | [docs/01-响应式与渲染.md](docs/01-响应式与渲染.md) | `apps/vue-lab/src/views/ch01-reactivity/` | `apps/react-lab/src/pages/ch01-reactivity/` |
| 02 组件 | [docs/02-组件.md](docs/02-组件.md) | `apps/vue-lab/src/views/ch02-components/` | `apps/react-lab/src/pages/ch02-components/` |
| 03 状态管理 | [docs/03-状态管理.md](docs/03-状态管理.md) | `apps/vue-lab/src/views/ch03-state/` | `apps/react-lab/src/pages/ch03-state/` |
| 04 路由与页面状态 | [docs/04-路由与页面状态.md](docs/04-路由与页面状态.md) | `apps/vue-lab/src/views/ch04-routing/` | `apps/react-lab/src/pages/ch04-routing/` |
| 05 表单与校验 | [docs/05-表单与校验.md](docs/05-表单与校验.md) | `apps/vue-lab/src/views/ch05-forms/` | `apps/react-lab/src/pages/ch05-forms/` |
| 06 性能 | [docs/06-性能.md](docs/06-性能.md) | `apps/vue-lab/src/views/ch06-performance/` | `apps/react-lab/src/pages/ch06-performance/` |
| 07 TypeScript 进阶 | [docs/07-TypeScript进阶.md](docs/07-TypeScript进阶.md) | `apps/vue-lab/src/views/ch07-typescript/` | `apps/react-lab/src/pages/ch07-typescript/` |
| 08 测试 | [docs/08-测试.md](docs/08-测试.md) | `apps/vue-lab/src/views/ch08-testing/`（说明） | `apps/react-lab/src/pages/ch08-testing/`（说明） |
| 09 工程化 | [docs/09-工程化.md](docs/09-工程化.md) | 整个仓库 | 整个仓库 |
| 面试速查 | [docs/面试速查.md](docs/面试速查.md) | 30 题带代码出处 | — |
| 学习路线 | [docs/学习路线.md](docs/学习路线.md) | 4 周每天任务 | — |

每章结构统一：概念 → Vue 代码对照 → React 对照 → 原理深挖 → 面试问答 → 练习题。建议按 [学习路线](docs/学习路线.md) 推进。

## 与五系统项目的关系

五系统（苍穹外卖集团订货、供应链 ERP、财务系统、统一门户/SSO、MES 中央厨房）是后端主战场：Java/Spring Boot、Oracle、Kafka，业务模型来自日本餐饮集团内部订货的真实经验。本实验室是它的**前端补位**：

- 业务同源：订单、门店、菜品、状态机（草稿→提交→批准→配送）直接取自集团订货场景，学前端不换业务上下文。
- 契约同构：`@lab/mock-api` 的接口形状（分页 `{list,total}`、服务端算价、状态机非法抛错）刻意按真实后端 API 设计，将来可平滑替换为五系统的真实接口，演示页代码基本不用改。
- 能力互补：五系统证明后端深度，本实验室证明能独立对应前端、能与前端工程师同语言沟通、能在日本现场接全栈活。面试讲稿里两者是一条线：业务理解 → 后端实现 → 前端深挖。
