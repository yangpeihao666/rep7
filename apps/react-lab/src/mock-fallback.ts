// 本地回退 mock：仅当共享 ../../shared/mock-api/src/index.ts 不存在时，
// vite.config.ts 的 alias 才指向这里（并行开发时序兜底）。契约与共享版一致，
// 正常情况下不会被打包。类型直接复用共享契约，避免两份定义漂移。
import type {
  CreateOrderInput, FetchOrdersParams, Order, OrderAction,
} from '@lab/mock-api';

export type { Order, OrderStatus, Store, Dish, OrderItem } from '@lab/mock-api';
export const STORES = [{ id: 1, code: 'AKB-01', name: '赤羽台店', region: '东京北区' }];
export const DISHES = [{ id: 1, code: 'D-001', name: '招牌牛肉饭套餐', price: 980, unit: '份' }];
let failNext = false;
let delayMs = 0;
export function setMockConfig(c: { delayMs?: number; failNext?: boolean }) {
  if (c.delayMs !== undefined) delayMs = c.delayMs;
  if (c.failNext !== undefined) failNext = c.failNext;
}
async function gate() {
  if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  if (failNext) { failNext = false; throw new Error('模拟网络失败（failNext）'); }
}
const db: Order[] = [{
  id: 1, no: 'ORD-20261201-0001', storeId: 1, storeName: '赤羽台店', status: 'DRAFT',
  total: 980, createdAt: '2026-12-01T09:30:00.000Z',
  items: [{ dishId: 1, name: '招牌牛肉饭套餐', qty: 1, price: 980, amount: 980 }],
}];
export async function fetchOrders(p: FetchOrdersParams) {
  await gate();
  const list = db.filter((o) => !p.status || o.status === p.status);
  return { list: list.slice((p.page - 1) * p.pageSize, p.page * p.pageSize), total: list.length };
}
export async function fetchOrder(id: number) {
  await gate();
  const o = db.find((x) => x.id === id);
  if (!o) throw new Error(`订单不存在：id=${id}`);
  return structuredClone(o);
}
export async function createOrder(input: CreateOrderInput) {
  await gate();
  const items = input.items.map(({ dishId, qty }) => {
    const d = DISHES.find((x) => x.id === dishId)!;
    return { dishId, name: d.name, qty, price: d.price, amount: qty * d.price };
  });
  const o: Order = {
    id: db.length + 1, no: `ORD-FALLBACK-${db.length + 1}`, storeId: input.storeId,
    storeName: STORES[0].name, status: 'DRAFT', total: items.reduce((s, i) => s + i.amount, 0),
    createdAt: new Date().toISOString(), items, remark: input.remark,
  };
  db.unshift(o);
  return structuredClone(o);
}
export async function transitionOrder(id: number, _action: OrderAction) {
  await gate();
  return fetchOrder(id);
}
export async function fetchBigList(count: number) {
  await gate();
  return Array.from({ length: count }, (_, i) => ({ id: i + 1, label: `第 ${i + 1} 行`, value: i }));
}
