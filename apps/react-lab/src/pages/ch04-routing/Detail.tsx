import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchOrder } from '@lab/mock-api';
import { StatusBadge } from '../../components/StatusBadge';

/** 订单详情：useParams 读路径参数；返回用 navigate(-1) 走历史栈，列表的 URL 状态自动恢复。 */
export default function Detail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const orderId = Number(id);
  const query = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => fetchOrder(orderId),
    enabled: Number.isInteger(orderId) && orderId > 0,
  });

  if (query.isLoading) return <p className="hint">加载中…</p>;
  if (query.isError || !query.data) {
    return (
      <div className="card">
        <p className="error">订单加载失败：{(query.error as Error | null)?.message ?? '不存在'}</p>
        <Link to="/ch04-routing">← 回列表</Link>
      </div>
    );
  }
  const o = query.data;
  return (
    <div className="card">
      <h3>{o.no} <StatusBadge status={o.status} /></h3>
      <p className="hint">门店：{o.storeName} · 创建：{o.createdAt.slice(0, 19).replace('T', ' ')}{o.remark && ` · 备注：${o.remark}`}</p>
      <table className="table">
        <thead><tr><th>菜品</th><th>单价</th><th>数量</th><th>行金额</th></tr></thead>
        <tbody>
          {o.items.map((it) => (
            <tr key={it.dishId}>
              <td>{it.name}</td><td className="num">¥{it.price.toLocaleString()}</td>
              <td className="num">{it.qty}</td><td className="num">¥{it.amount.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p><strong>总额：¥{o.total.toLocaleString()}</strong>（服务端计算，前端只展示）</p>
      <div className="row">
        <button onClick={() => navigate(-1)}>← 返回（恢复列表筛选/页码）</button>
        <Link to="/ch04-routing">回列表（重置筛选）</Link>
      </div>
    </div>
  );
}
