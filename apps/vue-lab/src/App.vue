<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { useAuthStore } from './stores/auth'

/**
 * 应用外壳：左侧章节导航 + 右侧 RouterView。
 * RouterView 是路由出口——当前 URL 匹配的章节组件渲染在这里，
 * 导航切换时只换这块，侧边栏不重渲染（SPA 的基本形态）。
 */
const chapters = [
  { path: '/ch01-reactivity', label: '01 响应式原理' },
  { path: '/ch02-components', label: '02 组件通信' },
  { path: '/ch03-state', label: '03 状态管理' },
  { path: '/ch04-routing', label: '04 路由与 URL 状态' },
  { path: '/ch05-forms', label: '05 表单' },
  { path: '/ch06-performance', label: '06 性能优化' },
  { path: '/ch07-typescript', label: '07 TypeScript' },
  { path: '/ch08-testing', label: '08 测试' },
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
        <RouterLink v-for="c in chapters" :key="c.path" class="nav-item" :to="c.path">
          {{ c.label }}
        </RouterLink>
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
