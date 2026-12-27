<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { createOrder, DISHES, STORES } from '@lab/mock-api'
import ChapterIntro from '@/components/ChapterIntro.vue'

/**
 * 第 05 章：表单——动态行项目、金额联动、校验、防重复提交。
 *
 * 表单状态用 reactive 一棵树管理（类比后端 DTO + Bean Validation）：
 * 前端校验是体验（即时反馈），服务端校验是防线（mock 里同样校验 qty/门店/菜品，
 * 价格由服务端查主数据计算，前端算的总额只是预览、不可信）。
 * 提交用 useMutation：isPending 期间禁用按钮防重复提交（连点两次只发一次），
 * 成功后失效订单列表缓存并跳详情页。
 */

interface FormRow {
  /** 行的稳定 key：增删行时靠它复用 DOM，避免输入框内容串行。 */
  key: number
  dishId: number
  qty: number
}

let rowSeq = 0
function newRow(dishId = DISHES[0].id, qty = 1): FormRow {
  rowSeq += 1
  return { key: rowSeq, dishId, qty }
}

const form = reactive({
  storeId: STORES[0].id,
  rows: [newRow()] as FormRow[],
  remark: '',
})

function addRow() { form.rows.push(newRow()) }
function removeRow(key: number) {
  form.rows = form.rows.filter((r) => r.key !== key)
}
function dishOf(dishId: number) { return DISHES.find((d) => d.id === dishId) }

// 金额联动：computed 派生，改任一行菜品/数量，总额自动重算（依赖收集的功劳）。
const rowAmounts = computed(() =>
  form.rows.map((r) => (dishOf(r.dishId)?.price ?? 0) * (Number.isFinite(r.qty) ? r.qty : 0)),
)
const total = computed(() => rowAmounts.value.reduce((s, n) => s + n, 0))
const totalQty = computed(() => form.rows.reduce((s, r) => s + (Number.isFinite(r.qty) ? r.qty : 0), 0))

// --- 校验：computed 产出错误表，模板按行展示；提交过一次后才全量标红 ---
const submitAttempted = ref(false)

const errors = computed(() => {
  const rowErrors = form.rows.map((r) => {
    if (!dishOf(r.dishId)) return '菜品不存在'
    if (!Number.isInteger(r.qty) || r.qty <= 0) return '数量必须为正整数'
    if (r.qty > 999) return '单行数量不能超过 999'
    return ''
  })
  const dishIds = form.rows.map((r) => r.dishId)
  const hasDuplicate = new Set(dishIds).size !== dishIds.length
  return {
    rows: rowErrors,
    form: form.rows.length === 0
      ? '至少添加一行明细'
      : hasDuplicate
        ? '同一菜品重复出现，请合并数量'
        : form.remark.length > 100
          ? '备注不能超过 100 字'
          : '',
  }
})
const isValid = computed(() => !errors.value.form && errors.value.rows.every((e) => !e))

const router = useRouter()
const queryClient = useQueryClient()
const submitError = ref('')

const createMutation = useMutation({
  mutationFn: () => createOrder({
    storeId: form.storeId,
    items: form.rows.map((r) => ({ dishId: r.dishId, qty: r.qty })),
    remark: form.remark.trim() || undefined,
  }),
  onSuccess: (order) => {
    submitError.value = ''
    // 新订单已落库：失效列表缓存（ch03/ch04 回去能看到），跳详情确认结果。
    void queryClient.invalidateQueries({ queryKey: ['orders'] })
    void router.push({ name: 'ch04-order-detail', params: { id: order.id } })
  },
  onError: (e) => { submitError.value = e instanceof Error ? e.message : String(e) },
})

function onSubmit() {
  submitAttempted.value = true
  // 双重防线：校验不过不发请求；pending 中不重复发（按钮 disabled 之外再挡一层）。
  if (!isValid.value || createMutation.isPending.value) return
  createMutation.mutate()
}
</script>

<template>
  <ChapterIntro
    title="05 · 表单（新建订货单）"
    doc="docs/05-forms.md"
    :points="[
      '动态行项目增删（稳定 key 防串行）、金额 computed 联动',
      '前端校验即时反馈，服务端校验兜底；价格服务端计算，前端总额仅预览',
      'useMutation.isPending 禁用提交按钮防重复提交，成功跳订单详情',
    ]"
  />

  <form class="card" @submit.prevent="onSubmit">
    <label class="field">
      订货门店
      <select v-model.number="form.storeId" class="input" style="width: 260px">
        <option v-for="s in STORES" :key="s.id" :value="s.id">{{ s.code }} · {{ s.name }}（{{ s.region }}）</option>
      </select>
    </label>

    <table>
      <thead><tr><th>菜品</th><th>单价</th><th>数量</th><th>行金额</th><th></th></tr></thead>
      <tbody>
        <tr v-for="(row, i) in form.rows" :key="row.key">
          <td>
            <select v-model.number="row.dishId" class="input" aria-label="菜品">
              <option v-for="d in DISHES" :key="d.id" :value="d.id">{{ d.name }}</option>
            </select>
          </td>
          <td>¥{{ dishOf(row.dishId)?.price.toLocaleString('ja-JP') }}/{{ dishOf(row.dishId)?.unit }}</td>
          <td>
            <input v-model.number="row.qty" type="number" min="1" max="999" class="input" style="width: 90px" aria-label="数量" />
            <div v-if="submitAttempted && errors.rows[i]" class="error" style="color: var(--danger); font-size: 12px">
              {{ errors.rows[i] }}
            </div>
          </td>
          <td>¥{{ rowAmounts[i].toLocaleString('ja-JP') }}</td>
          <td><button type="button" class="btn btn-danger" @click="removeRow(row.key)">删除</button></td>
        </tr>
        <tr v-if="form.rows.length === 0"><td colspan="5" class="muted">暂无明细，点击下方添加</td></tr>
      </tbody>
    </table>

    <div class="row" style="margin-top: 12px">
      <button type="button" class="btn" @click="addRow">+ 添加一行</button>
      <span class="spacer" />
      <span>共 {{ totalQty }} 件 · 预览总额 <strong>¥{{ total.toLocaleString('ja-JP') }}</strong></span>
    </div>

    <label class="field" style="margin-top: 14px">
      备注（可选，≤100 字）
      <textarea v-model="form.remark" class="input" rows="2" placeholder="如：周末客流大，请提前备货" />
    </label>

    <div v-if="submitAttempted && errors.form" class="alert-error">{{ errors.form }}</div>
    <div v-if="submitError" class="alert-error">提交失败：{{ submitError }}</div>

    <div class="row">
      <button type="submit" class="btn btn-primary" :disabled="createMutation.isPending.value">
        {{ createMutation.isPending.value ? '提交中…（防重复）' : '创建订单（草稿）' }}
      </button>
      <span class="muted">创建后状态为草稿，跳详情页可继续提交/批准/配送。</span>
    </div>
  </form>
</template>
