import { useMemo, useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { runChunked, shouldLazyLoad, splitSaving, variableWindow } from '@lab/lab-core';

/** L3 性能剖析（React 版）：长任务拆分实测、变高虚拟列表、懒加载、代码分割。 */
const N = 2_000_000;
const heavy = (i: number) => Math.sqrt(i) * Math.sin(i);
const HEIGHTS = Array.from({ length: 5000 }, (_, i) => 28 + ((i * 7) % 37));

export default function L3Perf() {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [imgScroll, setImgScroll] = useState(0);
  const win = useMemo(() => variableWindow(HEIGHTS, scrollTop, 320, 3), [scrollTop]);
  const rows = Array.from({ length: win.end - win.start }, (_, k) => win.start + k);
  const offsetOf = (i: number) => win.offsetTop + HEIGHTS.slice(win.start, i).reduce((s, h) => s + h, 0);
  const saving = splitSaving([
    { name: 'shared', kb: 140, route: 'shared' }, { name: '订单列表', kb: 45, route: 'orders' },
    { name: '审批', kb: 60, route: 'approval' }, { name: '报表', kb: 380, route: 'report' },
    { name: '管理后台', kb: 120, route: 'admin' },
  ], 'orders');

  const runBlocking = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 30));
    const t0 = performance.now();
    let sum = 0;
    for (let i = 0; i < N; i++) sum += heavy(i);
    setLog((p) => [`❌ 一次跑完：独占 ${(performance.now() - t0).toFixed(0)}ms sum=${sum.toFixed(0)}`, ...p]);
    setBusy(false);
  };
  const runSliced = async () => {
    setBusy(true);
    let sum = 0;
    const r = await runChunked(Array.from({ length: N }, (_, i) => i), 100_000, (i) => { sum += heavy(i); });
    setLog((p) => [`✅ 拆 ${r.chunks} 片：总 ${r.totalMs.toFixed(0)}ms，单片最长 ${r.maxChunkMs.toFixed(1)}ms sum=${sum.toFixed(0)}`, ...p]);
    setBusy(false);
  };

  return (
    <>
      <ChapterIntro title="L3 · 性能剖析" lecture="docs/L3-03-性能剖析.md"
        points={['长任务拆片让出主线程', '变高虚拟列表：前缀和+二分', '代码分割按路由']} />
      <section className="card">
        <h3>① 长任务拆分实测</h3>
        <div className="row">
          <button disabled={busy} onClick={runBlocking}>一次跑完（阻塞）</button>
          <button className="primary" disabled={busy} onClick={runSliced}>分片跑</button>
        </div>
        <pre>{log.length ? log.join('\n') : '（实测结果）'}</pre>
        <p className="hint">React 18 并发渲染（startTransition）本质也是把渲染拆片让出；但你自己的同步计算它管不了，仍需手动拆或 Worker。</p>
      </section>
      <section className="card">
        <h3>② 变高虚拟列表（5000 行，渲染 {rows.length} 行）</h3>
        <div className="virtual-box" style={{ height: 320 }} onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}>
          <div style={{ height: win.totalHeight, position: 'relative' }}>
            {rows.map((i) => (
              <div key={i} className="virtual-row" style={{ top: offsetOf(i), height: HEIGHTS[i] }}>
                <span>订单行 {i + 1}</span><span className="hint">行高 {HEIGHTS[i]}px</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="card">
        <h3>③ 图片懒加载</h3>
        <div style={{ height: 320, overflowY: 'auto', border: '1px solid #e2e6ee', borderRadius: 8 }}
          onScroll={(e) => setImgScroll(e.currentTarget.scrollTop)}>
          {Array.from({ length: 12 }, (_, i) => {
            const on = shouldLazyLoad(i * 160, imgScroll, 320, 200);
            return <div key={i} style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? '#dcfce7' : '#fafbfc', color: on ? '#166534' : '#64748b' }}>
              {on ? `🖼 图片 ${i + 1} 已加载` : `图片 ${i + 1} 未加载`}
            </div>;
          })}
        </div>
      </section>
      <section className="card">
        <h3>④ 代码分割估算</h3>
        <p>首屏 {saving.upfrontKb}KB，延后 {saving.deferredKb}KB，省 {saving.savingPct}%。本实验室每章 lazy() 即此机制。</p>
      </section>
    </>
  );
}
