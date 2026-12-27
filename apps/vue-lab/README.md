# Vue 实验室（vue-lab）

Vue 3.5 + Vite 6 + TypeScript + Pinia + Vue Router 4 + TanStack Vue Query，
面向 Java 后端工程师的 Vue 深挖实验室。中文注释贯穿代码，类比 Java/Spring 概念。

## 运行

```bash
cd apps/vue-lab
npm install --no-workspaces   # 本应用独立安装（不依赖根 workspace 链接）
npm run dev                   # http://127.0.0.1:5181
npm run typecheck             # vue-tsc 类型检查
npm test                      # Vitest 单测（composable / store / 组件）
npm run build                 # 生产构建
```

> 在仓库根目录也可以用 workspace 脚本：`npm run dev:vue`（根 package.json 已配置）。

## 数据源

共享 mock：`../../shared/mock-api/src/index.ts`，经 vite alias 以 `@lab/mock-api` 引入
（`vite.config.ts` 里 `server.fs.allow` 放行上级目录）。
若共享包暂未就绪，alias 自动回退到 `src/api/mock-fallback.ts`（同契约），就绪后自动切回。

## 章节

| 路由 | 内容 | 讲义 |
| --- | --- | --- |
| `/ch01-reactivity` | ref/reactive/computed/watch、Proxy 依赖收集、渲染计数 | docs/01 |
| `/ch02-components` | props/emit/slots、受控 vs 非受控、composables | docs/02 |
| `/ch03-state` | Pinia（客户端状态）+ Vue Query（服务端状态：缓存/失效/重试） | docs/03 |
| `/ch04-routing` | 筛选分页同步 URL query、详情页、返回恢复、路由守卫 | docs/04 |
| `/ch05-forms` | 动态行项目、金额联动、校验、防重复提交 | docs/05 |
| `/ch06-performance` | 手写虚拟列表（万级数据）、防抖搜索、computed 缓存 | docs/06 |
| `/ch07-typescript` | 泛型组件、联合类型状态机、类型守卫 | docs/07 |
| `/ch08-testing` | Vitest + @vue/test-utils 说明与真实单测 | docs/08 |

样式为手写 CSS（`src/style.css`），不引 UI 库——学原理优先。
