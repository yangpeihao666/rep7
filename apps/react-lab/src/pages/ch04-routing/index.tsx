import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchOrders, type OrderStatus } from '@lab/mock-api';
import { ChapterIntro } from '../../components/ChapterIntro';
import { OrderTable } from '../../components/OrderTable';
import { STATUS_OPTIONS } from '../../components/StatusBadge';
import { useDebounce } from '../../hooks/useDebounce';
import { useEffect, useState } from 'react';

/**
 * ch04 路由与 URL 状态：
 * 列表筛选/分页同步到 URL searchParams —— URL 是状态的「可分享快照」：
 * 刷新不丢、能复制链接给同事、浏览器后退自动恢复（返回恢复）。
 * 类比后端：把查询条件放进 GET 参数而不是 Session。
 * 判据：刷新后应保留 / 能分享的状态进 URL；瞬时 UI 状态（弹窗开关）留 useState。
 */
export default function Ch04() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // URL 是唯一数据源：从 searchParams 读，不再另存一份 state（避免双写不一致）
  const keyword = searchParams.get('keyword') ?? '';
  const status = (searchParams.get('status') ?? '') as OrderStatus | '';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  // 输入框本地值 + 防抖后写 URL：避免每个按键都改 URL / 发请求
  const [input, setInput] = useState(keyword);
  const debounced = useDebounce(input, 400);
  useEffect(() => {
    if (debounced === keyword) return;
    const next = new URLSearchParams(searchParams);
    if (debounced) next.set('keyword', debounced); else next.delete('keyword');
    next.set('page', '1');
    setSearchParams(next, { replace: true }); // replace：打字不污染历史栈
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v); else next.delete(k);
    }
    setSearchParams(next);
  };

  const query = useQuery({
    queryKey: ['orders', 'ch04', keyword, status, page],
    queryFn: () => fetchOrders({ keyword: keyword || undefined, status: status || undefined, page, pageSize: 8 }),
    placeholderData: (prev) => prev,
  });
  const totalPages = Math.max(1, Math.ceil((query.data?.total ?? 0) / 8));

  return (
    <>
      <ChapterIntro
        title="ch04 路由与 URL 状态"
        lecture="讲义 ch04（与 Vue 版同场景：订单列表 → 详情 → 返回恢复）"
        points={[
          '筛选/分页同步 URL searchParams：刷新不丢、可分享、后退恢复',
          '点订单行进详情 /ch04-routing/orders/:id，返回后筛选与页码原样恢复',
          '守卫演示：未登录点「管理页」会被重定向回来（先在左侧模拟登录再试）',
          '路由懒加载：每章独立 chunk，首屏只下当前章代码',
        ]}
      />
      <div className="card">
        <div className="row">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="搜索单号/门店（防抖 400ms 写 URL）" />
          <select value={status} onChange={(e) => update({ status: e.target.value, page: '1' })}>
            <option value="">全部状态</option>
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <Link to="/ch04-routing/admin">管理页（需登录）→</Link>
          <span className="hint">当前 URL 参数：?{searchParams.toString() || '（空）'}</span>
        </div>
        {query.isError && <p className="error">加载失败：{(query.error as Error).message}</p>}
        <OrderTable
          orders={query.data?.list ?? []}
          loading={query.isLoading}
          onRowClick={(o) => navigate(`/ch04-routing/orders/${o.id}`)}
        />
        <div className="row" style={{ marginTop: 10 }}>
          <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>上一页</button>
          <span>第 {page} / {totalPages} 页（共 {query.data?.total ?? 0} 条）</span>
          <button disabled={page >= totalPages} onClick={() => update({ page: String(page + 1) })}>下一页</button>
        </div>
      </div>
    </>
  );
}
