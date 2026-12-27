/**
 * L2 前端安全核心逻辑（纯函数；演示页在沙箱 iframe 里对照「注入 vs 转义」）。
 * 呼应五系统门户/SSO 的 JWT 存储讨论：localStorage 怕 XSS 窃取，HttpOnly Cookie 怕 CSRF，
 * 两者都要配防御（转义/CSP 与 SameSite/Token），没有银弹。
 */

/** HTML 转义：把用户输入当「文本」而非「代码」。Vue {{ }} / React JSX 默认就做这件事。 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * 极简白名单净化（教学版，生产请用 DOMPurify）：只保留 b/i/em/strong/br，
 * 其余标签剥除、所有属性（含 onerror 等事件属性）一律去掉，javascript: 链接失效。
 * 原理：解析后按白名单重建，而不是黑名单过滤——黑名单永远漏。
 */
export function sanitizeHtml(input: string): string {
  const allowed = new Set(['b', 'i', 'em', 'strong', 'br'])
  return input.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g, (whole, tag: string) => {
    const t = tag.toLowerCase()
    if (!allowed.has(t)) return ''
    return whole.startsWith('</') ? `</${t}>` : `<${t}>`
  })
}

/** 检测输入是否含典型注入载荷（演示页用来标红；真实防御靠转义/净化，不是靠检测拦截）。 */
export function looksLikeInjection(input: string): boolean {
  return /<\s*script|on\w+\s*=|javascript\s*:|<\s*img[^>]+onerror/i.test(input)
}

/**
 * CSRF 同步令牌校验（教学模型）：表单带 token、服务端比对会话中的 token。
 * 跨站攻击者读不到 token（同源策略），伪造请求过不了这一关。
 * 生产注意：常量时间比较、token 绑定会话、配合 SameSite=Lax/Strict。
 */
export function verifyCsrfToken(sessionToken: string, submitted: string | null | undefined): boolean {
  if (!sessionToken || !submitted) return false
  if (sessionToken.length !== submitted.length) return false
  let diff = 0
  for (let i = 0; i < sessionToken.length; i++) diff |= sessionToken.charCodeAt(i) ^ submitted.charCodeAt(i)
  return diff === 0
}

export interface TokenStorageRow {
  storage: string
  xssRisk: string
  csrfRisk: string
  verdict: string
}

/** JWT 存储对照表（与五系统统一门户 SSO 讨论同源）：结论是 HttpOnly+SameSite+短命 access + 刷新轮换。 */
export const TOKEN_STORAGE: TokenStorageRow[] = [
  {
    storage: 'localStorage',
    xssRisk: '高：任何 XSS 都能读走 token，长期有效',
    csrfRisk: '低：请求需手动带 Authorization 头，跨站伪造不了',
    verdict: '只适合低敏感场景；必须配严格转义+CSP，token 尽量短命',
  },
  {
    storage: 'HttpOnly Cookie',
    xssRisk: '低：JS 读不到，XSS 只能借浏览器发请求、偷不走',
    csrfRisk: '高（无防护时）：浏览器自动带 Cookie，需 SameSite + CSRF Token',
    verdict: '门户/SSO 首选：HttpOnly + Secure + SameSite=Lax，写操作加 CSRF Token',
  },
  {
    storage: '内存（变量）+ 刷新 Cookie',
    xssRisk: '中：页面存活期内 XSS 可借用，刷新即失效、偷不走长期凭证',
    csrfRisk: '低：access token 手动带头；刷新端点单独做 CSRF 防护',
    verdict: 'SPA 常用折中：短命 access 放内存，refresh 放 HttpOnly Cookie 并轮换',
  },
]
