# 07 TypeScript 进阶

> 演示页：Vue `apps/vue-lab/src/views/ch07-typescript/` ｜ React `apps/react-lab/src/pages/ch07-typescript/`
> 本章代码大量引用 `shared/mock-api/src/index.ts` 的类型定义——那就是活教材。

## 1. 概念

Java 工程师学 TS 的优势：泛型、接口、枚举、空安全你都有。差异在三点，理解了就通了：

| | Java | TypeScript |
|---|---|---|
| 类型系统 | 名义类型（类名相同才算同类型） | **结构类型**（长得一样就是同类型，鸭子类型） |
| 运行时 | 类型在运行时存在（反射） | **类型擦除**，运行时全是 JS，`instanceof` 只对类有效 |
| 空值 | NPE 运行时爆 | `strictNullChecks` 编译期拦 `null/undefined` |

结构类型例子：`{ id: 1, code: 'A', name: 'x', region: 'y' }` 不声明也自动是 `Store`。好处是灵活，代价是「形状相同但语义不同」的类型会被误认——品牌类型（branded type）可解，知道概念即可。

类型擦除的实务含义：接口返回的 JSON 运行时没有任何校验，TS 类型只是你的**假设**。关键入口用 Zod 在运行时验一遍（05 章），类比后端 DTO 反序列化后还要 Bean Validation。

## 2. Vue 代码对照

演示页 `apps/vue-lab/src/views/ch07-typescript/`：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { Order, OrderStatus } from '@lab/mock-api'

// ref 泛型：初始 null 时必须显式标注，否则推断为 null 类型
const order = ref<Order | null>(null)
const list = ref<Order[]>([])

// props 类型 + 默认值（3.5+ 解构默认值保持响应式需注意版本）
const props = withDefaults(defineProps<{ status?: OrderStatus; compact?: boolean }>(), {
  compact: false,
})

// emits 类型：事件名与载荷一起约束
const emit = defineEmits<{ (e: 'approve', id: number): void }>()
</script>
```

要点：
- `defineProps<T>()` 泛型式声明是主流；需要运行时校验时才用对象式声明。
- 模板里也有类型检查（Volar/vue-tsc）：props 传错类型编辑器直接标红。`npm run typecheck` 应包含 vue-tsc 而非裸 tsc。
- `ref<Order | null>(null)` 这个标注不写，后面赋值 Order 会报错——Java 里 `Order o = null` 天然没问题，TS 推断更「较真」，习惯就好。

## 3. React 代码对照

演示页 `apps/react-lab/src/pages/ch07-typescript/`：

```tsx
import { useState } from 'react'
import type { Order, OrderStatus } from '@lab/mock-api'

function Badge({ status }: { status: OrderStatus }) { /* ... */ }

const [order, setOrder] = useState<Order | null>(null)
const [list, setList] = useState<Order[]>([])

// 事件类型：别用 any，React 提供现成的
const onChange = (e: React.ChangeEvent<HTMLInputElement>) => { /* e.target.value */ }
const onSubmit = (e: React.FormEvent) => { e.preventDefault() }
```

要点：
- 组件 props 就是函数参数类型，不需要 `React.FC`（社区已不推荐：隐含 children、泛型支持差）。
- `useState` 泛型标注同 Vue 的 ref 问题，初始空值必须显式标注。
- children 类型用 `React.ReactNode`；回调 prop 写清签名 `(id: number) => void`。

## 4. 原理深挖

### 4.1 判别联合（discriminated union）——本章最重要一招

订单状态机在类型层怎么建模？不用一个大接口加一堆可选字段，而是按状态拆：

```ts
type OrderState =
  | { status: 'DRAFT'; editable: true }
  | { status: 'SUBMITTED'; submittedAt: string }
  | { status: 'APPROVED'; approvedBy: string }
  | { status: 'REJECTED'; reason: string }
  | { status: 'DELIVERED'; deliveredAt: string }

function label(s: OrderState): string {
  switch (s.status) {
    case 'DRAFT': return '草稿'
    case 'SUBMITTED': return `已提交 ${s.submittedAt}` // 此分支自动收窄类型
    case 'APPROVED': return `批准人 ${s.approvedBy}`
    case 'REJECTED': return `驳回：${s.reason}`
    case 'DELIVERED': return `配送于 ${s.deliveredAt}`
    default: { const _exhaustive: never = s; return _exhaustive } // 穷尽检查
  }
}
```

`never` 穷尽检查：将来新增状态忘了处理，编译直接报错。类比 Java 17 的 sealed class + switch 模式匹配——你后端见过这个思想，前端是同一招。mock-api 的 `OrderStatus` 联合类型 + `Record<OrderStatus, string>` 映射表也是这个思想的轻量版：漏一个状态，Record 类型就报错。

### 4.2 常用工具类型（对照 Java 直觉）

- `Partial<T>` 全字段可选（更新 DTO）；`Required<T>` 反之。
- `Pick<T, 'id'|'no'>` / `Omit<T, 'items'>` 摘字段（列表 VO vs 详情 VO）。
- `Record<K, V>` 映射表，如状态→文案。
- `ReturnType<typeof fn>` / `Parameters<typeof fn>` 从函数反推类型。
- `Awaited<ReturnType<typeof fetchOrder>>` = Order，异步函数返回值解包。
- 泛型组件/函数：`function useList<T>(fetcher: () => Promise<T[]>)`，类比 Java 泛型方法，注意 TS 泛型擦除后运行时拿不到 T。

### 4.3 any / unknown / never

- `any`：放弃检查，传染扩散，lint 应禁。`as any` 出现处就是技术债标记。
- `unknown`：安全的 any，用前必须收窄（typeof/判别）。接口原始响应先接 unknown 再 Zod 验。
- `never`：不可能类型，用于穷尽检查与「不该到达」分支。
- 类型断言 `as` 是「相信我」，不是转换：`'123' as unknown as number` 运行时还是字符串。断言用在边界且要写注释为什么安全。

### 4.4 strict 模式与 tsconfig

`strict: true` 全家桶必须开（strictNullChecks 是核心）。`noUncheckedIndexedAccess` 让数组下标返回 `T | undefined`，防越界读，推荐开。路径别名 `@/` 指向 src，Vite 与 tsconfig 两边都要配。`verbatimModuleSyntax` 强制 `import type` 区分类型导入，避免打包残留。

## 5. 面试问答

**Q1：interface 和 type 区别？**
A：interface 可声明合并、extends 继承，适合对象形状与公共 API；type 能表达联合、元组、映射等任意类型。实务：对象用 interface 或 type 均可，联合/工具类型组合用 type。团队统一一种风格即可，别教条。

**Q2：TS 类型运行时能保证接口数据正确吗？**
A：不能，类型擦除。TS 只保证你代码内部自洽，接口返回什么运行时不验。关键数据用 Zod 等运行时校验，错误在边界处暴露而不是深处崩。

**Q3：判别联合解决什么问题？**
A：把「状态+该状态专属字段」绑死，非法组合在类型层不可表达；switch 收窄自动获得字段；never 穷尽检查保证新增状态时所有处理点被编译器揪出来。对应后端 sealed class 思想。

**Q4：泛型在 TS 和 Java 的关键区别？**
A：TS 泛型纯编译期、完全擦除，运行时无类型参数信息，不能 `new T()`、不能 instanceof T；Java 有擦除但类本身运行时存在。TS 泛型约束用 extends 表达结构要求而非类继承。

**Q5：什么时候用 as 断言？**
A：你比编译器更清楚类型且无法用收窄证明时：DOM 元素具体类型、第三方库类型缺失。优先 unknown 中转并注释理由。滥用 as 等于绕过类型系统，code review 应重点看。

## 6. 练习题

1. 用判别联合重写订单状态展示组件（两边各一），故意新增一个状态 `'CANCELLED'`，看编译器在哪些地方报错，逐一修复。
2. 给 `fetchOrders` 写一个泛型分页 Hook/composable `usePagedList<T>`，Vue 与 React 各一份，对比泛型写法。
3. 用 Pick/Omit 从 Order 派生列表行类型与创建入参类型，替代手写重复定义。
4. 把演示页里所有 `any`（若有）清掉，换成 unknown + 收窄或精确类型，typecheck 全绿。
