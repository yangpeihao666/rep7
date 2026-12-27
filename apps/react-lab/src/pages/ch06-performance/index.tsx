import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchBigList } from '@lab/mock-api';
import { ChapterIntro } from '../../components/ChapterIntro';
import { useDebounce } from '../../hooks/useDebounce';
import { useRenderCount } from '../../hooks/useRenderCount';

/**
 * ch06 性能优化（先测量、后优化；渲染计数就是这里的「profiler」）：
 * 1) 虚拟列表：10000 行只渲染可视区 ~15 行。原理 = 滚动容器定高 +
 *    内层撑出总高度 + 可见行绝对定位偏移。类比后端分页/游标，
 *    只不过窗口随滚动连续滑动。生产环境可用 TanStack Virtual，
 *    这里手写是为了看清原理（面试能讲清 offset 计算）。
 * 2) 防抖：输入停顿后才过滤/请求。
 * 3) memo/useCallback 有效 vs 误用对照（下方三行子组件，点按钮看计数）：
 *    - 无 memo：父渲染 → 子必渲染；
 *    - memo + 稳定 props（useCallback）：父渲染、子不渲染 ✅；
 *    - memo + 内联新函数 props：每次 props 引用都变，memo 形同虚设 ❌
 *      （最常见的「套了 memo 却没用」）。
 */
const ROW_H = 36;
const VIEW_H = 320;

function VirtualList() {
  const [scrollTop, setScrollTop] = useState(0);
  const query = useQuery({
    queryKey: ['big-list', 10000],
    queryFn: () => fetchBigList(10000),
    staleTime: Infinity,
  });
  const rows = query.data ?? [];
  // 可见窗口：start/end 由 scrollTop 推导，上下各多渲染 3 行缓冲防白屏
  const start = Math.max(0, Math.floor(scrollTop / ROW_H) - 3);
  const end = Math.min(rows.length, Math.ceil((scrollTop + VIEW_H) / ROW_H) + 3);
  const visible = rows.slice(start, end);
  return (
    <div className="card">
      <h3>手写虚拟列表（10000 行，实际渲染 {visible.length} 行）</h3>
      {query.isLoading ? <p className="hint">加载 10000 条数据中…</p> : (
        <div className="virtual-box" style={{ height: VIEW_H }}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}>
          {/* 内层高度 = 总行数 × 行高，撑出真实滚动条 */}
          <div style={{ height: rows.length * ROW_H, position: 'relative' }}>
            {visible.map((r, i) => (
              <div key={r.id} className="virtual-row"
                style={{ top: (start + i) * ROW_H, height: ROW_H }}>
                <span>{r.label}</span><span>¥{r.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="hint">滚动试试：DOM 里永远只有 ~15 行。定高行是手写版的前提；变高行需要测量缓存，复杂度陡增。</p>
    </div>
  );
}

function PlainChild({ onPing }: { onPing: () => void }) {
  const renders = useRenderCount();
  return <p>① 无 memo 子组件 <span className="render-tag">渲染 {renders} 次</span> <button onClick={onPing}>ping</button></p>;
}
const MemoChild = memo(function MemoChild({ title, onPing }: { title: string; onPing: () => void }) {
  const renders = useRenderCount();
  return <p>{title} <span className="render-tag">渲染 {renders} 次</span> <button onClick={onPing}>ping</button></p>;
});

export default function Ch06() {
  const [tick, setTick] = useState(0);
  const [keyword, setKeyword] = useState('');
  const debounced = useDebounce(keyword, 400);
  const [filterRuns, setFilterRuns] = useState(0);
  const first = useRef(true);

  // 稳定回调：依赖为空，引用永不变 → memo 子组件能跳过渲染
  const stablePing = useCallback(() => setTick((t) => t + 1), []);

  const dishes = useMemo(
    () => ['牛肉饭', '拉面', '唐扬鸡块', '生姜烧肉', '沙拉', '味噌汤', '煎饺', '乌龙茶'],
    [],
  );
  const filtered = useMemo(() => dishes.filter((d) => d.includes(debounced)), [dishes, debounced]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setFilterRuns((n) => n + 1);
  }, [debounced]);

  return (
    <>
      <ChapterIntro
        title="ch06 性能优化"
        lecture="讲义 ch06（与 Vue 版同场景：万级列表 + 搜索防抖）"
        points={[
          '虚拟列表手写：定高行 + scrollTop 推导可见窗口，10000 行只渲染 ~15 行',
          '防抖：输入停顿 400ms 才执行过滤，数一数过滤执行次数',
          'memo/useCallback 有效与误用对照：用渲染计数证明，不靠感觉',
          '原则：先测量（渲染计数/Profiler）再优化；便宜组件套 memo 是仪式感',
        ]}
      />
      <VirtualList />
      <div className="card">
        <h3>防抖过滤</h3>
        <div className="row">
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="快速输入菜品名…" />
          <span className="hint">防抖值：「{debounced}」· 过滤实际执行 {filterRuns} 次 · 命中：{filtered.join('、') || '无'}</span>
        </div>
      </div>
      <div className="card">
        <h3>memo 对照实验（父组件 tick = {tick}）</h3>
        <div className="row">
          <button className="primary" onClick={() => setTick((t) => t + 1)}>让父组件重渲染（tick+1）</button>
          <span className="hint">连点几次，对比三行渲染计数。</span>
        </div>
        <PlainChild onPing={stablePing} />
        <MemoChild title="② memo + useCallback 稳定 props ✅" onPing={stablePing} />
        {/* ❌ 内联箭头函数每次渲染都是新引用，memo 的浅比较永远不相等 */}
        <MemoChild title="③ memo + 内联函数 props ❌（误用）" onPing={() => setTick((t) => t + 1)} />
        <p className="hint">
          预期：①③ 每次父渲染都跟着渲染，② 不动。结论：memo 必须与稳定的 props
          （useCallback/useMemo/模块常量）成套出现，单独套 memo 没有意义；
          反过来，子组件渲染很便宜时，三件套的比较成本可能比渲染本身还高。
        </p>
      </div>
    </>
  );
}
