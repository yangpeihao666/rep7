import { NavLink, Outlet } from 'react-router-dom';
import { useAuthStore } from './stores/auth';

/**
 * 布局组件：左侧章节导航 + <Outlet /> 渲染当前路由页面。
 * Outlet 类比后端模板的「内容占位符」/ Spring MVC 布局里的 body 区域。
 * NavLink 自带 active 类名（当前路由高亮），普通 Link 没有。
 */
// 三层地图：L1 入门（九章）→ L2 进阶 → L3 深入/实战，与 docs/学习路线.md 一致
const GROUPS = [
  { level: 'L1 入门', items: [
    ['/ch01-reactivity', 'ch01 响应式与渲染'],
    ['/ch02-components', 'ch02 组件与表单'],
    ['/ch03-state', 'ch03 状态管理'],
    ['/ch04-routing', 'ch04 路由与 URL 状态'],
    ['/ch05-forms', 'ch05 复杂表单'],
    ['/ch06-performance', 'ch06 性能优化'],
    ['/ch07-typescript', 'ch07 TypeScript'],
    ['/ch08-testing', 'ch08 测试'],
  ]},
  { level: 'L2 进阶', items: [
    ['/l2-css', 'CSS 布局专题'],
    ['/l2-browser', '渲染管线与事件循环'],
    ['/l2-a11y', '无障碍与受控组件'],
    ['/l2-security', '前端安全 XSS/CSRF'],
  ]},
  { level: 'L3 深入/实战', items: [
    ['/l3-mini-vue', '手写迷你 Vue'],
    ['/l3-mini-react', '迷你 React diff/Hooks'],
    ['/l3-perf', '性能剖析实测'],
    ['/l3-ssr', 'SSR 与水合'],
    ['/l3-state-machine', '状态机审批流'],
  ]},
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
          {GROUPS.map((g) => (
            <div key={g.level}>
              <div className="nav-level">{g.level}</div>
              {g.items.map(([path, label]) => (
                <NavLink key={path} to={path} className={({ isActive }) => (isActive ? 'active' : '')}>
                  {label}
                </NavLink>
              ))}
            </div>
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
