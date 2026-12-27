import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from './stores/auth'

/**
 * 路由表：每章一个懒加载路由。
 * component: () => import(...) 是代码分割——首屏只下当前章的 JS，
 * 其余章节点开时才加载（Vite 自动拆 chunk）。类比 Java 的按需加载类，
 * 避免把整个应用塞进一个大包。
 * meta 是路由自定义字段，守卫里读 meta.requiresAuth 决定是否拦截。
 */
const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/ch01-reactivity' },
  {
    path: '/ch01-reactivity', name: 'ch01',
    component: () => import('./views/ch01-reactivity/Ch01Reactivity.vue'),
    meta: { title: '01 响应式原理' },
  },
  {
    path: '/ch02-components', name: 'ch02',
    component: () => import('./views/ch02-components/Ch02Components.vue'),
    meta: { title: '02 组件通信' },
  },
  {
    path: '/ch03-state', name: 'ch03',
    component: () => import('./views/ch03-state/Ch03State.vue'),
    meta: { title: '03 状态管理' },
  },
  {
    path: '/ch04-routing', name: 'ch04',
    component: () => import('./views/ch04-routing/Ch04Routing.vue'),
    meta: { title: '04 路由与 URL 状态' },
  },
  {
    // 详情页：:id 是路径参数，props: true 把它作为 prop 传给组件，
    // 组件不直接读 route.params，耦合更低、更好测。
    path: '/ch04-routing/orders/:id', name: 'ch04-order-detail', props: true,
    component: () => import('./views/ch04-routing/OrderDetail.vue'),
    meta: { title: '订单详情' },
  },
  {
    // 守卫演示页：未登录访问会被 beforeEach 拦回 ch04 列表并带 denied 标记。
    path: '/ch04-routing/admin', name: 'ch04-admin',
    component: () => import('./views/ch04-routing/AdminPage.vue'),
    meta: { title: '管理页（需登录）', requiresAuth: true },
  },
  {
    path: '/ch05-forms', name: 'ch05',
    component: () => import('./views/ch05-forms/Ch05Forms.vue'),
    meta: { title: '05 表单' },
  },
  {
    path: '/ch06-performance', name: 'ch06',
    component: () => import('./views/ch06-performance/Ch06Performance.vue'),
    meta: { title: '06 性能优化' },
  },
  {
    path: '/ch07-typescript', name: 'ch07',
    component: () => import('./views/ch07-typescript/Ch07Typescript.vue'),
    meta: { title: '07 TypeScript' },
  },
  {
    path: '/ch08-testing', name: 'ch08',
    component: () => import('./views/ch08-testing/Ch08Testing.vue'),
    meta: { title: '08 测试' },
  },
  // ---- L2 进阶（框架无关基本功 + 组件设计/安全）----
  { path: '/l2-css', name: 'l2-css', component: () => import('./views/l2-css/L2Css.vue'), meta: { title: 'L2 CSS 布局' } },
  { path: '/l2-browser', name: 'l2-browser', component: () => import('./views/l2-browser/L2Browser.vue'), meta: { title: 'L2 渲染与事件循环' } },
  { path: '/l2-a11y', name: 'l2-a11y', component: () => import('./views/l2-a11y/L2A11y.vue'), meta: { title: 'L2 无障碍与受控组件' } },
  { path: '/l2-security', name: 'l2-security', component: () => import('./views/l2-security/L2Security.vue'), meta: { title: 'L2 前端安全' } },
  // ---- L3 深入/实战（手写原理 + 性能/SSR/状态机）----
  { path: '/l3-mini-vue', name: 'l3-mini-vue', component: () => import('./views/l3-mini-vue/L3MiniVue.vue'), meta: { title: 'L3 手写迷你 Vue' } },
  { path: '/l3-mini-react', name: 'l3-mini-react', component: () => import('./views/l3-mini-react/L3MiniReact.vue'), meta: { title: 'L3 迷你 React' } },
  { path: '/l3-perf', name: 'l3-perf', component: () => import('./views/l3-perf/L3Perf.vue'), meta: { title: 'L3 性能剖析' } },
  { path: '/l3-ssr', name: 'l3-ssr', component: () => import('./views/l3-ssr/L3Ssr.vue'), meta: { title: 'L3 SSR 与水合' } },
  { path: '/l3-state-machine', name: 'l3-state-machine', component: () => import('./views/l3-state-machine/L3StateMachine.vue'), meta: { title: 'L3 状态机审批流' } },
  // 兜底 404：pathMatch 通配符必须放最后。
  { path: '/:pathMatch(.*)*', redirect: '/ch01-reactivity' },
]

export const router = createRouter({
  // history 模式：URL 干净无 #，但部署时服务器需把未知路径回退到 index.html
  // （Vite dev server 自带此回退）。hash 模式则无需服务器配合但 URL 带 #。
  history: createWebHistory(),
  routes,
  // 返回列表时恢复滚动位置（浏览器前进/后退时 savedPosition 有值）。
  scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? { top: 0 },
})

/**
 * 全局前置守卫：每次导航前执行，类比 Spring 的 HandlerInterceptor / Filter。
 * 返回 false 取消导航；返回路由对象则重定向；不返回则放行。
 * 注意：前端守卫只是体验层拦截（防误入），真正权限校验必须在服务端——
 * 用户完全可以改本地状态绕过它，面试时要说清这条边界。
 */
router.beforeEach((to) => {
  if (to.meta.requiresAuth) {
    // 守卫执行时 Pinia 已在 main.ts 装配好，可以安全 useAuthStore()。
    const auth = useAuthStore()
    if (!auth.isLoggedIn) {
      return { name: 'ch04', query: { denied: 'admin', redirect: to.fullPath } }
    }
  }
  return true
})
