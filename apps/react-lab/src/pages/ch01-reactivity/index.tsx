import { memo, useEffect, useMemo, useState } from 'react';
import { DISHES } from '@lab/mock-api';
import { ChapterIntro } from '../../components/ChapterIntro';
import { useRenderCount } from '../../hooks/useRenderCount';

/**
 * ch01 响应式与渲染模型（React 与 Vue 最根本的差异）：
 * - Vue：响应式代理追踪依赖，改数据 → 精确更新用到它的 DOM。
 * - React：没有依赖追踪。state 变化 → 组件函数整段重新执行（重渲染），
 *   生成新虚拟 DOM 后 diff，只把变化落到真实 DOM。
 *   类比：Vue 像 MyBatis 的脏检查增量更新；React 像每次全量重算报表再 diff。
 * - 所以 React 的优化主线是「减少重渲染 / 让重渲染便宜」，而不是「别改数据」。
 * - 不可变更新：setState 必须传新引用，React 用 Object.is 判断变没变；
 *   直接 push 数组再 set 同一个引用 = 没变 = 不重渲染（后端同学最常踩的坑）。
 * - memo 误用：给便宜组件套 memo、或 props 每次都是新对象/新函数时，
 *   memo 比较本身的成本 > 省下的渲染，纯属仪式感。见 ch06 对照演示。
 */
const ExpensiveChild = memo(function ExpensiveChild({ label }: { label: string }) {
  const renders = useRenderCount();
  return (
    <p>
      memo 子组件（label={label}）<span className="render-tag">渲染 {renders} 次</span>
      <span className="hint"> 父组件改无关 state 时它不重渲染（props 没变）。</span>
    </p>
  );
});

export default function Ch01() {
  const renders = useRenderCount();
  const [count, setCount] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [cart, setCart] = useState<string[]>([]);
  const [now, setNow] = useState('');

  // useMemo：缓存派生计算。依赖不变就复用上次结果。
  // 误用警示：筛选 10 条菜品这种微秒级计算根本不需要 useMemo，
  // 这里是演示写法；真正的判据是「计算贵不贵 / 结果引用要不要稳定」。
  const filtered = useMemo(
    () => DISHES.filter((d) => d.name.includes(keyword)),
    [keyword],
  );

  // useEffect：渲染之后执行的副作用（订阅、定时器、手动 DOM）。
  // 返回的清理函数在下次 effect 前和卸载时执行——类比 try-with-resources。
  // 注意：数据请求现在更推荐 React Query（ch03），裸 useEffect 要自己处理竞态/取消。
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const addToCart = (name: string) => {
    // ✅ 不可变更新：新数组引用。❌ cart.push(name); setCart(cart) 不会重渲染。
    setCart((prev) => [...prev, name]);
  };

  return (
    <>
      <ChapterIntro
        title="ch01 响应式与渲染"
        lecture="讲义 ch01（与 Vue 版同场景：计数器 + 菜品筛选）"
        points={[
          'useState：state 变化 → 组件函数重新执行 → diff 后更新 DOM；没有 Vue 式依赖追踪',
          '不可变更新：必须传新引用（[...arr] / {...obj}），直接改原对象 React 察觉不到',
          'useMemo 缓存派生值、useEffect 管副作用；memo 不是免费午餐，误用反增成本',
          '观察下方渲染计数：点计数器时，本页重渲染、memo 子组件不重渲染',
        ]}
      />
      <div className="card">
        <h3>计数器 + 渲染计数 <span className="render-tag">本页渲染 {renders} 次</span></h3>
        <div className="row">
          <button onClick={() => setCount((c) => c - 1)}>-1</button>
          <strong>{count}</strong>
          <button onClick={() => setCount((c) => c + 1)}>+1</button>
          <span className="hint">函数式更新 setCount(c =&gt; c+1) 避免闭包旧值；当前时间 {now}（useEffect 定时器，每秒触发一次重渲染）</span>
        </div>
        <ExpensiveChild label="固定文案" />
      </div>
      <div className="card">
        <h3>菜品筛选（useMemo 派生）+ 购物车（不可变更新）</h3>
        <div className="row">
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="筛选菜品名，如：饭" />
          <span className="hint">命中 {filtered.length} / {DISHES.length}；购物车 {cart.length} 件{cart.length > 0 && `：${cart.join('、')}`}</span>
          {cart.length > 0 && <button onClick={() => setCart([])}>清空</button>}
        </div>
        <ul>
          {filtered.map((d) => (
            <li key={d.id}>
              {d.name} ¥{d.price.toLocaleString()}/{d.unit}{' '}
              <button onClick={() => addToCart(d.name)}>加入购物车</button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
