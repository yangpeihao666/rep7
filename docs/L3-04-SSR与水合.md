# L3 · SSR 与水合：预渲染对照与不一致案例

> 演示页：Vue `apps/vue-lab/src/views/l3-ssr/` ｜ React `apps/react-lab/src/pages/l3-ssr/`（路由 `/l3-ssr`，双边同题对照）
> 核心逻辑：`shared/lab-core/`（`@lab/lab-core`，纯函数+单测，两边共用）

## 1. 原理

四种渲染策略：CSR（浏览器渲染，本实验室 SPA，首屏等 JS）、SSR（请求时服务端拼 HTML，首屏快+SEO，服务器有成本）、SSG（构建时预渲染，静态页最优）、ISR（增量静态再生，SSG 的保鲜版）。选型看数据变化频率×个性化×SEO：门店介绍 SSG、商品详情 SSR/ISR、登录后订单 CSR。Nuxt（Vue）/Next（React）是两边对应框架，后端类比就是 JSP/Thymeleaf 回到服务端拼页、再叠加客户端接管。

水合（hydration）：服务端 HTML 先到浏览器展示，客户端 JS 加载后「接管」已有 DOM 绑事件与状态，而不是重画。**水合不一致**是服务端 HTML 与客户端首次渲染对不上，框架只能丢弃重渲染（闪烁、性能白付、控制台报警）。元凶清单：渲染里用 Date.now/随机数、时区差异、window/localStorage 等仅浏览器 API、非法 HTML 嵌套（p 里套 div 被浏览器自动纠正）、用户代理差异分支。

修法：时间/随机类挂载后再渲染（onMounted/useEffect 后 setState）、服务端把值序列化进页面供客户端复用（__NEXT_DATA__ 同理）、仅客户端组件显式标记（client-only / dynamic ssr:false）但慎用（丢 SSR 收益）。流式 SSR（Suspense 分块）进一步压首字节到可交互时间。

## 2. 代码导读

- `shared/lab-core/src/ssr.ts` — renderOrdersHtml/findHydrationMismatch/renderingStrategy
- `apps/vue-lab/src/views/l3-ssr/L3Ssr.vue` — 预渲染对照 + mismatch 定位 + 选型器
- `apps/react-lab/src/pages/l3-ssr/index.tsx` — 同题对照，Next.js 语境

## 3. 面试 5 题

**Q1. SSR/SSG/CSR 怎么选？**
按变化频率、个性化、SEO：静态 SSG、常变+SEO 用 SSR/ISR、登录后应用 CSR。举门店页/商品页/订单页。

**Q2. 水合是什么？不一致怎么办？**
客户端接管服务端 DOM 绑事件；不一致源于时间/随机/浏览器 API/非法嵌套，修法挂载后渲染或序列化传值。

**Q3. SSR 的代价？**
服务器成本与复杂度、TTFB、缓存策略、仅浏览器 API 要隔离；收益是首屏与 SEO。

**Q4. 为什么 SPA 首屏慢？**
等 JS 下载执行才渲染；代码分割、预渲染、SSR、骨架屏、资源预加载组合拳。

**Q5. Nuxt/Next 解决什么？**
文件路由、SSR/SSG、数据获取与序列化、图片优化等全栈约定；本质是框架化的服务端渲染管线。

## 4. 练习 4 题

1. 给订单列表页写静态预渲染脚本：构建时生成 HTML，客户端水合接管，验证无 mismatch。
2. 故意制造三种 mismatch（时间、随机、非法嵌套），逐个记录报错与修法。
3. 为五系统门户各页面做渲染策略表（登录页/订单/报表/帮助文档）并说明理由。
4. 对比 CSR 与预渲染版首屏：Lighthouse 记录 LCP 差异。
