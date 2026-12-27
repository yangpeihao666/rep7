import { useMemo, useState } from 'react';
import { ChapterIntro } from '../../components/ChapterIntro';
import { breakpointForWidth, compareSpecificity, gridColumns, specificity, stackingOrder } from '@lab/lab-core';

/**
 * L2 CSS 布局专题（React 版，与 Vue 版同题对照；核心计算共用 @lab/lab-core）。
 * 双边实现的理由：布局原理框架无关，但样式工程习惯不同（Vue scoped vs React 内联/CSS Modules），
 * 面试常问；同逻辑双写法对照才看得出差异只在写法层。
 */
export default function L2Css() {
  const [justify, setJustify] = useState('space-between');
  const [align, setAlign] = useState('center');
  const [direction, setDirection] = useState('row');
  const [gap, setGap] = useState(12);
  const [containerW, setContainerW] = useState(720);
  const [minCol, setMinCol] = useState(180);
  const [selA, setSelA] = useState('#nav .item a');
  const [selB, setSelB] = useState('.menu .item.active span');
  const cols = gridColumns(containerW, minCol, 16);
  const specA = useMemo(() => specificity(selA), [selA]);
  const specB = useMemo(() => specificity(selB), [selB]);
  const cmp = compareSpecificity(specA, specB);
  const stack = stackingOrder([
    { name: '弹窗内按钮 z=9999（祖先 z=1）', contextZ: 1, z: 9999 },
    { name: '页眉 z=2', contextZ: 2, z: 2 },
    { name: '普通卡片 z=0', contextZ: 0, z: 0 },
  ]);
  const box: React.CSSProperties = { background: '#dbeafe', border: '1px solid #93c5fd', borderRadius: 8, padding: '10px 14px', fontSize: 14 };

  return (
    <>
      <ChapterIntro title="L2 · CSS 布局：Flex / Grid / 响应式 / 层叠上下文" lecture="docs/L2-01-CSS布局.md"
        points={['Flex 一维、Grid 二维', '响应式 = 移动优先 + 断点覆盖', 'z-index 只在同一层叠上下文内有效']} />
      <section className="card">
        <h3>① Flex playground</h3>
        <div className="row">
          <label>direction <select value={direction} onChange={(e) => setDirection(e.target.value)}>
            <option>row</option><option>column</option><option>row-reverse</option></select></label>
          <label>justify <select value={justify} onChange={(e) => setJustify(e.target.value)}>
            <option>flex-start</option><option>center</option><option>space-between</option><option>space-around</option></select></label>
          <label>align <select value={align} onChange={(e) => setAlign(e.target.value)}>
            <option>stretch</option><option>center</option><option>flex-end</option></select></label>
          <label>gap {gap}px <input type="range" min={0} max={40} value={gap} onChange={(e) => setGap(+e.target.value)} /></label>
        </div>
        <div style={{ display: 'flex', flexDirection: direction as never, justifyContent: justify, alignItems: align, gap, border: '1px dashed #c9ced6', borderRadius: 8, padding: 12, minHeight: 110 }}>
          {[1, 2, 3, 4].map((n) => <div key={n} style={{ ...box, height: 36 + n * 10 }}>{n}</div>)}
        </div>
        <p className="hint">React 内联样式是对象、驼峰命名；动态值方便，但无伪类/媒体查询——工程里多用 CSS Modules/Tailwind 补。</p>
      </section>
      <section className="card">
        <h3>② Grid + 响应式</h3>
        <div className="row">
          <label>容器宽 {containerW}px <input type="range" min={320} max={1000} step={20} value={containerW} onChange={(e) => setContainerW(+e.target.value)} /></label>
          <label>最小列宽 {minCol}px <input type="range" min={120} max={300} step={20} value={minCol} onChange={(e) => setMinCol(+e.target.value)} /></label>
          <span className="badge badge-approved">{breakpointForWidth(containerW)} · {cols} 列</span>
        </div>
        <div style={{ display: 'grid', gap: 16, width: containerW, maxWidth: '100%', gridTemplateColumns: `repeat(auto-fit, minmax(${minCol}px, 1fr))`, border: '1px dashed #c9ced6', borderRadius: 8, padding: 12 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <div key={n} style={box}>门店 {n}</div>)}
        </div>
      </section>
      <section className="card">
        <h3>③ 层叠上下文与特异性</h3>
        <p className="hint">从底到顶：{stack.join(' → ')}。子元素 z=9999 也越不过祖先上下文。</p>
        <div className="row">
          <input value={selA} onChange={(e) => setSelA(e.target.value)} aria-label="选择器 A" /> <code>({specA.join(',')})</code>
          <span>vs</span>
          <input value={selB} onChange={(e) => setSelB(e.target.value)} aria-label="选择器 B" /> <code>({specB.join(',')})</code>
          <strong>{cmp > 0 ? 'A 胜' : cmp < 0 ? 'B 胜' : '平局：后写者胜'}</strong>
        </div>
      </section>
    </>
  );
}
