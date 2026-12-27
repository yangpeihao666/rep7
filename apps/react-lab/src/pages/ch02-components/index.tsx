import { useRef, useState, type FormEvent } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { Modal } from '../../components/Modal';
import { usePagination } from '../../hooks/usePagination';

/**
 * ch02 组件通信与表单：
 * - props 向下、回调向上：父传数据给子（props 只读），子通过调用父传的函数
 *   把事件报回去。类比后端：props = 方法入参，回调 = 函数式接口/监听器。
 * - children = 插槽（见 Modal 组件）。
 * - 受控表单：input 的 value 绑 state，每次输入都进 React 渲染循环；
 *   适合实时校验/联动。非受控：用 ref 直接读 DOM 值，提交时才取；
 *   适合简单表单、文件上传。类比：受控像每次按键都同步到服务端会话，
 *   非受控像提交时才读请求参数。
 * - 自定义 hook：抽逻辑复用（usePagination），没有实例、靠 hook 槽位存状态。
 */
function CounterButton({ label, onStep }: { label: string; onStep: (delta: number) => void }) {
  return (
    <span className="row" style={{ display: 'inline-flex' }}>
      <button onClick={() => onStep(-1)}>-</button>
      <span>{label}</span>
      <button onClick={() => onStep(1)}>+</button>
    </span>
  );
}

export default function Ch02() {
  const [qty, setQty] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  // 受控表单
  const [controlledName, setControlledName] = useState('');
  // 非受控表单：ref 直达 DOM 节点，不进渲染循环
  const uncontrolledRef = useRef<HTMLInputElement>(null);
  const [submitted, setSubmitted] = useState('');
  const pager = usePagination(10);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault(); // 阻止浏览器默认整页刷新提交
    setSubmitted(`受控值=「${controlledName}」，非受控值=「${uncontrolledRef.current?.value ?? ''}」`);
  };

  return (
    <>
      <ChapterIntro
        title="ch02 组件与表单"
        lecture="讲义 ch02（与 Vue 版同场景：数量步进 + 表单 + 弹窗）"
        points={[
          'props 只读向下传，回调向上报事件；子组件不直接改父组件 state',
          'children 插槽组合（Modal 外框复用、内容自定）',
          '受控（value+onChange）vs 非受控（useRef 读 DOM）表单',
          '自定义 hook 复用带状态的逻辑（usePagination）',
        ]}
      />
      <div className="card">
        <h3>props / 回调：数量步进</h3>
        <CounterButton label={`数量 ${qty}`} onStep={(d) => setQty((q) => Math.max(1, q + d))} />
        <p className="hint">子组件只抛 delta，qty 的唯一数据源在父组件——单向数据流。</p>
      </div>
      <div className="card">
        <h3>受控 vs 非受控表单</h3>
        <form onSubmit={onSubmit}>
          <div className="row">
            <label>受控：<input value={controlledName} onChange={(e) => setControlledName(e.target.value)} placeholder="每敲一键都重渲染" /></label>
            <span className="hint">实时值：{controlledName || '（空）'}，长度 {controlledName.length}</span>
          </div>
          <div className="row">
            <label>非受控：<input ref={uncontrolledRef} defaultValue="" placeholder="提交时才读 DOM" /></label>
            <button type="submit" className="primary">提交</button>
          </div>
        </form>
        {submitted && <p className="ok">{submitted}</p>}
      </div>
      <div className="card">
        <h3>children 演示（Modal）+ 自定义 hook（usePagination）</h3>
        <div className="row">
          <button onClick={() => setModalOpen(true)}>打开弹窗</button>
          <span className="hint">
            分页 hook：当前第 {pager.page} 页
            <button onClick={pager.prev} disabled={!pager.canPrev}>上一页</button>
            <button onClick={() => { pager.setTotal(72); pager.next(); }}>下一页（先 setTotal(72)）</button>
            共 {pager.totalPages} 页
          </span>
        </div>
      </div>
      <Modal open={modalOpen} title="children 插槽演示" onClose={() => setModalOpen(false)}>
        <p>这段内容是调用方通过 children 塞进来的，Modal 只负责外框。</p>
        <p className="hint">当前数量 qty = {qty}（父组件状态，弹窗里直接读）</p>
        <button className="primary" onClick={() => setModalOpen(false)}>知道了</button>
      </Modal>
    </>
  );
}
