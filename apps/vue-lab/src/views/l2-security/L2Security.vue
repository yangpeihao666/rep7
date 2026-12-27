<script setup lang="ts">
import { computed, ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { TOKEN_STORAGE, escapeHtml, looksLikeInjection, sanitizeHtml, verifyCsrfToken } from '@lab/lab-core'

/**
 * L2 前端安全：XSS / CSRF 演示与防御。
 * 安全沙箱说明：对照 iframe 全部带 sandbox=""（不给 allow-scripts），
 * 注入载荷即使进入 srcdoc 也不会执行——演示的是「渲染形态差异」，不是真引爆。
 * 真实应用里 Vue {{ }} / React JSX 默认转义；危险只来自 v-html / dangerouslySetInnerHTML。
 */
const payload = ref('<img src=x onerror="alert(\'XSS\')"><b>订单备注</b>')
const isInjection = computed(() => looksLikeInjection(payload.value))
const rawDoc = computed(() => `<body style="font-family:sans-serif">未转义插入：${payload.value}</body>`)
const escapedDoc = computed(() => `<body style="font-family:sans-serif">转义后：${escapeHtml(payload.value)}</body>`)
const sanitizedDoc = computed(() => `<body style="font-family:sans-serif">白名单净化：${sanitizeHtml(payload.value)}</body>`)

// CSRF 同步令牌演示：攻击者跨站伪造表单读不到 token
const sessionToken = 'tok-7f3a9c'
const submitted = ref('')
const csrfResult = ref('')
function submitForm(withToken: boolean) {
  const ok = verifyCsrfToken(sessionToken, withToken ? sessionToken : submitted.value || 'forged')
  csrfResult.value = ok ? '✅ 校验通过，请求受理' : '⛔ 校验失败：token 不匹配，请求被拒（跨站伪造的下场）'
}
</script>

<template>
  <ChapterIntro title="L2 · 前端安全：XSS / CSRF 与 JWT 存储" doc="docs/L2-04-前端安全.md"
    :points="['XSS 防御靠默认转义；v-html/dangerouslySetInnerHTML 必须配白名单净化（DOMPurify）', 'CSRF 防御：SameSite Cookie + 同步令牌；跨站读不到 token', 'JWT：localStorage 怕 XSS、HttpOnly Cookie 怕 CSRF——五系统门户选后者+防护']" />

  <section class="card">
    <h3>① XSS 对照（沙箱 iframe，脚本不会真执行）</h3>
    <div class="row">
      <input v-model="payload" class="input" style="flex:1" aria-label="注入载荷" />
      <span v-if="isInjection" class="badge badge-REJECTED">检测到注入载荷</span>
    </div>
    <div class="grid2" style="margin-top:12px">
      <div><p class="muted">❌ 未转义（v-html 直插）</p><iframe sandbox="" :srcdoc="rawDoc" class="frame" title="未转义演示" /></div>
      <div><p class="muted">✅ 转义后（Vue 插值默认行为）</p><iframe sandbox="" :srcdoc="escapedDoc" class="frame" title="转义演示" /></div>
      <div><p class="muted">✅ 白名单净化（保留 b 标签、剥事件属性）</p><iframe sandbox="" :srcdoc="sanitizedDoc" class="frame" title="净化演示" /></div>
      <div><p class="muted">转义结果源码</p><pre>{{ escapeHtml(payload) }}</pre></div>
    </div>
  </section>

  <section class="card">
    <h3>② CSRF 同步令牌</h3>
    <p class="muted">会话 token（服务端持有，页面表单内嵌）：<code>{{ sessionToken }}</code>。跨站攻击者能伪造表单提交，但同源策略让它读不到这个 token。</p>
    <div class="row">
      <button class="btn btn-primary" @click="submitForm(true)">正常提交（带 token）</button>
      <button class="btn btn-danger" @click="submitForm(false)">伪造提交（无/错 token）</button>
      <span>{{ csrfResult }}</span>
    </div>
  </section>

  <section class="card">
    <h3>③ JWT 存哪：与五系统统一门户/SSO 的讨论</h3>
    <table>
      <thead><tr><th>存储</th><th>XSS 风险</th><th>CSRF 风险</th><th>结论</th></tr></thead>
      <tbody>
        <tr v-for="r in TOKEN_STORAGE" :key="r.storage">
          <td><strong>{{ r.storage }}</strong></td><td>{{ r.xssRisk }}</td><td>{{ r.csrfRisk }}</td><td>{{ r.verdict }}</td>
        </tr>
      </tbody>
    </table>
    <p class="muted">再加 CSP（限制脚本来源）与短命 access token + refresh 轮换，才是完整答案；单说「放 localStorage」面试会被追问到墙角。</p>
  </section>
</template>

<style scoped>
.frame { width: 100%; height: 90px; border: 1px solid var(--line); border-radius: 8px; background: #fff; }
</style>
