import { useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { MiniHooks, diffKeyedList, type ListItem } from '@lab/lab-core';

/** L3 迷你 React（React 版）：keyed diff + Hooks 链表模拟，实现在 @lab/lab-core。 */
export default function L3MiniReact() {
  const [list, setList] = useState<ListItem[]>([
    { key: 'ord-1', text: '订单1 赤羽台' }, { key: 'ord-2', text: '订单2 王子' },
    { key: 'ord-3', text: '订单3 十条' }, { key: 'ord-4', text: '订单4 池袋' },
  ]);
  const [ops, setOps] = useState<string[]>([]);
  const [seq, setSeq] = useState(5);
  const [hookLog, setHookLog] = useState<string[]>([]);

  const apply = (next: ListItem[]) => {
    setOps(diffKeyedList(list, next).map((o) => o.detail));
    setList(next);
  };
  const runHooks = (broken: boolean) => {
    const hooks = new MiniHooks();
    try {
      hooks.beginRender();
      const [, setCount] = hooks.useState(0);
      hooks.useEffect('订阅订单推送');
      hooks.endRender();
      setCount(3);
      hooks.beginRender();
      const [count] = hooks.useState(0);
      if (!broken) hooks.useEffect('订阅订单推送');
      hooks.endRender();
      setHookLog([`第二轮 count=${count}（槽位复用）`, ...hooks.snapshot()]);
    } catch (e) {
      setHookLog([`⛔ ${(e as Error).message}`, ...hooks.snapshot()]);
    }
  };

  return (
    <>
      <ChapterIntro title="L3 · 迷你 React：VDOM diff 与 Hooks 链表" lecture="docs/L3-02-迷你React.md"
        points={['key 是身份：移动复用、插入、删除', 'index 当 key 必串行', 'Hooks 按顺序存槽位']} />
      <section className="card">
        <h3>① Keyed 列表 diff</h3>
        <div className="row">{list.map((it) => <span key={it.key} className="badge badge-approved">{it.key} {it.text}</span>)}</div>
        <div className="row">
          <button onClick={() => apply([...list].reverse())}>反转（移动）</button>
          <button onClick={() => { apply([{ key: `ord-${seq}`, text: `订单${seq} 新门店` }, ...list]); setSeq(seq + 1); }}>头部插入</button>
          <button onClick={() => apply(list.filter((_, i) => i !== 1))}>删第 2 项</button>
          <button onClick={() => apply(list.map((it, i) => (i === 0 ? { ...it, text: `${it.text}（改）` } : it)))}>改首项文本</button>
        </div>
        <pre>{ops.length ? ops.join('\n') : '（操作后看 diff 清单）'}</pre>
      </section>
      <section className="card">
        <h3>② Hooks 链表模拟</h3>
        <div className="row">
          <button className="primary" onClick={() => runHooks(false)}>正常两轮渲染</button>
          <button onClick={() => runHooks(true)}>条件跳过 useEffect</button>
        </div>
        <pre>{hookLog.length ? hookLog.join('\n') : '（点按钮看槽位）'}</pre>
        <p className="hint">真实 React 的槽位是 Fiber 上的 memoizedState 链表；本模拟用数组等价演示顺序依赖。</p>
      </section>
    </>
  );
}
