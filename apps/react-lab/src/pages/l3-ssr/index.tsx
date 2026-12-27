import { useMemo, useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { findHydrationMismatch, renderOrdersHtml, renderingStrategy } from '@lab/lab-core';

/** L3 SSR 与水合（React 版）：预渲染对照 + mismatch 案例，Next.js 背后原理。 */
export default function L3Ssr() {
  const orders = [
    { store: '赤羽台门店', total: 12800, status: 'APPROVED' },
    { store: '王子门店', total: 8600, status: 'SUBMITTED' },
  ];
  const [useNow, setUseNow] = useState(true);
  const [changes, setChanges] = useState(1);
  const [personalized, setPersonalized] = useState(false);
  const [seo, setSeo] = useState(true);
  const serverHtml = useMemo(() => renderOrdersHtml(orders, '2026-12-27 10:00:00（服务端）'), []);
  const clientHtml = renderOrdersHtml(orders, useNow ? '2026-12-27 10:00:01（客户端）' : '2026-12-27 10:00:00（服务端）');
  const mismatch = findHydrationMismatch(serverHtml, clientHtml);
  const strategy = renderingStrategy({ changesPerDay: changes, personalized, seoCritical: seo });

  return (
    <>
      <ChapterIntro title="L3 · SSR 与水合" lecture="docs/L3-04-SSR与水合.md"
        points={['水合 = 接管已有 DOM 绑事件', 'mismatch 元凶：时间/随机/时区/浏览器 API', 'SSG/SSR/CSR 按场景选']} />
      <section className="card">
        <h3>① 服务端 vs 客户端首次渲染</h3>
        <label><input type="checkbox" checked={useNow} onChange={(e) => setUseNow(e.target.checked)} /> 客户端用当前时间（制造不一致）</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 12 }}>
          <div><p className="hint">服务端预渲染</p><pre>{serverHtml}</pre></div>
          <div><p className="hint">客户端首次渲染</p><pre>{clientHtml}</pre></div>
        </div>
        {mismatch.match
          ? <p className="ok">✅ 一致：水合成功，DOM 复用只绑事件。</p>
          : <p className="error">⛔ 不一致（第 {mismatch.index} 字符分叉）：服务端 <code>{mismatch.serverContext}</code> vs 客户端 <code>{mismatch.clientContext}</code>。修法：时间类内容 useEffect 挂载后渲染，或服务端序列化传值复用；React 19 对 mismatch 会整棵客户端重渲染并报警。</p>}
      </section>
      <section className="card">
        <h3>② 策略选型器</h3>
        <div className="row">
          <label>每天变化 {changes} 次 <input type="range" min={0} max={1000} step={10} value={changes} onChange={(e) => setChanges(+e.target.value)} /></label>
          <label><input type="checkbox" checked={personalized} onChange={(e) => setPersonalized(e.target.checked)} /> 个性化</label>
          <label><input type="checkbox" checked={seo} onChange={(e) => setSeo(e.target.checked)} /> SEO 关键</label>
          <span className="badge badge-approved">推荐：{strategy}</span>
        </div>
      </section>
    </>
  );
}
