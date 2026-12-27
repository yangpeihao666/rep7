import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

/**
 * 登录态 store —— Setup 写法（组合式）。
 * 类比 Java：一个应用级单例 Bean（@Component），持有会话状态，
 * 任何组件 inject（useAuthStore()）拿到的都是同一份。
 * 与 counter.ts 的 Options 写法对照：Setup 写法就是把 ref/computed/函数
 * 原样搬进 defineStore 的回调并 return 暴露出去，自由度更高、类型推导更好，
 * 是 Pinia 官方现在推荐的写法。
 */
export const useAuthStore = defineStore('auth', () => {
  // state：ref 即状态。注意在 store 里 ref 不需要 .value 暴露给组件，
  // Pinia 会自动解包（组件里 auth.user 直接是 string | null）。
  const user = ref<string | null>(null)

  // getter：computed 即派生状态，带缓存，依赖不变不重算。
  const isLoggedIn = computed(() => user.value !== null)

  // action：普通函数。真实项目这里会调登录接口、存 token；实验室只做本地切换。
  function login(name = '山下') {
    user.value = name
  }
  function logout() {
    user.value = null
  }
  function toggle() {
    if (isLoggedIn.value) logout()
    else login()
  }

  return { user, isLoggedIn, login, logout, toggle }
})
