<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { useAuthStore } from './stores/auth'

/**
 * 应用外壳：左侧章节导航 + 右侧 RouterView。
 * RouterView 是路由出口——当前 URL 匹配的章节组件渲染在这里，
 * 导航切换时只换这块，侧边栏不重渲染（SPA 的基本形态）。
 */
// 三层地图：L1 入门（九章）→ L2 进阶 → L3 深入/实战，与 docs/学习路线.md 一致
const groups = [
  { level: 'L1 入门', items: [
    { path: '/ch01-reactivity', label: '01 响应式原理' },
    { path: '/ch02-components', label: '02 组件通信' },
    { path: '/ch03-state', label: '03 状态管理' },
    { path: '/ch04-routing', label: '04 路由与 URL 状态' },
    { path: '/ch05-forms', label: '05 表单' },
    { path: '/ch06-performance', label: '06 性能优化' },
    { path: '/ch07-typescript', label: '07 TypeScript' },
    { path: '/ch08-testing', label: '08 测试' },
  ]},
  { level: 'L2 进阶', items: [
    { path: '/l2-css', label: 'CSS 布局专题' },
    { path: '/l2-browser', label: '渲染管线与事件循环' },
    { path: '/l2-a11y', label: '无障碍与受控组件' },
    { path: '/l2-security', label: '前端安全 XSS/CSRF' },
  ]},
  { level: 'L3 深入/实战', items: [
    { path: '/l3-mini-vue', label: '手写迷你 Vue' },
    { path: '/l3-mini-react', label: '迷你 React diff/Hooks' },
    { path: '/l3-perf', label: '性能剖析实测' },
    { path: '/l3-ssr', label: 'SSR 与水合' },
    { path: '/l3-state-machine', label: '状态机审批流' },
  ]},
]

const auth = useAuthStore()
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <h1>Vue 实验室</h1>
      <p class="sub">Vue 3.5 + TS · Java 后端视角深挖</p>
      <nav>
        <!-- RouterLink 自动给当前路由加 router-link-active 类，样式在 style.css -->
        <template v-for="g in groups" :key="g.level">
          <div class="nav-level">{{ g.level }}</div>
          <RouterLink v-for="c in g.items" :key="c.path" class="nav-item" :to="c.path">
            {{ c.label }}
          </RouterLink>
        </template>
      </nav>
      <div class="sidebar-foot">
        <!-- 登录态放 Pinia：侧边栏切换，ch04 守卫立刻感知（同一份状态） -->
        <div v-if="auth.isLoggedIn">已登录：{{ auth.user }}</div>
        <div v-else>未登录（ch04 管理页会被守卫拦截）</div>
        <button class="btn" style="margin-top: 8px" @click="auth.toggle()">
          {{ auth.isLoggedIn ? '退出登录' : '模拟登录' }}
        </button>
      </div>
    </aside>
    <main class="main">
      <!-- KeepAlive 缓存 ch04 列表组件：去详情再返回时筛选/滚动不丢；
           其余章节不缓存，每次进入都是全新状态（对比观察） -->
      <RouterView v-slot="{ Component }">
        <KeepAlive include="Ch04Routing">
          <component :is="Component" />
        </KeepAlive>
      </RouterView>
    </main>
  </div>
</template>
