import { NavLink, Outlet } from 'react-router-dom';
import { useAuthStore } from './stores/auth';

/**
 * 布局组件：左侧章节导航 + <Outlet /> 渲染当前路由页面。
 * Outlet 类比后端模板的「内容占位符」/ Spring MVC 布局里的 body 区域。
 * NavLink 自带 active 类名（当前路由高亮），普通 Link 没有。
 */
const CHAPTERS = [
  ['/ch01-reactivity', 'ch01 响应式与渲染'],
  ['/ch02-components', 'ch02 组件与表单'],
  ['/ch03-state', 'ch03 状态管理'],
  ['/ch04-routing', 'ch04 路由与 URL 状态'],
  ['/ch05-forms', 'ch05 复杂表单'],
  ['/ch06-performance', 'ch06 性能优化'],
  ['/ch07-typescript', 'ch07 TypeScript'],
  ['/ch08-testing', 'ch08 测试'],
] as const;

export default function App() {
  // 选择器订阅：只有 user 变化时 App 才重渲染（Zustand 的细粒度订阅）
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>React 实验室</h2>
        <div className="sub">Java 后端学 React 深挖 · 与 Vue 版同名同场景</div>
        <nav>
          {CHAPTERS.map(([path, label]) => (
            <NavLink key={path} to={path} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="auth">
          {user ? (
            <>已登录：{user} <button onClick={logout}>退出</button></>
          ) : (
            <>未登录 <button onClick={() => login('山下')}>模拟登录</button></>
          )}
          <p>登录态在 Zustand store 里，ch04 管理页守卫会用到。</p>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
