import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOrders, setMockConfig, transitionOrder, type Order, type OrderStatus } from '@lab/mock-api';
import { ChapterIntro } from '../../components/ChapterIntro';
import { OrderTable } from '../../components/OrderTable';
import { STATUS_OPTIONS } from '../../components/StatusBadge';
import { useCounterStore } from '../../stores/counter';
import { addBy, dec, inc, reset, type AppDispatch, type RootState } from '../../stores/redux';

/**
 * ch03 状态管理分层（面试高频，先分清再选库）：
 * 1) 组件局部状态：useState（表单输入、开关）——不要一上来就全局化。
 * 2) 客户端全局状态：Zustand（登录态、计数器、UI 偏好）。
 * 3) 服务端状态：React Query（订单列表）——它本质是「缓存 + 同步」问题：
 *    缓存、失效、重试、竞态、后台刷新，类比后端 Redis 缓存 + 失效策略。
 *    把接口数据塞进 Redux/Zustand 手工维护，是最常见的架构误判。
 *
 * 何时才需要 Redux：大型团队需要强约束（单向数据流、action 审计）、
 * 时间旅行调试、复杂中间件（saga/observable）、已有 Redux 生态资产。
 * 中小项目 Zustand（客户端）+ React Query（服务端）通常足够，
 * 样板量对比见下方两个计数器。
 */
function ReduxCounter() {
  const count = useSelector((s: RootState) => s.counter.count);
  const dispatch = useDispatch<AppDispatch>();
  return (
    <div className="row">
      <strong>Redux Toolkit：{count}</strong>
      <button onClick={() => dispatch(dec())}>-1</button>
      <button onClick={() => dispatch(inc())}>+1</button>
      <button onClick={() => dispatch(addBy(10))}>+10</button>
      <button onClick={() => dispatch(reset())}>重置</button>
      <span className="hint">slice + store + Provider + useSelector/useDispatch</span>
    </div>
  );
}

export default function Ch03() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const zustandCount = useCounterStore((s) => s.count);
  const zustandInc = useCounterStore((s) => s.inc);
  const zustandDec = useCounterStore((s) => s.dec);

  // queryKey 是缓存键：参数变了就是新缓存条目；placeholderData 保留旧页避免闪烁
  const ordersQuery = useQuery({
    queryKey: ['orders', 'ch03', status, page],
    queryFn: () => fetchOrders({ status: status || undefined, page, pageSize: 8 }),
    placeholderData: (prev) => prev,
  });

  // mutation：写操作成功后失效相关缓存，列表自动重拉（类比写后删缓存）
  const transition = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'submit' | 'approve' | 'reject' | 'deliver' }) =>
      transitionOrder(id, action),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });

  const nextAction = (o: Order) =>
    o.status === 'DRAFT' ? { action: 'submit' as const, label: '提交' }
    : o.status === 'SUBMITTED' ? { action: 'approve' as const, label: '批准' }
    : o.status === 'APPROVED' ? { action: 'deliver' as const, label: '配送' }
    : null;

  return (
    <>
      <ChapterIntro
        title="ch03 状态管理"
        lecture="讲义 ch03（与 Vue 版同场景：订单列表 + 计数器对照 Pinia）"
        points={[
          '三层状态：useState（局部）/ Zustand（客户端全局）/ React Query（服务端缓存）',
          'React Query：queryKey 缓存、invalidate 失效、自动重试、错误态、旧数据占位',
          '错误模拟：点「下一次请求失败」再刷新，看错误态与重试恢复',
          'Redux Toolkit 对照区块：同功能样板量对比 + 何时才需要 Redux',
        ]}
      />
      <div className="card">
        <h3>计数器对照：Zustand vs Redux Toolkit</h3>
        <div className="row">
          <strong>Zustand：{zustandCount}</strong>
          <button onClick={zustandDec}>-1</button>
          <button onClick={zustandInc}>+1</button>
          <span className="hint">一个 create() 就够，无需 Provider</span>
        </div>
        <ReduxCounter />
        <p className="hint">
          结论：功能等价时 Zustand 样板少一个数量级。Redux 的价值在大型团队的强约束、
          action 审计与时间旅行调试、复杂中间件链——没有这些需求时上 Redux 是过度设计，
          类比小项目硬上微服务全家桶。
        </p>
      </div>
      <div className="card">
        <h3>订单列表（React Query）</h3>
        <div className="row">
          <select value={status} onChange={(e) => { setStatus(e.target.value as OrderStatus | ''); setPage(1); }}>
            <option value="">全部状态</option>
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button onClick={() => ordersQuery.refetch()}>刷新（缓存失效重拉）</button>
          <button onClick={() => { setMockConfig({ failNext: true }); ordersQuery.refetch(); }}>
            模拟下一次请求失败
          </button>
          <span className="hint">
            {ordersQuery.isFetching ? '请求中…' : `共 ${ordersQuery.data?.total ?? 0} 条`}
            {ordersQuery.dataUpdatedAt > 0 && ` · 数据更新于 ${new Date(ordersQuery.dataUpdatedAt).toLocaleTimeString()}`}
          </span>
        </div>
        {ordersQuery.isError && (
          <p className="error">
            加载失败：{(ordersQuery.error as Error).message}
            <button onClick={() => ordersQuery.refetch()} style={{ marginLeft: 10 }}>重试</button>
          </p>
        )}
        {transition.isError && <p className="error">状态迁移失败：{(transition.error as Error).message}</p>}
        <OrderTable orders={ordersQuery.data?.list ?? []} loading={ordersQuery.isLoading} />
        <div className="row" style={{ marginTop: 10 }}>
          <span className="hint">对本页订单执行下一步状态迁移（成功后自动失效缓存刷新）：</span>
          {(ordersQuery.data?.list ?? []).slice(0, 3).map((o) => {
            const next = nextAction(o);
            return next ? (
              <button key={o.id} disabled={transition.isPending}
                onClick={() => transition.mutate({ id: o.id, action: next.action })}>
                {o.no} {next.label}
              </button>
            ) : null;
          })}
        </div>
        <div className="row">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>上一页</button>
          <span>第 {page} 页</span>
          <button disabled={(ordersQuery.data?.list.length ?? 0) < 8} onClick={() => setPage((p) => p + 1)}>下一页</button>
          <span className="hint">切回看过的页在 staleTime 内直接命中缓存，不发请求（看「请求中」是否出现）。</span>
        </div>
      </div>
    </>
  );
}
