<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { ariaIds, checkAriaRefs, clampControlled, nextFocusIndex } from '@lab/lab-core'

/**
 * L2 组件设计：无障碍（aria/键盘导航）+ 受控组件设计模式。
 * 键盘模式用 roving tabindex：组内只有一个 tabindex=0，方向键移动焦点——
 * tablist/toolbar/radio 的 WAI-ARIA 标准做法，Tab 键只进出整组一次。
 */
const tabs = ['订单列表', '审批', '配送', '报表']
const active = ref(0)
const tabRefs = ref<HTMLButtonElement[]>([])
async function onTabKey(e: KeyboardEvent) {
  const next = nextFocusIndex(active.value, e.key, tabs.length)
  if (next !== active.value) {
    e.preventDefault()
    active.value = next
    await nextTick()
    tabRefs.value[next]?.focus()
  }
}

// aria-live：异步结果要「播报」给读屏，而不是只变颜色
const liveMsg = ref('')
function approve() { liveMsg.value = `订单已批准（${new Date().toLocaleTimeString()}）` }

// 受控组件：父持有权威值，子只上报意图；父可钳制/拒绝（金额服务端算价的同构思想）
const qty = ref(10)
const qtyMsg = ref('')
function onQtyInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  const next = clampControlled(raw, 0, 100, qty.value)
  qtyMsg.value = String(next) !== raw ? `父组件修正：${raw} → ${next}（上限 100）` : ''
  qty.value = next
  ;(e.target as HTMLInputElement).value = String(next)
}

const ids = ariaIds('qty')
const missingRefs = computed(() => checkAriaRefs(`${ids.hint} ${ids.error}`, [ids.hint]))
</script>

<template>
  <ChapterIntro title="L2 · 组件设计：无障碍与受控组件" doc="docs/L2-03-组件设计与无障碍.md"
    :points="['先用原生语义元素（button/nav/label），aria 是补丁不是地基', '复合控件键盘模式：roving tabindex + 方向键 + Home/End', '受控组件 = 父持有权威状态，子只发意图——可校验、可拒绝']" />

  <section class="card">
    <h3>① Tablist 键盘导航（点中任一页签后用 ← → / Home / End）</h3>
    <div role="tablist" aria-label="订单视图" class="tablist">
      <button v-for="(t, i) in tabs" :key="t" ref="tabRefs" role="tab"
        :aria-selected="active === i" :tabindex="active === i ? 0 : -1"
        class="tab" :class="{ on: active === i }"
        @click="active = i" @keydown="onTabKey">{{ t }}</button>
    </div>
    <div role="tabpanel" class="muted" style="margin-top:10px">当前面板：{{ tabs[active] }}（Tab 键进出整组一次，组内靠方向键——这就是 roving tabindex）</div>
  </section>

  <section class="card">
    <h3>② aria-live 播报异步结果</h3>
    <button class="btn btn-primary" @click="approve">批准订单</button>
    <p aria-live="polite" class="muted">{{ liveMsg || '（批准后此处文字会被读屏播报，视觉上也可见）' }}</p>
  </section>

  <section class="card">
    <h3>③ 受控输入：父组件钳制（试着输入 999 或 abc）</h3>
    <label :id="ids.label" :for="ids.input">订货数量（0–100）</label>
    <div class="row" style="margin-top:6px">
      <input :id="ids.input" class="input" :value="qty" :aria-describedby="ids.hint"
        inputmode="numeric" @change="onQtyInput" />
      <span>父组件权威值：<strong>{{ qty }}</strong></span>
    </div>
    <p :id="ids.hint" class="muted">提示：超过 100 会被父组件修正。{{ qtyMsg }}</p>
    <p class="muted">aria 引用自检：describedby 指向不存在的 id 时读屏静默跳过——本页故意漏一个演示：缺失 {{ missingRefs.join(', ') || '无' }}（真实组件应由单测 checkAriaRefs 守住）。</p>
  </section>
</template>

<style scoped>
.tablist { display: flex; gap: 6px; }
.tab { border: 1px solid var(--line); background: #fff; border-radius: 8px 8px 0 0; padding: 8px 16px; cursor: pointer; }
.tab.on { background: var(--accent); color: #fff; border-color: var(--accent); }
.tab:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
</style>
