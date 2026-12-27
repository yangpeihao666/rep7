import { useState, type ReactNode } from 'react';
import { DISHES, STORES, type OrderStatus } from '@lab/mock-api';
import { ChapterIntro } from '../../components/ChapterIntro';
import { StatusBadge } from '../../components/StatusBadge';

/**
 * ch07 TypeScript 进阶（Java 泛型经验可直接迁移，差异在结构化类型）：
 * - 泛型 hook/组件：类型参数由调用处推断，类比 Java 泛型方法；
 *   区别：TS 是结构化类型（duck typing），形状对上即可，不看类名/继承。
 * - 联合类型状态机：OrderStatus 是字符串字面量联合，switch 穷尽检查
 *   用 never 兜底——加新状态时编译器逼你补齐所有分支（类比 Java 枚举 switch）。
 * - 类型守卫：运行时判断把 unknown/联合类型收窄，类比 instanceof 模式匹配。
 * - 判别联合（discriminated union）：用共同字段 kind 区分变体，
 *   是 TS 建模「多态结果」的惯用法，替代类继承体系。
 */

/** 泛型 hook：本地存储状态，T 由初始值推断。 */
function useLocalState<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch { return initial; }
  });
  const set = (v: T) => {
    setValue(v);
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 忽略配额错误 */ }
  };
  return [value, set];
}

/** 泛型组件：列表渲染器，items/renderItem 的类型自动对齐。 */
function GenericList<T extends { id: number }>({
  items, renderItem,
}: {
  items: T[];
  renderItem: (item: T) => ReactNode;
}) {
  return <ul>{items.map((it) => <li key={it.id}>{renderItem(it)}</li>)}</ul>;
}

/** 联合类型状态机：穷尽 switch，default 的 never 保证漏分支即编译错误。 */
function nextActions(status: OrderStatus): string[] {
  switch (status) {
    case 'DRAFT': return ['submit（提交）'];
    case 'SUBMITTED': return ['approve（批准）', 'reject（驳回）'];
    case 'APPROVED': return ['deliver（配送）'];
    case 'REJECTED': return ['（终态）'];
    case 'DELIVERED': return ['（终态）'];
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

/** 判别联合：请求结果三态，kind 字段判别，分支内类型自动收窄。 */
type FetchResult =
  | { kind: 'loading' }
  | { kind: 'success'; count: number }
  | { kind: 'error'; message: string };

function describeResult(r: FetchResult): string {
  switch (r.kind) {
    case 'loading': return '加载中…';
    case 'success': return `成功，${r.count} 条`; // 此处 r 已收窄，r.count 合法
    case 'error': return `失败：${r.message}`;
  }
}

/** 类型守卫：把 unknown 收窄成 OrderStatus（运行时校验 + 编译期收窄）。 */
const ALL_STATUS: OrderStatus[] = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'DELIVERED'];
function isOrderStatus(v: unknown): v is OrderStatus {
  return typeof v === 'string' && (ALL_STATUS as string[]).includes(v);
}

export default function Ch07() {
  const [status, setStatus] = useState<OrderStatus>('SUBMITTED');
  const [note, setNote] = useLocalState<string>('react-lab-ch07-note', '');
  const [rawInput, setRawInput] = useState('APPROVED');
  const [result, setResult] = useState<FetchResult>({ kind: 'loading' });

  return (
    <>
      <ChapterIntro
        title="ch07 TypeScript"
        lecture="讲义 ch07（与 Vue 版同场景：泛型列表 + 状态机）"
        points={[
          '泛型 hook（useLocalState<T>）与泛型组件（GenericList<T>），类型由调用处推断',
          '联合类型状态机：OrderStatus 穷尽 switch + never 兜底，漏分支编译报错',
          '判别联合建模三态结果；类型守卫把 unknown 收窄（接口返回先校验再用）',
          'TS 结构化类型 vs Java 名义类型：形状对上即可，不看继承关系',
        ]}
      />
      <div className="card">
        <h3>状态机（联合类型 + 穷尽检查）</h3>
        <div className="row">
          {ALL_STATUS.map((s) => (
            <button key={s} className={s === status ? 'primary' : ''} onClick={() => setStatus(s)}>{s}</button>
          ))}
          <StatusBadge status={status} />
          <span className="hint">合法动作：{nextActions(status).join(' / ')}</span>
        </div>
        <div className="row">
          <label>类型守卫校验任意输入：
            <input value={rawInput} onChange={(e) => setRawInput(e.target.value)} />
          </label>
          {isOrderStatus(rawInput)
            ? <span className="ok">合法状态 <StatusBadge status={rawInput} /></span>
            : <span className="field-error">不是合法 OrderStatus（试试小写 approved 或乱打）</span>}
        </div>
      </div>
      <div className="card">
        <h3>泛型组件（同一组件渲染门店与菜品）</h3>
        <div className="row" style={{ alignItems: 'flex-start', gap: 40 }}>
          <div>
            <strong>门店</strong>
            <GenericList items={STORES} renderItem={(s) => `${s.code} ${s.name}（${s.region}）`} />
          </div>
          <div>
            <strong>菜品（前 5）</strong>
            <GenericList items={DISHES.slice(0, 5)} renderItem={(d) => `${d.name} ¥${d.price}`} />
          </div>
        </div>
        <p className="hint">renderItem 的参数类型自动推断为 Store / Dish，写错字段名编译即报错。</p>
      </div>
      <div className="card">
        <h3>泛型 hook + 判别联合</h3>
        <div className="row">
          <label>持久化笔记（localStorage）：
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="刷新页面还在" />
          </label>
        </div>
        <div className="row">
          <button onClick={() => setResult({ kind: 'loading' })}>loading 态</button>
          <button onClick={() => setResult({ kind: 'success', count: 72 })}>success 态</button>
          <button onClick={() => setResult({ kind: 'error', message: '模拟网络失败' })}>error 态</button>
          <strong>{describeResult(result)}</strong>
        </div>
      </div>
    </>
  );
}
