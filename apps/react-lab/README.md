# React 实验室（react-lab）

Java 后端学 React 深挖，与 Vue 版同名同场景、共用同一份 mock 数据
（`../../shared/mock-api/src/index.ts`，vite alias `@lab/mock-api`）。

## 运行

```bash
npm install
npm run dev        # http://127.0.0.1:5182
npm run typecheck  # tsc --noEmit
npm test           # Vitest 单测（10 用例）
npm run build      # typecheck + 生产构建
```

## 技术栈

React 19 + Vite 6 + TypeScript + Zustand + React Router 7（react-router-dom）
+ @tanstack/react-query + Vitest + @testing-library/react + jsdom；
附 Redux Toolkit 对照（ch03）。自写 CSS，不引 UI 库。

## 章节

| 章节 | 主题 | 场景 |
|---|---|---|
| ch01-reactivity | useState/useMemo/useEffect、不可变更新、渲染模型 | 计数器 + 菜品筛选 |
| ch02-components | props/回调/children、受控/非受控表单、自定义 hooks | 数量步进 + 表单 + Modal |
| ch03-state | Zustand + React Query（缓存/失效/重试/错误模拟）+ Redux 对照 | 订单列表 |
| ch04-routing | searchParams 同步、详情、返回恢复、登录守卫 | 订单列表 → 详情 → 管理页 |
| ch05-forms | 行项目增删、金额联动、校验、防重复提交 | 订货单新建 |
| ch06-performance | 手写虚拟列表（万级）、防抖、memo/useCallback 对照 | 万行列表 + 渲染计数 |
| ch07-typescript | 泛型 hook/组件、联合状态机、类型守卫 | 状态机 + 泛型列表 |
| ch08-testing | hook/组件/store 单测说明 | `src/__tests__/` 真实单测 |
