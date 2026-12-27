<script setup lang="ts">
import { computed, reactive, ref, toRefs, watch } from 'vue'
import { DISHES } from '@lab/mock-api'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { useRenderCount } from '@/composables/useRenderCount'

/**
 * 第 01 章：响应式原理。
 *
 * 核心机制（面试必答）：Vue 3 用 ES6 Proxy 代理对象。
 * - 读（get 陷阱）：组件渲染 / computed 求值时读到某个属性，
 *   框架把「当前正在运行的副作用（effect）」登记为该属性的订阅者——这叫依赖收集（track）。
 * - 写（set 陷阱）：属性被改时，通知所有订阅者重新运行——这叫触发更新（trigger）。
 * 类比 Java：类似观察者模式 + AOP 拦截 getter/setter，但 Proxy 是语言级拦截，
 * 不需要像 Vue 2 的 Object.defineProperty 那样逐个属性劫持，
 * 因此新增属性、数组下标赋值、Map/Set 都能被追踪。
 * ref 则是把基本类型包进 { value } 对象再代理——基本类型没法被 Proxy，
 * 所以模板里自动解包、脚本里要写 .value。
 */

// --- ref：基本类型 / 单值 ---
const count = ref(0)
const keyword = ref('')
// 与筛选无关的状态，用来验证 computed 缓存（改它不应重算 filtered）。
const unrelated = ref(0)

// --- reactive：对象整体代理，深层嵌套也响应式 ---
const user = reactive({ name: '山下', profile: { role: 'Java 后端', years: 6 } })

// 坑：直接解构 reactive 会丢响应式（解出来的是普通值快照）。
// const { name } = user  // ← 这样 name 永远不变
// 正解：toRefs 把每个属性转成 ref 再解构，仍与源对象联动。
const { name: userName } = toRefs(user)

// --- computed：带缓存的派生值 ---
// 依赖（count）不变时多次访问只算一次；依赖变了才标记脏、下次访问重算（惰性）。
let doubleEvalCount = 0
const double = computed(() => {
  doubleEvalCount += 1
  return count.value * 2
})

let filterEvalCount = 0
const filteredDishes = computed(() => {
  filterEvalCount += 1
  const kw = keyword.value.trim()
  return kw ? DISHES.filter((d) => d.name.includes(kw)) : DISHES
})

// --- watch：显式监听变化做副作用（日志、发请求、写 localStorage）---
// 与 computed 的分工：computed 算「值」，watch 做「事」。
const watchLog = ref<string[]>([])
watch(count, (newVal, oldVal) => {
  watchLog.value = [`count: ${oldVal} → ${newVal}`, ...watchLog.value].slice(0, 5)
})
// 监听 reactive 的某个属性要用 getter 函数形式，否则拿到的是对象引用、感知不到字段变化。
watch(() => user.profile.years, (y) => {
  watchLog.value = [`years 变为 ${y}`, ...watchLog.value].slice(0, 5)
})

// 本组件渲染次数（旁路计数，不进响应式，见 useRenderCount 注释）。
const { el: renderEl } = useRenderCount()
</script>

<template>
  <ChapterIntro
    title="01 · 响应式原理"
    doc="docs/01-reactivity.md"
    :points="[
      'Proxy 依赖收集（track）与触发更新（trigger）：读时登记订阅者，写时通知重跑',
      'ref 包基本类型（脚本里 .value）、reactive 代理对象；解构 reactive 要用 toRefs',
      'computed 带缓存的派生值 vs watch 做副作用——算值与做事的分工',
      '观察渲染次数与 computed 求值次数，验证缓存是否生效',
    ]"
  />

  <div class="card">
    <h3>渲染观测</h3>
    <p>本组件已渲染 <strong ref="renderEl">1</strong> 次；double 已求值 {{ doubleEvalCount }} 次；筛选已求值 {{ filterEvalCount }} 次。</p>
    <p class="muted">点「无关状态 +1」：组件重渲染，但筛选 computed 依赖没变、求值次数不涨——这就是缓存。</p>
  </div>

  <div class="grid2">
    <div class="card">
      <h3>ref + computed + watch</h3>
      <p>count = {{ count }}，double（computed）= {{ double }}</p>
      <div class="row">
        <button class="btn btn-primary" @click="count++">count +1</button>
        <button class="btn" @click="count = 0">重置</button>
        <button class="btn" @click="unrelated++">无关状态 +1（{{ unrelated }}）</button>
      </div>
      <ul class="muted">
        <li v-for="line in watchLog" :key="line">{{ line }}</li>
      </ul>
    </div>

    <div class="card">
      <h3>reactive + toRefs</h3>
      <p>{{ userName }} · {{ user.profile.role }} · {{ user.profile.years }} 年经验</p>
      <div class="row">
        <input v-model="userName" class="input" aria-label="姓名" />
        <button class="btn" @click="user.profile.years++">经验 +1 年</button>
      </div>
      <p class="muted">改输入框即改 user.name：toRefs 解构出的 ref 与源对象双向联动；深层嵌套 profile.years 同样响应式（Proxy 递归代理）。</p>
    </div>
  </div>

  <div class="card">
    <h3>筛选演示（computed 派生列表）</h3>
    <input v-model="keyword" class="input" placeholder="按菜名筛选，如：饭 / 面 / 汤" style="width: 280px" />
    <table>
      <thead><tr><th>编码</th><th>菜名</th><th>单价</th><th>单位</th></tr></thead>
      <tbody>
        <tr v-for="dish in filteredDishes" :key="dish.id">
          <td>{{ dish.code }}</td><td>{{ dish.name }}</td><td>¥{{ dish.price }}</td><td>{{ dish.unit }}</td>
        </tr>
        <tr v-if="filteredDishes.length === 0"><td colspan="4" class="muted">无匹配菜品</td></tr>
      </tbody>
    </table>
  </div>
</template>
