<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { fetchOrder, transitionOrder, type OrderAction } from '@lab/mock-api'
import StatusBadge from '@/components/StatusBadge.vue'

/**
 * 订单详情页：id 由路由 props: true 传入（字符串，URL 参数天然是字符串，
 * 用时转 Number 并校验）。组件不直接读 route，耦合低、可独立测试/复用。
 * ch05 新建订单成功后也跳到本页——同一详情页服务两个入口。
 */
const props = defineProps<{ id: string }>()

const router = useRouter()
const queryClient = useQueryClient()
const orderId = computed(() => Number(props.id))

const orderQuery = useQuery({
  queryKey: computed(() => ['order', orderId.value]),
  queryFn: () => fetchOrder(orderId.value),
  enabled: computed(() => Number.isInteger(orderId.value) && orderId.value > 0),
})

const actionError = ref('')
const transitionMutation = useMutation({
  mutationFn: (action: OrderAction) => transitionOrder(orderId.value, action),
  onSuccess: (updated) => {
    actionError.value = ''
    // 直接把服务端返回的新订单写进详情缓存（setQueryData），
    // 同时失效列表缓存——返回列表时看到的是新状态。
    queryClient.setQueryData(['order', orderId.value], updated)
    void queryClient.invalidateQueries({ queryKey: ['orders'] })
  },
  onError: (e) => { actionError.value = e instanceof Error ? e.message : String(e) },
})

const allowedActions = computed<{ action: OrderAction; label: string }[]>(() => {
  switch (orderQuery.data.value?.status) {
    case 'DRAFT': return [{ action: 'submit', label: '提交订单' }]
    case 'SUBMITTED': return [
      { action: 'approve', label: '批准' },
      { action: 'reject', label: '驳回' },
    ]
    case 'APPROVED': return [{ action: 'deliver', label: '确认配送' }]
    default: return []
  }
})
</script>

<template>
  <div class="card">
    <div class="row">
      <!-- router.back() 回到列表且恢复 query/滚动；直接打开详情链接时 back 可能出站，
           生产代码通常兜底跳列表，这里演示 back 的恢复效果 -->
      <button class="btn" @click="router.back()">← 返回列表</button>
      <h3 style="margin: 0">订单详情 #{{ id }}</h3>
    </div>

    <p v-if="orderQuery.isLoading.value" class="muted">加载中…</p>
    <div v-else-if="orderQuery.isError.value" class="alert-error" style="margin-top: 12px">
      加载失败：{{ orderQuery.error.value?.message }}
      <button class="btn" style="margin-left: 10px" @click="orderQuery.refetch()">重试</button>
    </div>
    <template v-else-if="orderQuery.data.value">
      <p style="margin-top: 14px">
        单号 <strong>{{ orderQuery.data.value.no }}</strong> ·
        {{ orderQuery.data.value.storeName }} ·
        <StatusBadge :status="orderQuery.data.value.status" />
      </p>
      <p class="muted">
        创建于 {{ new Date(orderQuery.data.value.createdAt).toLocaleString('zh-CN', { hour12: false }) }}
        <span v-if="orderQuery.data.value.remark">· 备注：{{ orderQuery.data.value.remark }}</span>
      </p>
      <table>
        <thead><tr><th>菜品</th><th>单价</th><th>数量</th><th>行金额</th></tr></thead>
        <tbody>
          <tr v-for="item in orderQuery.data.value.items" :key="item.dishId">
            <td>{{ item.name }}</td>
            <td>¥{{ item.price.toLocaleString('ja-JP') }}</td>
            <td>{{ item.qty }}</td>
            <td>¥{{ item.amount.toLocaleString('ja-JP') }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr><td colspan="3"><strong>合计</strong></td><td><strong>¥{{ orderQuery.data.value.total.toLocaleString('ja-JP') }}</strong></td></tr>
        </tfoot>
      </table>
      <div v-if="actionError" class="alert-error" style="margin-top: 12px">{{ actionError }}</div>
      <div class="row" style="margin-top: 14px">
        <button
          v-for="a in allowedActions" :key="a.action" class="btn btn-primary"
          :disabled="transitionMutation.isPending.value"
          @click="transitionMutation.mutate(a.action)"
        >
          {{ a.label }}
        </button>
        <span v-if="allowedActions.length === 0" class="muted">终态订单，无可用动作</span>
      </div>
    </template>
  </div>
</template>
