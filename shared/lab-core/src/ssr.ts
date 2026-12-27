/**
 * L3 SSR 与水合（hydration）核心逻辑。
 * 后端类比：SSR ≈ JSP/Thymeleaf 服务端拼 HTML（首屏快、SEO 好）；
 * 水合 ≈ 客户端 JS「接管」已有 DOM、绑事件与状态，而不是重画一遍。
 * 水合不一致（hydration mismatch）= 服务端 HTML 与客户端首次渲染对不上，
 * 框架只能丢弃重渲染——常见元凶：Date.now()/随机数、时区、仅浏览器 API、非法 HTML 嵌套。
 */
import { escapeHtml } from './security'

export interface OrderLine { store: string; total: number; status: string }

/** 服务端渲染：数据 -> HTML 字符串（与客户端组件输出同构，才水合得上）。 */
export function renderOrdersHtml(orders: OrderLine[], renderedAt: string): string {
  const rows = orders.map((o) =>
    `<tr><td>${escapeHtml(o.store)}</td><td>${o.total}</td><td>${escapeHtml(o.status)}</td></tr>`).join('')
  return `<table><tbody>${rows}</tbody></table><p>渲染时间：${escapeHtml(renderedAt)}</p>`
}

/**
 * 水合一致性检查（教学版）：逐段对比服务端 HTML 与客户端首次渲染 HTML，
 * 找出第一处不一致的位置与上下文——真实框架在 dev 模式会报类似警告。
 */
export function findHydrationMismatch(serverHtml: string, clientHtml: string): {
  match: boolean; index: number; serverContext: string; clientContext: string
} {
  if (serverHtml === clientHtml) return { match: true, index: -1, serverContext: '', clientContext: '' }
  let i = 0
  while (i < Math.min(serverHtml.length, clientHtml.length) && serverHtml[i] === clientHtml[i]) i++
  const ctx = (s: string) => s.slice(Math.max(0, i - 20), i + 40)
  return { match: false, index: i, serverContext: ctx(serverHtml), clientContext: ctx(clientHtml) }
}

/** 静态预渲染（SSG）适用性判定：数据变化频率 × 个性化程度决定 SSR/SSG/CSR 选型。 */
export function renderingStrategy(opts: {
  changesPerDay: number; personalized: boolean; seoCritical: boolean
}): 'SSG' | 'SSR' | 'CSR' {
  if (opts.personalized) return opts.seoCritical ? 'SSR' : 'CSR'
  if (opts.changesPerDay <= 24) return 'SSG' // 一天变几次以内：构建时/增量预渲染足够
  return opts.seoCritical ? 'SSR' : 'CSR'
}
