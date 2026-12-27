/**
 * 兜底 mock：仅当 ../../shared/mock-api/src/index.ts 不存在时，
 * vite.config 的 alias 才会指向这里（并行开发时共享包未就绪也不阻塞本应用）。
 * 契约与共享包完全一致；共享包就绪后本文件不会被打包。
 * 正常情况下请不要在这里改业务逻辑——单一事实源在 shared/mock-api。
 */
export type OrderStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'DELIVERED'
export interface Store { id: number; code: string; name: string; region: string }
export interface Dish { id: number; code: string; name: string; price: number; unit: string }
export interface OrderItem { dishId: number; name: string; qty: number; price: number; amount: number }
export interface Order {
  id: number; no: string; storeId: number; storeName: string; status: OrderStatus
  total: number; createdAt: string; items: OrderItem[]; remark?: string
}
export interface FetchOrdersParams { keyword?: string; status?: OrderStatus; page: number; pageSize: number }
export interface FetchOrdersResult { list: Order[]; total: number }
export interface CreateOrderInput { storeId: number; items: { dishId: number; qty: number }[]; remark?: string }
export type OrderAction = 'submit' | 'approve' | 'reject' | 'deliver'
export interface MockConfig { delayMs?: number; failNext?: boolean }
export interface BigListItem { id: number; label: string; value: number }

export const STORES: Store[] = [
  { id: 1, code: 'AKB-01', name: '赤羽台店', region: '东京北区' },
  { id: 2, code: 'IKE-01', name: '池袋东口店', region: '东京丰岛区' },
]
export const DISHES: Dish[] = [
  { id: 1, code: 'D-001', name: '招牌牛肉饭套餐', price: 980, unit: '份' },
  { id: 2, code: 'D-002', name: '味噌拉面', price: 850, unit: '碗' },
  { id: 3, code: 'D-003', name: '唐扬鸡块（5个）', price: 620, unit: '份' },
]

let config: Required<MockConfig> = { delayMs: 300, failNext: false }
export function setMockConfig(next: MockConfig): void { config = { ...config, ...next } }

async function simulateNetwork(): Promise<void> {
  if (config.delayMs > 0) await new Promise<void>((r) => setTimeout(r, config.delayMs))
  if (config.failNext) { config.failNext = false; throw new Error('模拟网络失败：服务器开小差了（failNext）') }
}

const STATUSES: OrderStatus[] = ['DRAFT', 'SUBMITTED', 'APPROVED', 'DELIVERED', 'REJECTED']
const db: Order[] = Array.from({ length: 72 }, (_, i) => {
  const dish = DISHES[i % DISHES.length]
  const qty = (i % 20) + 1
  const store = STORES[i % STORES.length]
  return {
    id: i + 1,
    no: `ORD-20261101-${String(i + 1).padStart(4, '0')}`,
    storeId: store.id, storeName: store.name,
    status: STATUSES[i % STATUSES.length],
    total: qty * dish.price,
    createdAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(),
    items: [{ dishId: dish.id, name: dish.name, qty, price: dish.price, amount: qty * dish.price }],
  }
}).reverse()
let nextId = db.length + 1

export async function fetchOrders(params: FetchOrdersParams): Promise<FetchOrdersResult> {
  await simulateNetwork()
  const kw = params.keyword?.trim().toLowerCase()
  const filtered = db.filter((o) =>
    (!params.status || o.status === params.status) &&
    (!kw || o.no.toLowerCase().includes(kw) || o.storeName.toLowerCase().includes(kw)))
  const start = (params.page - 1) * params.pageSize
  return { list: structuredClone(filtered.slice(start, start + params.pageSize)), total: filtered.length }
}

export async function fetchOrder(id: number): Promise<Order> {
  await simulateNetwork()
  const order = db.find((o) => o.id === id)
  if (!order) throw new Error(`订单不存在：id=${id}`)
  return structuredClone(order)
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  await simulateNetwork()
  const store = STORES.find((s) => s.id === input.storeId)
  if (!store) throw new Error(`门店不存在：storeId=${input.storeId}`)
  if (!input.items.length) throw new Error('订单明细不能为空')
  const items = input.items.map(({ dishId, qty }) => {
    const dish = DISHES.find((d) => d.id === dishId)
    if (!dish) throw new Error(`菜品不存在：dishId=${dishId}`)
    if (!Number.isInteger(qty) || qty <= 0) throw new Error(`数量必须为正整数：qty=${qty}`)
    return { dishId, name: dish.name, qty, price: dish.price, amount: qty * dish.price }
  })
  const order: Order = {
    id: nextId, no: `ORD-20261227-${9000 + nextId}`, storeId: store.id, storeName: store.name,
    status: 'DRAFT', total: items.reduce((s, it) => s + it.amount, 0),
    createdAt: new Date().toISOString(), items, remark: input.remark,
  }
  nextId += 1
  db.unshift(order)
  return structuredClone(order)
}

const TRANSITIONS: Record<OrderAction, { from: OrderStatus; to: OrderStatus }> = {
  submit: { from: 'DRAFT', to: 'SUBMITTED' },
  approve: { from: 'SUBMITTED', to: 'APPROVED' },
  reject: { from: 'SUBMITTED', to: 'REJECTED' },
  deliver: { from: 'APPROVED', to: 'DELIVERED' },
}

export async function transitionOrder(id: number, action: OrderAction): Promise<Order> {
  await simulateNetwork()
  const order = db.find((o) => o.id === id)
  if (!order) throw new Error(`订单不存在：id=${id}`)
  const rule = TRANSITIONS[action]
  if (order.status !== rule.from) throw new Error(`非法状态迁移：${order.status} 不能执行 ${action}`)
  order.status = rule.to
  return structuredClone(order)
}

export async function fetchBigList(count: number): Promise<BigListItem[]> {
  await simulateNetwork()
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1, label: `第 ${i + 1} 行 · 门店订货明细`, value: (i * 7919) % 100000,
  }))
}
