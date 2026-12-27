import { useMemo, useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { CLASSIC_SCRIPT, NESTED_SCRIPT, renderCost, simulateEventLoop } from '@lab/lab-core';

/** L2 浏览器渲染管线与事件循环（React 版）：可步进任务队列，模拟器在 @lab/lab-core。 */
export default function L2Browser() {
  const [name, setName] = useState<'classic' | 'nested'>('classic');
  const [step, setStep] = useState(0);
  const snapshots = useMemo(() => simulateEventLoop(name === 'classic' ? CLASSIC_SCRIPT : NESTED_SCRIPT), [name]);
  const snap = snapshots[Math.min(step, snapshots.length - 1)];
  const [real, setReal] = useState<string[]>([]);
  const [prop, setProp] = useState('width');
  const cost = renderCost(prop);
  const costText = {
    layout: '重排（Layout）：几何变了，后续全重做，最贵。批量读布局属性会强制同步重排。',
    paint: '重绘（Paint）：只重画像素，中等成本。',
    composite: '仅合成（Composite）：GPU 挪图层，动画首选 transform/opacity。',
  } as const;

  const runReal = () => {
    const out: string[] = ['A 同步'];
    setReal(out);
    setTimeout(() => setReal((p) => [...p, 'B setTimeout(0)']), 0);
    Promise.resolve().then(() => setReal((p) => [...p, 'C Promise.then']));
    setReal((p) => [...p, 'D 同步']);
  };

  return (
    <>
      <ChapterIntro title="L2 · 浏览器渲染管线与事件循环" lecture="docs/L2-02-浏览器渲染与事件循环.md"
        points={['同步 → 排空微任务 → rAF → 一个宏任务 → 再排空微任务', 'Promise.then 微任务，setTimeout 宏任务', 'width 重排、color 重绘、transform 只合成']} />
      <section className="card">
        <h3>① 事件循环步进动画</h3>
        <div className="row">
          <button className={name === 'classic' ? 'primary' : ''} onClick={() => { setName('classic'); setStep(0); }}>经典题 A/B/C/D</button>
          <button className={name === 'nested' ? 'primary' : ''} onClick={() => { setName('nested'); setStep(0); }}>嵌套题（宏里排微）</button>
          <button disabled={step <= 0} onClick={() => setStep(step - 1)}>← 上一步</button>
          <button className="primary" disabled={step >= snapshots.length - 1} onClick={() => setStep(step + 1)}>下一步 →</button>
          <span className="hint">{step + 1} / {snapshots.length}</span>
        </div>
        <p>本步执行：<strong>{snap.ran}</strong> <span className="badge badge-submitted">{snap.kind}</span></p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div><h4>微任务队列</h4>{snap.microQueue.length ? snap.microQueue.map((t) => <div key={t} style={{ background: '#dcfce7', borderRadius: 6, padding: '6px 10px', marginBottom: 6 }}>{t}</div>) : <p className="hint">（空）</p>}</div>
          <div><h4>宏任务队列</h4>{snap.macroQueue.length ? snap.macroQueue.map((t) => <div key={t} style={{ background: '#fef3c7', borderRadius: 6, padding: '6px 10px', marginBottom: 6 }}>{t}</div>) : <p className="hint">（空）</p>}</div>
        </div>
        <p className="hint">已输出：{snap.output.join(' → ') || '（无）'}</p>
        <div className="row"><button onClick={runReal}>真实浏览器验证</button><span>{real.join(' → ')}</span></div>
        <p className="hint">注意 React 18+ 自动批处理：setState 不立即渲染，攒到微任务/事件结束统一提交——与事件循环同源。</p>
      </section>
      <section className="card">
        <h3>② 渲染管线成本</h3>
        <div className="row">
          <select value={prop} onChange={(e) => setProp(e.target.value)} aria-label="CSS 属性">
            <option>width</option><option>margin</option><option>color</option>
            <option>background</option><option>transform</option><option>opacity</option>
          </select>
          <span className="badge badge-submitted">{cost}</span>
        </div>
        <p>{costText[cost]}</p>
      </section>
    </>
  );
}
