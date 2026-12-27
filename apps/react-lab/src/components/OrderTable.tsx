import type { Order } from '@lab/mock-api';
import { StatusBadge } from './StatusBadge';

/**
 * 订单表格（展示组件 / dumb component）：只收 props、只抛回调，
 * 不自己发请求——类比后端的 VO 渲染层。数据获取放在页面（容器组件），
 * 这样表格可被 ch03/ch04 复用，也最容易写单测（喂假数据断言渲染）。
 */
export interface OrderTableProps {
  orders: Order[];
  loading?: boolean;
  onRowClick?: (order: Order) => void;
}

export function OrderTable({ orders, loading, onRowClick }: OrderTableProps) {
  if (loading && orders.length === 0) return <p className="hint">加载中…</p>;
  if (orders.length === 0) return <p className="hint">暂无订单</p>;
  return (
    <table className="table">
      <thead>
        <tr>
          <th>单号</th><th>门店</th><th>状态</th><th>总额（¥）</th><th>创建时间</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => (
          // key 必须用稳定唯一 id，不能用数组下标：下标在增删/排序时会错位复用 DOM
          <tr key={o.id} onClick={() => onRowClick?.(o)} className={onRowClick ? 'clickable' : ''}>
            <td>{o.no}</td>
            <td>{o.storeName}</td>
            <td><StatusBadge status={o.status} /></td>
            <td className="num">{o.total.toLocaleString()}</td>
            <td>{o.createdAt.slice(0, 10)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
