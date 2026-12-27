import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom';
import App from './App';
import { useAuthStore } from './stores/auth';

/**
 * 路由表：每章 lazy() 懒加载（代码分割）——首屏只下当前章的 JS，
 * 类比后端按需加载模块。Suspense 是懒加载期间的占位 UI。
 */
const Ch01 = lazy(() => import('./pages/ch01-reactivity'));
const Ch02 = lazy(() => import('./pages/ch02-components'));
const Ch03 = lazy(() => import('./pages/ch03-state'));
const Ch04 = lazy(() => import('./pages/ch04-routing'));
const Ch04Detail = lazy(() => import('./pages/ch04-routing/Detail'));
const Ch04Admin = lazy(() => import('./pages/ch04-routing/Admin'));
const Ch05 = lazy(() => import('./pages/ch05-forms'));
const Ch06 = lazy(() => import('./pages/ch06-performance'));
const Ch07 = lazy(() => import('./pages/ch07-typescript'));
const Ch08 = lazy(() => import('./pages/ch08-testing'));
// L2 进阶 / L3 深入：与 Vue 版同名路由对照，核心逻辑共用 @lab/lab-core
const L2Css = lazy(() => import('./pages/l2-css'));
const L2Browser = lazy(() => import('./pages/l2-browser'));
const L2A11y = lazy(() => import('./pages/l2-a11y'));
const L2Security = lazy(() => import('./pages/l2-security'));
const L3MiniVue = lazy(() => import('./pages/l3-mini-vue'));
const L3MiniReact = lazy(() => import('./pages/l3-mini-react'));
const L3Perf = lazy(() => import('./pages/l3-perf'));
const L3Ssr = lazy(() => import('./pages/l3-ssr'));
const L3StateMachine = lazy(() => import('./pages/l3-state-machine'));

const wrap = (node: ReactNode) => <Suspense fallback={<p className="hint">章节加载中…</p>}>{node}</Suspense>;

/**
 * 路由守卫演示：未登录访问 /ch04-routing/admin 时重定向回列表页，
 * 并把来源地址放进 state.from（登录后可跳回，类比 Spring Security 的 saved request）。
 * 注意：前端守卫只是体验层，真正的鉴权永远在服务端——后端同学最容易忘的点。
 */
function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  if (!user) return <Navigate to="/ch04-routing" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/ch01-reactivity" replace /> },
      { path: 'ch01-reactivity', element: wrap(<Ch01 />) },
      { path: 'ch02-components', element: wrap(<Ch02 />) },
      { path: 'ch03-state', element: wrap(<Ch03 />) },
      { path: 'ch04-routing', element: wrap(<Ch04 />) },
      { path: 'ch04-routing/orders/:id', element: wrap(<Ch04Detail />) },
      { path: 'ch04-routing/admin', element: wrap(<RequireAuth><Ch04Admin /></RequireAuth>) },
      { path: 'ch05-forms', element: wrap(<Ch05 />) },
      { path: 'ch06-performance', element: wrap(<Ch06 />) },
      { path: 'ch07-typescript', element: wrap(<Ch07 />) },
      { path: 'ch08-testing', element: wrap(<Ch08 />) },
      { path: 'l2-css', element: wrap(<L2Css />) },
      { path: 'l2-browser', element: wrap(<L2Browser />) },
      { path: 'l2-a11y', element: wrap(<L2A11y />) },
      { path: 'l2-security', element: wrap(<L2Security />) },
      { path: 'l3-mini-vue', element: wrap(<L3MiniVue />) },
      { path: 'l3-mini-react', element: wrap(<L3MiniReact />) },
      { path: 'l3-perf', element: wrap(<L3Perf />) },
      { path: 'l3-ssr', element: wrap(<L3Ssr />) },
      { path: 'l3-state-machine', element: wrap(<L3StateMachine />) },
      { path: '*', element: <p className="hint">页面不存在（404）</p> },
    ],
  },
]);
