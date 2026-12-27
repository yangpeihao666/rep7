/**
 * @lab/mock-api —— Vue 实验室与 React 实验室共用的同一数据源。
 *
 * 为什么共用一份？
 * 对比学习最怕变量不控制：Vue 端用一份数据、React 端用另一份，
 * 列表快慢、分页行为、错误处理一有差异，就分不清是框架差异还是数据差异。
 * 因此本包是「单一事实源」：两边 import 同一个 @lab/mock-api，
 * 同样的门店/菜品/订单、同样的延迟与失败模拟、同样的状态机校验。
 * 差异只来自框架本身——这正是本实验室保证对比公平的核心设计。
 *
 * 类比 Java 后端：这相当于把 Controller 背后的 Service + 内存 DB 抽成一个
 * 共享模块，两个前端（两个「客户端」）调同一套接口契约。
 * 纯 TypeScript、无框架依赖：不 import vue / react，保证两边都能用，
 * 也保证这里学到的异步/状态机逻辑与框架无关、可迁移。
 *
 * 注意：数据保存在模块级变量里（内存态）。刷新页面即重置，
 * createOrder / transitionOrder 的修改只在当前页面会话内有效。
 * 这与真实后端的区别要在面试时说清：真实场景服务端才是权威，
 * 前端缓存（TanStack Query / Pinia 等）只是副本，需要失效与同步策略。
 */

// ---------------------------------------------------------------------------
// 类型定义（两边共用的接口契约，相当于后端 DTO / VO）
// ---------------------------------------------------------------------------

/** 订单状态：草稿 → 已提交 → 已批准 → 已配送；已提交也可被驳回。 */
export type OrderStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'DELIVERED'

/** 门店（订货方）。region 用于列表筛选/分组练习。 */
export interface Store {
  id: number
  code: string
  name: string
  region: string
}

/** 菜品/商品主数据。price 单位：日元（整数，避免浮点金额问题）。 */
export interface Dish {
  id: number
  code: string
  name: string
  price: number
  unit: string
}

/** 订单明细行。name/price 是下单时快照——主数据改价不应改写历史订单。 */
export interface OrderItem {
  dishId: number
  name: string
  qty: number
  price: number
  /** 行金额 = qty * price，由服务端（本模块）计算，不信任前端传入。 */
  amount: number
}

export interface Order {
  id: number
  /** 业务单号，如 ORD-20261201-0001，服务端生成，前端只展示。 */
  no: string
  storeId: number
  storeName: string
  status: OrderStatus
  /** 订单总额 = 明细 amount 之和，服务端计算。 */
  total: number
  /** ISO 8601 字符串，如 2026-12-01T09:30:00.000Z。 */
  createdAt: string
  items: OrderItem[]
  remark?: string
}

/** fetchOrders 入参：keyword 匹配单号/门店名，status 精确筛选，page 从 1 开始。 */
export interface FetchOrdersParams {
  keyword?: string
  status?: OrderStatus
  page: number
  pageSize: number
}

export interface FetchOrdersResult {
  list: Order[]
  total: number
}

/** createOrder 入参：只传 dishId + qty，价格一律服务端查主数据计算。 */
export interface CreateOrderInput {
  storeId: number
  items: { dishId: number; qty: number }[]
  remark?: string
}

export type OrderAction = 'submit' | 'approve' | 'reject' | 'deliver'

export interface MockConfig {
  /** 每次请求的人为延迟（毫秒），默认 300。设 0 可测「无延迟」渲染，设大可测 loading 骨架屏。 */
  delayMs?: number
  /** 为 true 时下一次请求抛错（且自动复位），用于测错误态/重试。 */
  failNext?: boolean
}

export interface BigListItem {
  id: number
  label: string
  value: number
}

// ---------------------------------------------------------------------------
// 静态主数据
// ---------------------------------------------------------------------------

export const STORES: Store[] = [
  { id: 1, code: 'AKB-01', name: '赤羽台店', region: '东京北区' },
  { id: 2, code: 'IKE-01', name: '池袋东口店', region: '东京丰岛区' },
  { id: 3, code: 'SHJ-01', name: '新宿西口店', region: '东京新宿区' },
  { id: 4, code: 'UEN-01', name: '上野御徒町店', region: '东京台东区' },
  { id: 5, code: 'YOK-01', name: '横滨站前店', region: '神奈川横滨市' },
  { id: 6, code: 'CHB-01', name: '千叶中央店', region: '千叶县千叶市' },
]

export const DISHES: Dish[] = [
  { id: 1, code: 'D-001', name: '招牌牛肉饭套餐', price: 980, unit: '份' },
  { id: 2, code: 'D-002', name: '味噌拉面', price: 850, unit: '碗' },
  { id: 3, code: 'D-003', name: '唐扬鸡块（5个）', price: 620, unit: '份' },
  { id: 4, code: 'D-004', name: '生姜烧肉定食', price: 1050, unit: '份' },
  { id: 5, code: 'D-005', name: '蔬菜沙拉', price: 380, unit: '份' },
  { id: 6, code: 'D-006', name: '味噌汤', price: 180, unit: '碗' },
  { id: 7, code: 'D-007', name: '白米饭（大盛）', price: 250, unit: '碗' },
  { id: 8, code: 'D-008', name: '煎饺（6个）', price: 450, unit: '份' },
  { id: 9, code: 'D-009', name: '乌龙茶 500ml', price: 150, unit: '瓶' },
  { id: 10, code: 'D-010', name: '布丁甜点', price: 320, unit: '个' },
]

// ---------------------------------------------------------------------------
// 确定性订单数据生成
// ---------------------------------------------------------------------------
// 关键要求：确定性。禁止 Math.random() / Date.now() 参与生成，
// 否则每次刷新数据都变，Vue/React 两边截图对比、测试断言、面试演示全对不上。
// 这里用一个固定种子的线性同余伪随机数（LCG）——算法本身确定，
// 同一种子永远产出同一串数。类比 Java 里 new Random(42) 写死种子做测试数据。

/** 固定种子 LCG：返回 [0,1) 的伪随机数。种子写死，序列永不漂移。 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    // Numerical Recipes 常用参数：a=1664525, c=1013904223, m=2^32
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

const STATUS_CYCLE: OrderStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'DELIVERED',
  'SUBMITTED',
  'APPROVED',
  'REJECTED',
  'DELIVERED',
]

const REMARKS: (string | undefined)[] = [
  undefined,
  '周末客流大，请提前备货',
  '少辣，分开打包',
  undefined,
  '新菜单试销，关注销量',
  undefined,
  '配送前请电话确认',
  undefined,
]

/** 生成 72 条订单（≥60，足够测分页/筛选/虚拟列表前的数据量）。 */
function generateOrders(): Order[] {
  const rand = createSeededRandom(20261227)
  const orders: Order[] = []
  // 基准日期写死：2026-11-01 起，每天递增，避免依赖运行当天日期。
  const base = Date.UTC(2026, 10, 1, 9, 0, 0)

  for (let i = 0; i < 72; i++) {
    const store = STORES[i % STORES.length]
    const status = STATUS_CYCLE[i % STATUS_CYCLE.length]
    const itemCount = 1 + Math.floor(rand() * 4) // 1~4 行明细
    const usedDishIds = new Set<number>()
    const items: OrderItem[] = []

    for (let j = 0; j < itemCount; j++) {
      // 同一订单内菜品不重复：撞了就顺延到下一个 id（仍是确定性的）
      let dishId = 1 + Math.floor(rand() * DISHES.length)
      while (usedDishIds.has(dishId)) {
        dishId = (dishId % DISHES.length) + 1
      }
      usedDishIds.add(dishId)
      const dish = DISHES[dishId - 1]
      const qty = 1 + Math.floor(rand() * 20) // 1~20
      items.push({
        dishId: dish.id,
        name: dish.name,
        qty,
        price: dish.price,
        amount: qty * dish.price,
      })
    }

    const created = new Date(base + i * 18 * 60 * 60 * 1000) // 每单间隔 18 小时
    const ymd =
      `${created.getUTCFullYear()}` +
      `${String(created.getUTCMonth() + 1).padStart(2, '0')}` +
      `${String(created.getUTCDate()).padStart(2, '0')}`

    orders.push({
      id: i + 1,
      no: `ORD-${ymd}-${String(i + 1).padStart(4, '0')}`,
      storeId: store.id,
      storeName: store.name,
      status,
      total: items.reduce((sum, it) => sum + it.amount, 0),
      createdAt: created.toISOString(),
      items,
      remark: REMARKS[i % REMARKS.length],
    })
  }
  // 按创建时间倒序，与真实列表接口默认排序一致（最新在前）
  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** 内存「数据库」。模块单例：同一页面内 Vue/React 各自 import 时是各自的副本（不同 bundle），但初始数据完全一致。 */
const db: Order[] = generateOrders()
let nextId = db.length + 1
let createSeq = 0

// ---------------------------------------------------------------------------
// 延迟与失败模拟
// ---------------------------------------------------------------------------

let config: Required<MockConfig> = { delayMs: 300, failNext: false }

/**
 * 设置模拟配置：delayMs 控制每次请求延迟，failNext 让下一次请求失败。
 * 用途：测 loading 态、骨架屏、错误提示、重试按钮、竞态（快速切页时旧请求晚返回）。
 * 这是前端测试的「故障注入」，类比后端用 WireMock / Toxiproxy 模拟下游故障。
 */
export function setMockConfig(next: MockConfig): void {
  config = { ...config, ...next }
}

/** 所有接口共用的前置：先延迟，再按 failNext 决定是否抛错。 */
async function simulateNetwork(): Promise<void> {
  if (config.delayMs > 0) {
    await new Promise<void>((resolve) => setTimeout(resolve, config.delayMs))
  }
  if (config.failNext) {
    config.failNext = false // 只失败一次，自动复位，方便测「重试后成功」
    throw new Error('模拟网络失败：服务器开小差了（failNext）')
  }
}

/** 深拷贝后返回，防止调用方直接改到内存 DB（类比后端返回 DTO 而非实体引用）。 */
function clone<T>(value: T): T {
  return structuredClone(value)
}

// ---------------------------------------------------------------------------
// 查询接口
// ---------------------------------------------------------------------------

/**
 * 分页查询订单。keyword 匹配单号或门店名（不区分大小写），status 精确匹配。
 * 返回 { list, total }：total 是筛选后总数（分页器算总页数用），不是本页条数。
 */
export async function fetchOrders(
  params: FetchOrdersParams,
): Promise<FetchOrdersResult> {
  await simulateNetwork()
  const { keyword, status, page, pageSize } = params
  if (!Number.isInteger(page) || page < 1) {
    throw new Error(`page 必须为 ≥1 的整数，收到：${page}`)
  }
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new Error(`pageSize 必须为 ≥1 的整数，收到：${pageSize}`)
  }
  const kw = keyword?.trim().toLowerCase()
  const filtered = db.filter((o) => {
    if (status && o.status !== status) return false
    if (kw && !o.no.toLowerCase().includes(kw) && !o.storeName.toLowerCase().includes(kw)) {
      return false
    }
    return true
  })
  const start = (page - 1) * pageSize
  return {
    list: clone(filtered.slice(start, start + pageSize)),
    total: filtered.length,
  }
}

/** 按 id 查单条订单。不存在则抛错（类比后端 404），调用方须处理错误态。 */
export async function fetchOrder(id: number): Promise<Order> {
  await simulateNetwork()
  const order = db.find((o) => o.id === id)
  if (!order) {
    throw new Error(`订单不存在：id=${id}`)
  }
  return clone(order)
}

// ---------------------------------------------------------------------------
// 写接口
// ---------------------------------------------------------------------------

/**
 * 创建订单（初始状态 DRAFT）。
 * 服务端算价：前端只传 dishId + qty，单价查 DISHES 主数据，amount/total 在此计算。
 * 这是防篡改的底线——前端传来的 price 永远不可信（面试常问，后端视角秒懂）。
 * 校验：门店存在、明细非空、qty 为正整数、dishId 存在；不合法抛错且不落库。
 */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  await simulateNetwork()
  const store = STORES.find((s) => s.id === input.storeId)
  if (!store) {
    throw new Error(`门店不存在：storeId=${input.storeId}`)
  }
  if (!input.items || input.items.length === 0) {
    throw new Error('订单明细不能为空')
  }
  const items: OrderItem[] = input.items.map(({ dishId, qty }) => {
    const dish = DISHES.find((d) => d.id === dishId)
    if (!dish) {
      throw new Error(`菜品不存在：dishId=${dishId}`)
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error(`数量必须为正整数：dishId=${dishId}, qty=${qty}`)
    }
    return {
      dishId: dish.id,
      name: dish.name,
      qty,
      price: dish.price,
      amount: qty * dish.price,
    }
  })

  createSeq += 1
  const now = new Date()
  const ymd =
    `${now.getFullYear()}` +
    `${String(now.getMonth() + 1).padStart(2, '0')}` +
    `${String(now.getDate()).padStart(2, '0')}`
  const order: Order = {
    id: nextId++,
    // 新建单号用 9xxx 段，避免与种子数据单号撞号
    no: `ORD-${ymd}-${String(9000 + createSeq).padStart(4, '0')}`,
    storeId: store.id,
    storeName: store.name,
    status: 'DRAFT',
    total: items.reduce((sum, it) => sum + it.amount, 0),
    createdAt: now.toISOString(),
    items,
    remark: input.remark?.trim() ? input.remark.trim() : undefined,
  }
  db.unshift(order) // 最新在前，与列表默认排序一致
  return clone(order)
}

/**
 * 状态机：合法迁移表。键=动作，from=允许的起始状态，to=目标状态。
 *   submit : DRAFT     → SUBMITTED
 *   approve: SUBMITTED → APPROVED
 *   reject : SUBMITTED → REJECTED
 *   deliver: APPROVED  → DELIVERED
 * REJECTED / DELIVERED 为终态，无任何合法动作。
 * 非法迁移抛错且不改状态——前端按钮显隐只是体验，服务端校验才是防线。
 */
const TRANSITIONS: Record<OrderAction, { from: OrderStatus; to: OrderStatus }> = {
  submit: { from: 'DRAFT', to: 'SUBMITTED' },
  approve: { from: 'SUBMITTED', to: 'APPROVED' },
  reject: { from: 'SUBMITTED', to: 'REJECTED' },
  deliver: { from: 'APPROVED', to: 'DELIVERED' },
}

/** 执行订单状态迁移。订单不存在或迁移非法均抛错，成功返回更新后的订单。 */
export async function transitionOrder(
  id: number,
  action: OrderAction,
): Promise<Order> {
  await simulateNetwork()
  const order = db.find((o) => o.id === id)
  if (!order) {
    throw new Error(`订单不存在：id=${id}`)
  }
  const rule = TRANSITIONS[action]
  if (!rule) {
    throw new Error(`未知动作：${String(action)}`)
  }
  if (order.status !== rule.from) {
    throw new Error(
      `非法状态迁移：订单 ${order.no} 当前为 ${order.status}，` +
        `动作 ${action} 仅允许从 ${rule.from} 执行`,
    )
  }
  order.status = rule.to
  return clone(order)
}

// ---------------------------------------------------------------------------
// 虚拟列表专用大数据
// ---------------------------------------------------------------------------

/**
 * 生成 count 条扁平数据，供虚拟滚动（virtual list）演示：
 * 一次渲染 10000 行 DOM 会卡死，虚拟列表只渲染可视区几十行。
 * 同样确定性生成：label/value 由下标公式算出，刷新不变。
 */
export async function fetchBigList(count: number): Promise<BigListItem[]> {
  await simulateNetwork()
  if (!Number.isInteger(count) || count < 0) {
    throw new Error(`count 必须为 ≥0 的整数，收到：${count}`)
  }
  const rand = createSeededRandom(42)
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    label: `第 ${i + 1} 行 · 门店订货明细`,
    value: Math.floor(rand() * 100000),
  }))
}
