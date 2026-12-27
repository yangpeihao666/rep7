import { useRef, useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { dependencyGraph, diffVNode, effect, reactive, renderToHtml, type MiniVNode } from '@lab/lab-core';

/**
 * L3 手写迷你 Vue（React 版页面）：用手写 reactive/effect 演示依赖追踪，
 * 与 React「快照重跑+diff」对照——同一页面里两种心智模型并排。
 */
export default function L3MiniVue() {
  const [, force] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [patchOps, setPatchOps] = useState<string[]>([]);
  const ref = useRef<{ raw: { price: number; qty: number; note: string }; state: { price: number; qty: number; note: string } } | null>(null);
  if (!ref.current) {
    const raw = { price: 1200, qty: 2, note: '赤羽台门店' };
    const state = reactive(raw);
    ref.current = { raw, state };
    // effect 注册一次：读 price*qty 的与只读 note 的互不干扰
    effect(() => {
      const t = state.price * state.qty;
      setLog((p) => [`effect[total] 重跑：${state.price} × ${state.qty} = ${t}`, ...p].slice(0, 8));
    }, 'total');
    effect(() => {
      setLog((p) => [`effect[note] 重跑：${state.note}`, ...p].slice(0, 8));
    }, 'note');
  }
  const { raw, state } = ref.current;
  const graph = dependencyGraph(raw);
  const vnode = (qty: number): MiniVNode => ({
    tag: 'div', props: { class: 'order' },
    children: [
      { tag: 'span', children: [`数量 ${qty}`] },
      { tag: 'strong', children: [`合计 ¥${(1200 * qty).toLocaleString()}`] },
    ],
  });
  const bump = (d: number) => {
    const before = vnode(state.qty);
    state.qty = Math.max(0, state.qty + d);
    setPatchOps(diffVNode(before, vnode(state.qty)));
    force((n) => n + 1);
  };

  return (
    <>
      <ChapterIntro title="L3 · 手写迷你 Vue：响应式与渲染器" lecture="docs/L3-01-手写迷你Vue.md"
        points={['track 收集订阅者，trigger 只通知读过的人', 'effect 重跑前退订旧依赖', 'patch 只改差异']} />
      <section className="card">
        <h3>① 手写 reactive + effect</h3>
        <div className="row">
          <span>¥{state.price} × {state.qty} = <strong>¥{(state.price * state.qty).toLocaleString()}</strong></span>
          <button onClick={() => { state.price += 100; force((n) => n + 1); }}>单价 +100</button>
          <button onClick={() => bump(1)}>数量 +1</button>
          <button onClick={() => bump(-1)}>数量 −1</button>
          <button onClick={() => { state.note += '·'; force((n) => n + 1); }}>改 note</button>
        </div>
        <p className="hint">备注：{state.note}。注意本页靠 forceUpdate 刷新外壳——手写 effect 只管日志，真实 Vue 的渲染 effect 会直接 patch DOM。</p>
        <table className="table">
          <thead><tr><th>属性</th><th>订阅 effect</th></tr></thead>
          <tbody>{graph.map((g) => <tr key={g.key}><td><code>{g.key}</code></td><td>{g.subscribers.join(', ') || '（无）'}</td></tr>)}</tbody>
        </table>
        <pre>{log.join('\n')}</pre>
      </section>
      <section className="card">
        <h3>② 迷你渲染器</h3>
        <pre>{renderToHtml(vnode(state.qty))}</pre>
        <pre>{patchOps.length ? patchOps.join('\n') : '（点数量 +1 看 patch）'}</pre>
      </section>
    </>
  );
}
