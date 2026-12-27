import { useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import {
  EVENT_LABELS, SENIOR_THRESHOLD, allowedEvents, transition,
  type ApprovalEvent, type ApprovalState,
} from '@lab/lab-core';

/**
 * L3 状态机建模（React 版）：与 Vue 版同机对照，迁移表共用 @lab/lab-core。
 * React 里可用 useReducer 承载状态机——reducer 本质就是迁移函数。
 */
export default function L3StateMachine() {
  const [state, setState] = useState<ApprovalState>('DRAFT');
  const [amount, setAmount] = useState(5000);
  const [seniorApproved, setSeniorApproved] = useState(false);
  const [history, setHistory] = useState<string[]>(['初始状态 DRAFT']);
  const [lastReason, setLastReason] = useState('');
  const allowed = allowedEvents(state);
  const allEvents = Object.keys(EVENT_LABELS) as ApprovalEvent[];

  const send = (event: ApprovalEvent) => {
    const r = transition(state, event, { amount, seniorApproved });
    setLastReason(r.reason);
    setHistory((p) => [r.ok ? r.reason : `✗ ${r.reason}`, ...p]);
    if (r.ok) setState(r.state);
  };

  return (
    <>
      <ChapterIntro title="L3 · 状态机建模：审批流（React 版）" lecture="docs/L3-05-状态机建模.md"
        points={['迁移表+守卫，非法组合不存在', 'UI 只渲染 allowedEvents', 'useReducer 即迁移函数']} />
      <section className="card">
        <h3>审批流状态机</h3>
        <p>当前状态：<span className="badge badge-submitted">{state}</span></p>
        <div className="row">
          <label>金额 ¥<input type="number" value={amount} style={{ width: 130 }} onChange={(e) => setAmount(+e.target.value)} /></label>
          <label><input type="checkbox" checked={seniorApproved} onChange={(e) => setSeniorApproved(e.target.checked)} />
            上级已审批（&gt; ¥{SENIOR_THRESHOLD.toLocaleString()} 必需）</label>
          <button onClick={() => { setState('DRAFT'); setHistory(['初始状态 DRAFT']); setLastReason(''); }}>重置</button>
        </div>
        <h4>允许的事件</h4>
        <div className="row">
          {allowed.map((e) => <button key={e} className="primary" onClick={() => send(e)}>{EVENT_LABELS[e]}（{e}）</button>)}
          {!allowed.length && <span className="hint">终态：无允许事件</span>}
        </div>
        <h4>非法操作（建模层拦截）</h4>
        <div className="row">
          {allEvents.filter((x) => !allowed.includes(x)).map((e) => <button key={e} onClick={() => send(e)}>{EVENT_LABELS[e]}</button>)}
        </div>
        {lastReason && <p>{lastReason}</p>}
        <h4>迁移历史</h4>
        <pre>{history.join('\n')}</pre>
      </section>
    </>
  );
}
