<script setup lang="ts">
import { computed, ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { CLASSIC_SCRIPT, NESTED_SCRIPT, renderCost, simulateEventLoop } from '@lab/lab-core'

/**
 * L2 浏览器渲染管线与事件循环：可步进的任务队列动画。
 * 模拟器在 @lab/lab-core（纯函数、可单测），本页只负责步进播放与队列可视化。
 */
const scriptName = ref<'classic' | 'nested'>('classic')
const snapshots = computed(() => simulateEventLoop(scriptName.value === 'classic' ? CLASSIC_SCRIPT : NESTED_SCRIPT))
const step = ref(0)
const snap = computed(() => snapshots.value[Math.min(step.value, snapshots.value.length - 1)])
function reset(name: 'classic' | 'nested') { scriptName.value = name; step.value = 0 }

// 真实事件循环对照：用浏览器真的 setTimeout/Promise 跑一遍，验证模拟器
const realOutput = ref<string[]>([])
function runReal() {
  realOutput.value = []
  realOutput.value.push('A 同步')
  setTimeout(() => realOutput.value.push('B setTimeout(0)'), 0)
  Promise.resolve().then(() => realOutput.value.push('C Promise.then'))
  realOutput.value.push('D 同步')
}

const prop = ref('width')
const cost = computed(() => renderCost(prop.value))
const costText = {
  layout: '重排（Layout）：几何变了，后续绘制/合成全重做，最贵。批量读布局属性会强制同步重排（layout thrashing）。',
  paint: '重绘（Paint）：只重画像素，不重新布局。中等成本。',
  composite: '仅合成（Composite）：图层已画好，GPU 挪位置/改透明度。动画首选 transform/opacity。',
}
</script>

<template>
  <ChapterIntro title="L2 · 浏览器渲染管线与事件循环" doc="docs/L2-02-浏览器渲染与事件循环.md"
    :points="['同步 → 排空微任务 → rAF/渲染 → 一个宏任务 → 再排空微任务', 'Promise.then 是微任务，setTimeout 是宏任务——顺序题的全部秘密', '改 width 重排、改 color 重绘、改 transform 只合成']" />

  <section class="card">
    <h3>① 事件循环步进动画</h3>
    <div class="row">
      <button class="btn" :class="{ 'btn-primary': scriptName === 'classic' }" @click="reset('classic')">经典题 A/B/C/D</button>
      <button class="btn" :class="{ 'btn-primary': scriptName === 'nested' }" @click="reset('nested')">嵌套题（宏里排微）</button>
      <button class="btn" :disabled="step <= 0" @click="step--">← 上一步</button>
      <button class="btn btn-primary" :disabled="step >= snapshots.length - 1" @click="step++">下一步 →</button>
      <span class="muted">{{ step + 1 }} / {{ snapshots.length }}</span>
    </div>
    <p>本步执行：<strong>{{ snap.ran }}</strong> <span class="badge badge-SUBMITTED">{{ snap.kind }}</span></p>
    <div class="grid2">
      <div class="queue"><h4>微任务队列（Promise.then / queueMicrotask）</h4>
        <p v-if="!snap.microQueue.length" class="muted">（空）</p>
        <div v-for="t in snap.microQueue" :key="t" class="task micro">{{ t }}</div></div>
      <div class="queue"><h4>宏任务队列（setTimeout / 事件 / I/O）</h4>
        <p v-if="!snap.macroQueue.length" class="muted">（空）</p>
        <div v-for="t in snap.macroQueue" :key="t" class="task macro">{{ t }}</div></div>
    </div>
    <p class="muted">已输出顺序：{{ snap.output.join(' → ') || '（无）' }}</p>
    <div class="row">
      <button class="btn" @click="runReal">用真实浏览器跑经典题验证</button>
      <span>{{ realOutput.join(' → ') }}</span>
    </div>
  </section>

  <section class="card">
    <h3>② 渲染管线：改哪个属性最贵</h3>
    <p class="muted">管线：JS → 样式计算 → 布局 Layout（重排）→ 绘制 Paint（重绘）→ 合成 Composite。越靠前触发，后面全重做。</p>
    <div class="row">
      <select v-model="prop" class="input" aria-label="CSS 属性">
        <option>width</option><option>margin</option><option>color</option>
        <option>background</option><option>transform</option><option>opacity</option>
      </select>
      <span class="badge" :class="cost === 'layout' ? 'badge-REJECTED' : cost === 'paint' ? 'badge-SUBMITTED' : 'badge-APPROVED'">{{ cost }}</span>
    </div>
    <p>{{ costText[cost] }}</p>
    <p class="muted">实战纪律：动画用 transform/opacity；读写布局分离（先批量读 offsetHeight 再批量写）；长任务拆分（L3 性能剖析）。</p>
  </section>
</template>

<style scoped>
.queue { border: 1px solid var(--line); border-radius: 8px; padding: 10px 14px; }
.queue h4 { margin: 0 0 8px; font-size: 13px; color: var(--muted); }
.task { border-radius: 6px; padding: 6px 10px; margin-bottom: 6px; font-size: 14px; }
.task.micro { background: #e6f5ec; } .task.macro { background: #fff3d6; }
</style>
