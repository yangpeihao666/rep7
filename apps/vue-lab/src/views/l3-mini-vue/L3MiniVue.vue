<script setup lang="ts">
import { ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { dependencyGraph, diffVNode, effect, reactive, renderToHtml, type MiniVNode } from '@lab/lab-core'

/**
 * L3 手写迷你 Vue 响应式：effect/track/trigger + 迷你渲染器（实现在 @lab/lab-core）。
 * 本页用的是「手写版」reactive/effect，不是 Vue 官方的——改价/改量看 effect 日志与依赖图。
 */
const raw = { price: 1200, qty: 2, note: '赤羽台门店' }
const state = reactive(raw)
const log = ref<string[]>([])
const graph = ref(dependencyGraph(raw))
const total = ref(0)

// 两个 effect：一个读 price*qty，一个只读 note——改 note 不应触发 total
effect(() => {
  total.value = state.price * state.qty
  log.value = [`effect[total] 重跑：${state.price} × ${state.qty} = ${total.value}`, ...log.value].slice(0, 8)
  graph.value = dependencyGraph(raw)
}, 'total')
effect(() => {
  log.value = [`effect[note] 重跑：${state.note}`, ...log.value].slice(0, 8)
  graph.value = dependencyGraph(raw)
}, 'note')

// 迷你渲染器：VNode -> HTML + patch 操作清单
const vnode = (qty: number): MiniVNode => ({
  tag: 'div', props: { class: 'order' },
  children: [
    { tag: 'span', children: [`数量 ${qty}`] },
    { tag: 'strong', children: [`合计 ¥${(1200 * qty).toLocaleString()}`] },
  ],
})
const patchOps = ref<string[]>([])
function bumpQty(delta: number) {
  const before = vnode(state.qty)
  state.qty = Math.max(0, state.qty + delta)
  patchOps.value = diffVNode(before, vnode(state.qty))
}
</script>

<template>
  <ChapterIntro title="L3 · 手写迷你 Vue：响应式与渲染器" doc="docs/L3-01-手写迷你Vue.md"
    :points="['track 收集「谁读了这个属性」，trigger 只通知订阅者——属性级粒度', 'effect 重跑前退订旧依赖，分支切换不留僵尸订阅', '渲染器：VNode 描述 → patch 只改差异，不整棵重建']" />

  <section class="card">
    <h3>① 手写 reactive + effect（非 Vue 官方实现）</h3>
    <div class="row">
      <span>单价 ¥{{ state.price }} × 数量 {{ state.qty }} = <strong>¥{{ total.toLocaleString() }}</strong></span>
      <button class="btn" @click="state.price += 100">单价 +100</button>
      <button class="btn" @click="bumpQty(1)">数量 +1</button>
      <button class="btn" @click="bumpQty(-1)">数量 −1</button>
      <button class="btn" @click="state.note = state.note + '·'">改 note（只触发 note effect）</button>
    </div>
    <p class="muted">备注：{{ state.note }}</p>
    <h4>依赖收集图（属性 → 订阅者）</h4>
    <table>
      <thead><tr><th>属性</th><th>订阅的 effect</th></tr></thead>
      <tbody><tr v-for="g in graph" :key="g.key"><td><code>{{ g.key }}</code></td><td>{{ g.subscribers.join(', ') || '（无）' }}</td></tr></tbody>
    </table>
    <h4>effect 执行日志</h4>
    <pre>{{ log.join('\n') }}</pre>
  </section>

  <section class="card">
    <h3>② 迷你渲染器：VNode → HTML 与 patch 清单</h3>
    <pre>{{ renderToHtml(vnode(state.qty)) }}</pre>
    <p class="muted">上次数量变化的 patch 操作（真实 Vue 在这里直接改 DOM）：</p>
    <pre>{{ patchOps.length ? patchOps.join('\n') : '（点数量 +1 看 diff）' }}</pre>
  </section>
</template>
