<script setup lang="ts">
import { computed, ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import {
  EVENT_LABELS, SENIOR_THRESHOLD, allowedEvents, transition,
  type ApprovalEvent, type ApprovalState,
} from '@lab/lab-core'

/**
 * L3 状态机建模：审批流（Vue 版；React 版同机对照，迁移表共用 @lab/lab-core）。
 * UI 只渲染当前状态允许的事件；另留「非法操作」按钮演示建模层拦截。
 * 与五系统集团订货状态机同源——后端校验是防线，前端状态机是体验与一致性。
 */
const state = ref<ApprovalState>('DRAFT')
const amount = ref(5000)
const seniorApproved = ref(false)
const history = ref<string[]>(['初始状态 DRAFT'])
const lastReason = ref('')
const allowed = computed(() => allowedEvents(state.value))
const allEvents = Object.keys(EVENT_LABELS) as ApprovalEvent[]

function send(event: ApprovalEvent) {
  const r = transition(state.value, event, { amount: amount.value, seniorApproved: seniorApproved.value })
  lastReason.value = r.reason
  history.value = [r.ok ? r.reason : `✗ ${r.reason}`, ...history.value]
  if (r.ok) state.value = r.state
}
function reset() {
  state.value = 'DRAFT'
  history.value = ['初始状态 DRAFT']
  lastReason.value = ''
}
</script>

<template>
  <ChapterIntro title="L3 · 状态机建模复杂交互：审批流（Vue 版）" doc="docs/L3-05-状态机建模.md"
    :points="['迁移表 + 守卫：非法组合在建模层不存在，告别 boolean 地狱', 'UI 只渲染 allowedEvents，按钮显隐不再写一堆条件', '前端状态机管体验，后端状态机管防线——双层同构']" />

  <section class="card">
    <h3>审批流状态机</h3>
    <p>当前状态：<span class="badge" :class="`badge-${state === 'CANCELLED' ? 'REJECTED' : state}`">{{ state }}</span>
      <span class="muted">（DRAFT→SUBMITTED→APPROVED→DELIVERED / REJECTED→修改重提）</span></p>
    <div class="row">
      <label>金额 ¥<input v-model.number="amount" type="number" class="input" style="width:130px" /></label>
      <label class="switch"><input v-model="seniorApproved" type="checkbox" /> 上级已审批（金额 &gt; ¥{{ SENIOR_THRESHOLD.toLocaleString() }} 时必需）</label>
      <button class="btn" @click="reset">重置</button>
    </div>
    <h4>当前允许的事件（allowedEvents 渲染）</h4>
    <div class="row">
      <button v-for="e in allowed" :key="e" class="btn btn-primary" @click="send(e)">{{ EVENT_LABELS[e] }}（{{ e }}）</button>
      <span v-if="!allowed.length" class="muted">终态：无允许事件</span>
    </div>
    <h4>试试非法操作（建模层拦截）</h4>
    <div class="row">
      <button v-for="e in allEvents.filter((x) => !allowed.includes(x))" :key="e" class="btn btn-danger" @click="send(e)">{{ EVENT_LABELS[e] }}</button>
    </div>
    <p v-if="lastReason">{{ lastReason }}</p>
    <h4>迁移历史（审计日志）</h4>
    <pre>{{ history.join('\n') }}</pre>
  </section>
</template>
