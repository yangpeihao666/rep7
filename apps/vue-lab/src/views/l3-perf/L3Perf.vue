<script setup lang="ts">
import { computed, ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { runChunked, shouldLazyLoad, splitSaving, variableWindow } from '@lab/lab-core'

/**
 * L3 性能剖析：长任务拆分实测、变高虚拟列表、图片懒加载、代码分割估算。
 * 先测量后优化：本页每个演示都给出实测数字，而不是口号。
 */
const N = 2_000_000
const perfLog = ref<string[]>([])
const busy = ref(false)
function heavy(i: number) { return Math.sqrt(i) * Math.sin(i) }
async function runBlocking() {
  busy.value = true
  await new Promise((r) => setTimeout(r, 30)) // 先让按钮状态画出来
  const t0 = performance.now()
  let sum = 0
  for (let i = 0; i < N; i++) sum += heavy(i)
  perfLog.value = [`❌ 一次跑完 ${N.toLocaleString()} 次：主线程独占 ${(performance.now() - t0).toFixed(0)}ms（期间点击/滚动无响应）sum=${sum.toFixed(0)}`, ...perfLog.value]
  busy.value = false
}
async function runSliced() {
  busy.value = true
  const items = Array.from({ length: N }, (_, i) => i)
  let sum = 0
  const r = await runChunked(items, 100_000, (i) => { sum += heavy(i) })
  perfLog.value = [`✅ 拆 ${r.chunks} 片：总 ${r.totalMs.toFixed(0)}ms，单片最长 ${r.maxChunkMs.toFixed(1)}ms，片间让出主线程 sum=${sum.toFixed(0)}`, ...perfLog.value]
  busy.value = false
}

// 变高虚拟列表：行高 28~64 不等，前缀和+二分定位窗口
const heights = Array.from({ length: 5000 }, (_, i) => 28 + (i * 7) % 37)
const scrollTop = ref(0)
const win = computed(() => variableWindow(heights, scrollTop.value, 320, 3))
const visibleRows = computed(() =>
  Array.from({ length: win.value.end - win.value.start }, (_, k) => win.value.start + k))

// 图片懒加载：滚动到预加载边距内才「加载」（用色块模拟图片）
const imgScroll = ref(0)
const images = Array.from({ length: 12 }, (_, i) => ({ id: i, top: i * 160 }))
const loaded = computed(() => images.map((im) => shouldLazyLoad(im.top, imgScroll.value, 320, 200)))

const saving = splitSaving([
  { name: 'shared（框架+公共）', kb: 140, route: 'shared' },
  { name: '订单列表', kb: 45, route: 'orders' },
  { name: '审批', kb: 60, route: 'approval' },
  { name: '报表（含图表库）', kb: 380, route: 'report' },
  { name: '管理后台', kb: 120, route: 'admin' },
], 'orders')
</script>

<template>
  <ChapterIntro title="L3 · 性能剖析：长任务 / 虚拟列表进阶 / 懒加载 / 代码分割" doc="docs/L3-03-性能剖析.md"
    :points="['长任务 >50ms 就伤 INP：拆片 + 让出主线程，或搬去 Web Worker', '变高虚拟列表：前缀和 + 二分查找窗口，DOM 永远只有可视区', '代码分割：首屏只下当前路由 chunk，图表库这种大块按需加载']" />

  <section class="card">
    <h3>① 长任务拆分实测（跑的时候试着滚动/点按钮）</h3>
    <div class="row">
      <button class="btn btn-danger" :disabled="busy" @click="runBlocking">一次跑完（阻塞）</button>
      <button class="btn btn-primary" :disabled="busy" @click="runSliced">分片跑（让出主线程）</button>
    </div>
    <pre>{{ perfLog.length ? perfLog.join('\n') : '（实测结果会出现在这里）' }}</pre>
  </section>

  <section class="card">
    <h3>② 变高虚拟列表（5000 行，实际渲染 {{ visibleRows.length }} 行）</h3>
    <div class="virtual-viewport" style="height:320px" @scroll="(e) => (scrollTop = (e.target as HTMLElement).scrollTop)">
      <div :style="{ height: win.totalHeight + 'px', position: 'relative' }">
        <div v-for="i in visibleRows" :key="i" class="virtual-row"
          :style="{ top: (win.offsetTop + heights.slice(win.start, i).reduce((s, h) => s + h, 0)) + 'px', height: heights[i] + 'px' }">
          <span>订单行 {{ i + 1 }}</span><span class="muted">行高 {{ heights[i] }}px</span>
        </div>
      </div>
    </div>
    <p class="muted">定高版在 L1 ch06；变高版靠前缀和数组 + 二分查找，生产可用 TanStack Virtual，原理就是这个。</p>
  </section>

  <section class="card">
    <h3>③ 图片懒加载（滚动容器，进入预加载区才加载）</h3>
    <div class="img-box" @scroll="(e) => (imgScroll = (e.target as HTMLElement).scrollTop)">
      <div v-for="im in images" :key="im.id" class="img-slot" :class="{ on: loaded[im.id] }">
        {{ loaded[im.id] ? `🖼 图片 ${im.id + 1} 已加载` : `图片 ${im.id + 1} 未加载（loading="lazy" / IntersectionObserver）` }}
      </div>
    </div>
  </section>

  <section class="card">
    <h3>④ 代码分割收益估算（首屏=订单列表）</h3>
    <p>首屏下载 <strong>{{ saving.upfrontKb }}KB</strong>，延后 <strong>{{ saving.deferredKb }}KB</strong>，省 <strong>{{ saving.savingPct }}%</strong>。
      本实验室每章路由懒加载就是这个机制——看 build 输出的 chunk 列表验证。</p>
  </section>
</template>

<style scoped>
.img-box { height: 320px; overflow-y: auto; border: 1px solid var(--line); border-radius: 8px; }
.img-slot { height: 160px; display: flex; align-items: center; justify-content: center; color: var(--muted); border-bottom: 1px solid #f0f2f5; background: #fafbfc; }
.img-slot.on { background: #e6f5ec; color: #1c6b47; }
</style>
