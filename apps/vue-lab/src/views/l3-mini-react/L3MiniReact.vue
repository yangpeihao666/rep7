<script setup lang="ts">
import { ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { MiniHooks, diffKeyedList, type ListItem } from '@lab/lab-core'

/**
 * L3 迷你 React：VDOM keyed diff + Hooks 链表（实现在 @lab/lab-core）。
 * 在 Vue 版里讲 React 原理是刻意的：对照才看得出「依赖追踪 vs 快照重跑+diff」两条路线。
 */
const list = ref<ListItem[]>([
  { key: 'ord-1', text: '订单1 赤羽台' }, { key: 'ord-2', text: '订单2 王子' },
  { key: 'ord-3', text: '订单3 十条' }, { key: 'ord-4', text: '订单4 池袋' },
])
const ops = ref<string[]>([])
let seq = 5
function apply(next: ListItem[]) {
  ops.value = diffKeyedList(list.value, next).map((o) => o.detail)
  list.value = next
}
const shuffle = () => apply([...list.value].reverse())
const insertHead = () => apply([{ key: `ord-${seq}`, text: `订单${seq++} 新门店` }, ...list.value])
const removeMid = () => apply(list.value.filter((_, i) => i !== 1))
const rename = () => apply(list.value.map((it, i) => (i === 0 ? { ...it, text: it.text + '（改）' } : it)))

// Hooks 链表模拟：正常两轮渲染 + 条件跳过 Hook 的报错
const hookLog = ref<string[]>([])
function runHooks(broken: boolean) {
  const hooks = new MiniHooks()
  try {
    hooks.beginRender()
    const [, setCount] = hooks.useState(0)
    hooks.useEffect('订阅订单推送')
    hooks.endRender()
    setCount(3)
    hooks.beginRender()
    const [count] = hooks.useState(0)
    if (!broken) hooks.useEffect('订阅订单推送')
    hooks.endRender()
    hookLog.value = [`第二轮 count=${count}（槽位复用）`, ...hooks.snapshot()]
  } catch (e) {
    hookLog.value = [`⛔ ${(e as Error).message}`, ...hooks.snapshot()]
  }
}
</script>

<template>
  <ChapterIntro title="L3 · 迷你 React：VDOM diff 与 Hooks 链表" doc="docs/L3-02-迷你React.md"
    :points="['key 是身份：同 key 移动复用 DOM 与状态，新 key 插入、消失 key 删除', 'index 当 key：头部插入后全部错位，状态串行（L1 已复现）', 'Hooks 按调用顺序存链表槽位——没有名字，只有顺序']" />

  <section class="card">
    <h3>① Keyed 列表 diff</h3>
    <div class="row">
      <span v-for="it in list" :key="it.key" class="badge badge-APPROVED">{{ it.key }} {{ it.text }}</span>
    </div>
    <div class="row">
      <button class="btn" @click="shuffle">反转（移动）</button>
      <button class="btn" @click="insertHead">头部插入</button>
      <button class="btn" @click="removeMid">删第 2 项</button>
      <button class="btn" @click="rename">改首项文本（更新）</button>
    </div>
    <pre>{{ ops.length ? ops.join('\n') : '（操作后看 diff 操作清单）' }}</pre>
    <p class="muted">真实 React 用 lastPlacedIndex 启发式、Vue 用最长递增子序列求最少移动；教学版只讲清「按 key 认身份」。</p>
  </section>

  <section class="card">
    <h3>② Hooks 链表模拟</h3>
    <div class="row">
      <button class="btn btn-primary" @click="runHooks(false)">正常两轮渲染</button>
      <button class="btn btn-danger" @click="runHooks(true)">第二轮条件跳过 useEffect</button>
    </div>
    <pre>{{ hookLog.length ? hookLog.join('\n') : '（点按钮看链表槽位）' }}</pre>
    <p class="muted">这就是「Hook 不能写在条件/循环里」的机械原因：跳过一次，后面全部错位。Vue composable 靠响应式追踪、无此限制，但也要守「顶层调用」习惯。</p>
  </section>
</template>
