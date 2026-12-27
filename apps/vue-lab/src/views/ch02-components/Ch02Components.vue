<script setup lang="ts">
import { computed, ref } from 'vue'
import { DISHES, type Order } from '@lab/mock-api'
import ChapterIntro from '@/components/ChapterIntro.vue'
import Modal from '@/components/Modal.vue'
import { useDebounce } from '@/composables/useDebounce'
import { usePagination } from '@/composables/usePagination'
import CounterButton from './CounterButton.vue'
import SearchBox from './SearchBox.vue'
import SlotCard from './SlotCard.vue'
import UncontrolledInput from './UncontrolledInput.vue'

/**
 * 第 02 章：组件通信与组合式函数。
 * props 下行、emit 上行、slots 填内容、v-model 双向绑定——四件套覆盖绝大多数场景；
 * 跨层级共享状态才轮到 Pinia（ch03），不要一上来就全局状态。
 */

// props/emit：状态在父组件，子组件只上报事件。
const clicks = ref(0)
function onIncrement(step: number) { clicks.value += step }

// 受控搜索框 + 防抖 composable：输入实时在父组件手里，防抖后才触发筛选。
const keyword = ref('')
const debouncedKeyword = useDebounce(keyword, 300)
const filtered = computed(() => {
  const kw = debouncedKeyword.value.trim()
  return kw ? DISHES.filter((d) => d.name.includes(kw)) : DISHES
})

// 非受控输入：只收最终提交结果。
const submittedNotes = ref<string[]>([])

// 分页 composable 复用：对菜品列表分页（真实列表在 ch03/ch04 对订单分页）。
const pagination = usePagination({ pageSize: 4 })
pagination.setTotal(DISHES.length)
const pageDishes = computed(() => {
  const start = (pagination.page.value - 1) * pagination.pageSize.value
  return DISHES.slice(start, start + pagination.pageSize.value)
})

// Modal + slots：open 状态在父组件（受控），内容由插槽填。
const modalOpen = ref(false)
const lastSelected = ref<Order | null>(null)
</script>

<template>
  <ChapterIntro
    title="02 · 组件通信"
    doc="docs/02-components.md"
    :points="[
      'props 下行（只读）、emit 上行（事件）、slots 填内容、v-model 双向绑定',
      '受控组件父组件实时持有值；非受控组件只在提交时上报结果',
      'composables 抽可复用的有状态逻辑：useDebounce 防抖、usePagination 分页',
      'Modal 演示默认/具名插槽与 Teleport，open 状态归父组件',
    ]"
  />

  <div class="grid2">
    <div class="card">
      <h3>props / emit</h3>
      <CounterButton label="点击计数" :count="clicks" @increment="onIncrement" />
      <p class="muted">父组件持有 clicks={{ clicks }}，子组件点一次 emit 一次，父组件决定怎么加。</p>
    </div>

    <div class="card">
      <h3>受控 vs 非受控</h3>
      <p class="muted">受控（v-model，父组件实时可见，防抖 300ms 后筛选）：当前值「{{ keyword }}」</p>
      <SearchBox v-model="keyword" placeholder="按菜名筛选（受控）" />
      <p class="muted" style="margin-top: 12px">非受控（内部草稿，提交才上报）：</p>
      <UncontrolledInput @submit="(v) => submittedNotes.unshift(v)" />
      <ul class="muted"><li v-for="(n, i) in submittedNotes" :key="i">{{ n }}</li></ul>
    </div>
  </div>

  <div class="card">
    <h3>筛选结果（{{ filtered.length }} 道菜）</h3>
    <p>{{ filtered.map((d) => d.name).join('、') || '无匹配' }}</p>
  </div>

  <SlotCard title="slots 演示（默认 / 具名 / 作用域插槽）">
    <template #header><span class="badge badge-APPROVED">header 插槽</span></template>
    <template #default="{ expanded }">
      <p>正文由父组件填入；作用域插槽把子组件的 expanded={{ expanded }} 传回来。</p>
      <div class="row">
        <button class="btn btn-primary" @click="modalOpen = true">打开 Modal</button>
        <span v-if="lastSelected" class="muted">上次选中订单：{{ lastSelected.no }}</span>
      </div>
    </template>
    <template #footer><span class="muted">footer 插槽：放操作按钮或备注</span></template>
  </SlotCard>

  <div class="card">
    <h3>usePagination 分页菜品</h3>
    <ul>
      <li v-for="d in pageDishes" :key="d.id">{{ d.code }} {{ d.name }} ¥{{ d.price }}/{{ d.unit }}</li>
    </ul>
    <div class="row">
      <button class="btn" :disabled="!pagination.hasPrev.value" @click="pagination.prev()">上一页</button>
      <span>第 {{ pagination.page.value }} / {{ pagination.totalPages.value }} 页（共 {{ pagination.total.value }} 条）</span>
      <button class="btn" :disabled="!pagination.hasNext.value" @click="pagination.next()">下一页</button>
    </div>
  </div>

  <Modal :open="modalOpen" title="Modal 演示" @close="modalOpen = false">
    <p>这段内容通过默认插槽填入；点遮罩、按 Esc、点 × 都能关闭（emit close）。</p>
    <template #footer>
      <button class="btn" @click="modalOpen = false">取消</button>
      <button class="btn btn-primary" @click="modalOpen = false">确定</button>
    </template>
  </Modal>
</template>
