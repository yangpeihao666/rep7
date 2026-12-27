<script setup lang="ts">
import { useRouter } from 'vue-router'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { useAuthStore } from '@/stores/auth'

/**
 * 守卫保护页：路由 meta.requiresAuth=true，未登录时 router.beforeEach
 * 会在进入前拦截并重定向回列表（见 router.ts）。
 * 注意边界：守卫只在导航时执行——在本页退出登录不会自动踢出，
 * 真实项目要在登出动作里主动跳转，且服务端接口必须独立验权。
 */
const auth = useAuthStore()
const router = useRouter()

function logoutAndLeave() {
  auth.logout()
  void router.push({ name: 'ch04' })
}
</script>

<template>
  <ChapterIntro
    title="管理页（守卫演示）"
    doc="docs/04-routing.md"
    :points="[
      '能看到本页说明已登录且通过了 beforeEach 守卫',
      '退出登录并离开后，再点「进入管理页」会被拦回列表并显示提示',
      '前端守卫是体验层拦截，权限的最终防线在服务端接口',
    ]"
  />
  <div class="card">
    <h3>欢迎，{{ auth.user }}</h3>
    <p class="muted">这里假装是只有登录用户能看的管理功能（审核队列、门店维护等）。</p>
    <div class="row">
      <button class="btn" @click="router.push({ name: 'ch04' })">返回订单列表</button>
      <button class="btn btn-danger" @click="logoutAndLeave">退出登录并离开</button>
    </div>
  </div>
</template>
