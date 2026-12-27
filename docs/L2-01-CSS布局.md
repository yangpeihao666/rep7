# L2 · CSS 布局：Flex / Grid / 响应式 / 层叠上下文

> 演示页：Vue `apps/vue-lab/src/views/l2-css/` ｜ React `apps/react-lab/src/pages/l2-css/`（路由 `/l2-css`，双边同题对照）
> 核心逻辑：`shared/lab-core/`（`@lab/lab-core`，纯函数+单测，两边共用）

## 1. 原理

布局先分清维度：**Flex 是一维**（一行或一列的排队与对齐，导航栏、按钮组、表单行），**Grid 是二维**（行列同时管，卡片墙、仪表盘、整页骨架）。主轴/交叉轴是 Flex 的全部：`justify-content` 管主轴分布，`align-items` 管交叉轴对齐，`gap` 管间距（别再用 margin 凑）。

响应式不是写三套页面：移动优先写基础样式，`min-width` 断点逐级覆盖；卡片墙用 `repeat(auto-fit, minmax(180px, 1fr))` 一行自适应列数，断点只管布局形态切换（侧栏折叠、表格转卡片）。容器查询（`@container`）进一步让组件按自身容器宽度响应，适合可复用组件。

层叠上下文是「z-index 不生效」的根源：`transform`、`opacity<1`、`position+z-index`、`filter` 等创建新上下文，子元素的 z-index 只在父上下文内比较——弹窗按钮 z=9999 也越不过 z=2 的页眉，因为先比祖先。特异性 (ID, 类, 元素) 逐位比较不进位；工程纪律是单类选择器 + 层叠顺序，少用 ID 与 `!important`。后端类比：层叠上下文 ≈ 作用域，特异性 ≈ 规则引擎权重。

## 2. 代码导读

- `shared/lab-core/src/css.ts` — specificity/gridColumns/stackingOrder 纯函数，先读懂再看演示
- `apps/vue-lab/src/views/l2-css/L2Css.vue` — scoped 样式 + 参数化 playground
- `apps/react-lab/src/pages/l2-css/index.tsx` — 内联样式对象对照：动态方便、无伪类/媒体查询

## 3. 面试 5 题

**Q1. Flex 和 Grid 怎么选？**
一维排队用 Flex（导航、按钮组），二维面用 Grid（卡片墙、骨架）；两者可嵌套，Grid 定大局、Flex 排局部。

**Q2. z-index:9999 为什么还被盖住？**
祖先创建了层叠上下文（transform/opacity 等），子元素先跟父辈比；查祖先链的上下文与 z，或把弹窗移到根层（Teleport/Portal）。

**Q3. 响应式怎么做？**
移动优先 + min-width 断点；auto-fit/minmax 自适应列数；图片 max-width:100%；表格小屏转卡片或横滚。

**Q4. 特异性怎么算？!important 能用吗？**
(ID,类/伪类/属性,元素/伪元素) 逐位比、不进位；!important 跳出层叠只作最后手段，滥用后只能叠加更强规则。

**Q5. 居中一个元素几种方法？**
Flex align/justify center 最常用；Grid place-items:center；绝对定位+transform 适合浮层。说清场景比背方法重要。

## 4. 练习 4 题

1. 用 Grid 复刻本实验室侧栏+主区骨架，小屏（<640px）侧栏变顶部横滚导航。
2. 给订单卡片墙写 auto-fit/minmax，容器宽从 320 拉到 1200 记录列数变化并解释。
3. 故意制造层叠上下文盖住弹窗，再用 Teleport（Vue）/Portal（React）修复，写清原理。
4. 把一段 !important 堆叠的样式重构为单类选择器，specificity() 验证每条规则权重。
