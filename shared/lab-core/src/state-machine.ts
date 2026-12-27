/**
 * L3 状态机建模复杂交互：审批流（与五系统集团订货状态机同源：草稿→提交→批准/驳回→配送）。
 * 后端类比：与 Java 枚举状态机 / Spring StateMachine 同构——合法迁移表 + 守卫条件 + 副作用分离。
 * 前端价值：杜绝 boolean 地狱（isLoading/isApproved/isRejected 互相矛盾的组合），
 * UI 只渲染「当前状态允许的事件」，非法操作在建模层就不存在。
 */

export type ApprovalState = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'DELIVERED' | 'CANCELLED'
export type ApprovalEvent = 'SUBMIT' | 'APPROVE' | 'REJECT' | 'DELIVER' | 'CANCEL' | 'REVISE'

export interface ApprovalContext {
  amount: number
  /** 大额订单需二级审批：金额超阈值时 APPROVE 被守卫拦截（演示 guard） */
  seniorApproved: boolean
}

export const SENIOR_THRESHOLD = 100_000

/** 合法迁移表：状态 -> 事件 -> 下一状态。表里没有的组合一律非法。 */
export const TRANSITIONS: Record<ApprovalState, Partial<Record<ApprovalEvent, ApprovalState>>> = {
  DRAFT: { SUBMIT: 'SUBMITTED', CANCEL: 'CANCELLED' },
  SUBMITTED: { APPROVE: 'APPROVED', REJECT: 'REJECTED', CANCEL: 'CANCELLED' },
  APPROVED: { DELIVER: 'DELIVERED' },
  REJECTED: { REVISE: 'DRAFT', CANCEL: 'CANCELLED' },
  DELIVERED: {},
  CANCELLED: {},
}

export const EVENT_LABELS: Record<ApprovalEvent, string> = {
  SUBMIT: '提交审批', APPROVE: '批准', REJECT: '驳回',
  DELIVER: '确认配送', CANCEL: '取消订单', REVISE: '修改重提',
}

/** 当前状态允许的事件（UI 据此渲染按钮，而不是每个按钮写一堆 v-if/条件）。 */
export function allowedEvents(state: ApprovalState): ApprovalEvent[] {
  return Object.keys(TRANSITIONS[state]) as ApprovalEvent[]
}

export interface TransitionResult {
  ok: boolean
  state: ApprovalState
  reason: string
}

/** 执行迁移：先查迁移表，再过守卫（guard）；非法或被守卫拦截时状态不变并说明原因。 */
export function transition(
  state: ApprovalState, event: ApprovalEvent, ctx: ApprovalContext,
): TransitionResult {
  const next = TRANSITIONS[state][event]
  if (!next) {
    return { ok: false, state, reason: `非法迁移：${state} 状态下不能执行 ${event}` }
  }
  if (event === 'APPROVE' && ctx.amount > SENIOR_THRESHOLD && !ctx.seniorApproved) {
    return {
      ok: false, state,
      reason: `守卫拦截：金额 ¥${ctx.amount.toLocaleString()} 超过 ¥${SENIOR_THRESHOLD.toLocaleString()}，需上级先审批`,
    }
  }
  if (event === 'SUBMIT' && ctx.amount <= 0) {
    return { ok: false, state, reason: '守卫拦截：金额为 0 的订单不能提交' }
  }
  return { ok: true, state: next, reason: `${state} --${event}--> ${next}` }
}

/** 带历史记录的审批机（演示页用）：每次迁移留痕，类比后端审计日志。 */
export class ApprovalMachine {
  state: ApprovalState = 'DRAFT'
  history: string[] = ['初始状态 DRAFT']
  constructor(public ctx: ApprovalContext) {}

  send(event: ApprovalEvent): TransitionResult {
    const r = transition(this.state, event, this.ctx)
    this.history.push(r.ok ? r.reason : `✗ ${r.reason}`)
    if (r.ok) this.state = r.state
    return r
  }

  reset(): void {
    this.state = 'DRAFT'
    this.history = ['初始状态 DRAFT']
  }
}
