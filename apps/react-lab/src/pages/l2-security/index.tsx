import { useMemo, useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { TOKEN_STORAGE, escapeHtml, looksLikeInjection, sanitizeHtml, verifyCsrfToken } from '@lab/lab-core';

/**
 * L2 前端安全（React 版）：XSS/CSRF 对照。
 * 沙箱说明：iframe 全部 sandbox=""（无 allow-scripts），载荷不会真执行；
 * JSX 默认转义，危险只来自 dangerouslySetInnerHTML——名字本身就是警告。
 */
export default function L2Security() {
  const [payload, setPayload] = useState('<img src=x onerror="alert(\'XSS\')"><b>订单备注</b>');
  const [csrfResult, setCsrfResult] = useState('');
  const sessionToken = 'tok-7f3a9c';
  const docs = useMemo(() => ({
    raw: `<body style="font-family:sans-serif">未转义插入：${payload}</body>`,
    escaped: `<body style="font-family:sans-serif">转义后：${escapeHtml(payload)}</body>`,
    sanitized: `<body style="font-family:sans-serif">白名单净化：${sanitizeHtml(payload)}</body>`,
  }), [payload]);
  const frame: React.CSSProperties = { width: '100%', height: 90, border: '1px solid #e2e6ee', borderRadius: 8, background: '#fff' };

  return (
    <>
      <ChapterIntro title="L2 · 前端安全：XSS / CSRF 与 JWT 存储" lecture="docs/L2-04-前端安全.md"
        points={['JSX 默认转义；dangerouslySetInnerHTML 必须配 DOMPurify', 'CSRF：SameSite + 同步令牌', 'JWT 存储对照五系统门户 SSO 讨论']} />
      <section className="card">
        <h3>① XSS 对照（沙箱 iframe）</h3>
        <div className="row">
          <input value={payload} onChange={(e) => setPayload(e.target.value)} style={{ flex: 1 }} aria-label="注入载荷" />
          {looksLikeInjection(payload) && <span className="badge badge-rejected">检测到注入载荷</span>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div><p className="hint">❌ 未转义</p><iframe sandbox="" srcDoc={docs.raw} style={frame} title="未转义" /></div>
          <div><p className="hint">✅ 转义后（JSX 默认）</p><iframe sandbox="" srcDoc={docs.escaped} style={frame} title="转义" /></div>
          <div><p className="hint">✅ 白名单净化</p><iframe sandbox="" srcDoc={docs.sanitized} style={frame} title="净化" /></div>
          <div><p className="hint">转义源码</p><code>{escapeHtml(payload)}</code></div>
        </div>
      </section>
      <section className="card">
        <h3>② CSRF 同步令牌</h3>
        <p className="hint">会话 token：<code>{sessionToken}</code>，跨站伪造读不到它。</p>
        <div className="row">
          <button className="primary" onClick={() => setCsrfResult(verifyCsrfToken(sessionToken, sessionToken) ? '✅ 校验通过' : '⛔ 被拒')}>正常提交（带 token）</button>
          <button onClick={() => setCsrfResult(verifyCsrfToken(sessionToken, 'forged') ? '✅ 校验通过' : '⛔ 校验失败，请求被拒')}>伪造提交</button>
          <span>{csrfResult}</span>
        </div>
      </section>
      <section className="card">
        <h3>③ JWT 存哪</h3>
        <table className="table">
          <thead><tr><th>存储</th><th>XSS</th><th>CSRF</th><th>结论</th></tr></thead>
          <tbody>{TOKEN_STORAGE.map((r) => (
            <tr key={r.storage}><td><strong>{r.storage}</strong></td><td>{r.xssRisk}</td><td>{r.csrfRisk}</td><td>{r.verdict}</td></tr>
          ))}</tbody>
        </table>
      </section>
    </>
  );
}
