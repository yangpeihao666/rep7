import { Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';

/** 管理页：被 RequireAuth 守卫保护（见 router.tsx）。未登录根本进不来。 */
export default function Admin() {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="card">
      <h3>管理页（守卫通过）</h3>
      <p>当前用户：{user}。你能看到这页，说明 Zustand 登录态非空、守卫放行。</p>
      <p className="hint">
        在左侧点「退出」再刷新本页，会被重定向回列表——守卫在每次路由渲染时检查。
        记住：前端守卫防君子不防小人，接口鉴权必须在服务端做。
      </p>
      <Link to="/ch04-routing">← 回订单列表</Link>
    </div>
  );
}
