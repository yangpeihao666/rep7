import { useRef, useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { ariaIds, checkAriaRefs, clampControlled, nextFocusIndex } from '@lab/lab-core';

/**
 * L2 组件设计（React 版）：roving tabindex 键盘导航 + aria-live + 受控组件。
 * React 受控是默认范式（value+onChange）；Vue 用 v-model 语法糖达成同一模型。
 */
export default function L2A11y() {
  const tabs = ['订单列表', '审批', '配送', '报表'];
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [liveMsg, setLiveMsg] = useState('');
  const [qty, setQty] = useState(10);
  const [qtyMsg, setQtyMsg] = useState('');
  const ids = ariaIds('qty');
  const missing = checkAriaRefs(`${ids.hint} ${ids.error}`, [ids.hint]);

  const onTabKey = (e: React.KeyboardEvent) => {
    const next = nextFocusIndex(active, e.key, tabs.length);
    if (next !== active) {
      e.preventDefault();
      setActive(next);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <>
      <ChapterIntro title="L2 · 组件设计：无障碍与受控组件" lecture="docs/L2-03-组件设计与无障碍.md"
        points={['原生语义优先，aria 是补丁', 'roving tabindex + 方向键/Home/End', '受控 = 父持有权威值，子只发意图']} />
      <section className="card">
        <h3>① Tablist 键盘导航（← → / Home / End）</h3>
        <div role="tablist" aria-label="订单视图" style={{ display: 'flex', gap: 6 }}>
          {tabs.map((t, i) => (
            <button key={t} ref={(el) => { tabRefs.current[i] = el; }} role="tab"
              aria-selected={active === i} tabIndex={active === i ? 0 : -1}
              className={active === i ? 'primary' : ''}
              onClick={() => setActive(i)} onKeyDown={onTabKey}>{t}</button>
          ))}
        </div>
        <div role="tabpanel" className="hint" style={{ marginTop: 10 }}>当前面板：{tabs[active]}</div>
      </section>
      <section className="card">
        <h3>② aria-live 播报</h3>
        <button className="primary" onClick={() => setLiveMsg(`订单已批准（${new Date().toLocaleTimeString()}）`)}>批准订单</button>
        <p aria-live="polite" className="hint">{liveMsg || '（批准后读屏会播报此处）'}</p>
      </section>
      <section className="card">
        <h3>③ 受控输入：父组件钳制（输入 999 试试）</h3>
        <label id={ids.label} htmlFor={ids.input}>订货数量（0–100）</label>
        <div className="row" style={{ marginTop: 6 }}>
          <input id={ids.input} value={qty} aria-describedby={ids.hint} inputMode="numeric"
            onChange={(e) => {
              const next = clampControlled(e.target.value, 0, 100, qty);
              setQtyMsg(String(next) !== e.target.value ? `父组件修正：${e.target.value} → ${next}` : '');
              setQty(next);
            }} />
          <span>父组件权威值：<strong>{qty}</strong></span>
        </div>
        <p id={ids.hint} className="hint">超过 100 被修正。{qtyMsg} aria 引用自检缺失：{missing.join(', ') || '无'}（故意漏一个演示）。</p>
      </section>
    </>
  );
}
