import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import App from './App.vue'
import { router } from './router'
import './style.css'

/**
 * 应用装配入口，类比 Spring Boot 的 main + @Configuration：
 * createApp 建应用实例，app.use(...) 依次装插件（依赖注入容器），
 * 最后 mount 把组件树挂到 index.html 的 #app 节点。
 * 装配顺序有讲究：Pinia 必须在 Router 之前——路由守卫里要 useAuthStore()，
 * 守卫在首次导航时执行，那时 Pinia 必须已经就绪。
 */
const app = createApp(App)

// 1) Pinia：客户端状态容器（登录态、计数器等本地状态）。
app.use(createPinia())

// 2) Vue Router：URL ↔ 组件映射 + 导航守卫。
app.use(router)

// 3) TanStack Vue Query：服务端状态缓存（订单列表等接口数据）。
//    staleTime 30s：30 秒内数据视为新鲜，切页回来直接用缓存不重发请求；
//    retry 1：失败自动重试 1 次（ch03 错误模拟可观察到重试行为）。
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
})
app.use(VueQueryPlugin, { queryClient })

app.mount('#app')
