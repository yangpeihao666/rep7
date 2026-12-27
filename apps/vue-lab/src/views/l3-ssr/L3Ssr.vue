<script setup lang="ts">
import { computed, ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { findHydrationMismatch, renderOrdersHtml, renderingStrategy } from '@lab/lab-core'

/**
 * L3 SSR 与水合：静态预渲染对照 + 水合不一致案例。
 * 本实验室是纯 CSR（Vite SPA）；本页用字符串模拟服务端 HTML vs 客户端首次渲染，
 * 讲清 Nuxt/Next 在背后做的事，以及 mismatch 的典型成因与修法。
 */
const orders = [
  { store: '赤羽台门店', total: 12800, status: 'APPROVED' },
  { store: '王子门店', total: 8600, status: 'SUBMITTED' },
]
const useNow = ref(true) // 是否在渲染里用当前时间（mismatch 元凶）
const serverHtml = computed(() => renderOrdersHtml(orders, '2026-12-27 10:00:00（服务端）'))
const clientHtml = computed(() =>
  renderOrdersHtml(orders, useNow.value ? '2026-12-27 10:00:01（客户端）' : '2026-12-27 10:00:00（服务端）'))
const mismatch = computed(() => findHydrationMismatch(serverHtml.value, clientHtml.value))

const changes = ref(1)
const personalized = ref(false)
const seo = ref(true)
const strategy = computed(() =>
  renderingStrategy({ changesPerDay: changes.value, personalized: personalized.value, seoCritical: seo.value }))
</script>

<template>
  <ChapterIntro title="L3 · SSR 与水合：预渲染对照与不一致案例" doc="docs/L3-04-SSR与水合.md"
    :points="['SSR 首屏快+SEO 好，水合是客户端接管已有 DOM 绑事件', 'mismatch 元凶：时间/随机数/时区/仅浏览器 API/非法嵌套', 'SSG/SSR/CSR 按数据变化频率×个性化×SEO 选型，不是越新越好']" />

  <section class="card">
    <h3>① 服务端 HTML vs 客户端首次渲染</h3>
    <label class="switch"><input v-model="useNow" type="checkbox" /> 客户端渲染时用当前时间（制造不一致）</label>
    <div class="grid2" style="margin-top:12px">
      <div><p class="muted">服务端输出（预渲染，用户先看到这个）</p><pre>{{ serverHtml }}</pre></div>
      <div><p class="muted">客户端首次渲染（水合时与上面逐段比对）</p><pre>{{ clientHtml }}</pre></div>
    </div>
    <div v-if="mismatch.match" class="alert-ok">✅ 完全一致：水合成功，DOM 复用、只绑事件，用户无感。</div>
    <div v-else class="alert-error">
      ⛔ 水合不一致：第 {{ mismatch.index }} 字符起分叉。<br />
      服务端：<code>{{ mismatch.serverContext }}</code><br />
      客户端：<code>{{ mismatch.clientContext }}</code><br />
      后果：框架丢弃服务端 DOM 整棵重渲染（闪烁+性能白付），dev 模式控制台报警。修法：时间类内容挂载后再渲染（onMounted/useEffect），或服务端把值序列化传给客户端复用。
    </div>
  </section>

  <section class="card">
    <h3>② 渲染策略选型器</h3>
    <div class="row">
      <label>数据每天变化 {{ changes }} 次 <input v-model.number="changes" type="range" min="0" max="1000" step="10" /></label>
      <label class="switch"><input v-model="personalized" type="checkbox" /> 个性化（登录态相关）</label>
      <label class="switch"><input v-model="seo" type="checkbox" /> SEO 关键</label>
      <span class="badge badge-APPROVED">推荐：{{ strategy }}</span>
    </div>
    <p class="muted">例：门店介绍页=SSG；订单列表（个性化、无 SEO）=CSR 本实验室即是；商品详情（SEO+库存常变）=SSR/ISR。</p>
  </section>
</template>
