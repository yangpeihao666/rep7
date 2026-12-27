import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider as ReduxProvider } from 'react-redux';
import { router } from './router';
import { reduxStore } from './stores/redux';
import './index.css';

/**
 * 入口装配（类比 Spring Boot 的 main + Bean 注册）：
 * - QueryClient：服务端状态缓存（订单列表等接口数据），全局单例；
 *   staleTime 30s 表示数据 30 秒内视为新鲜、不重复请求。
 * - RouterProvider：注入路由表。
 * - ReduxProvider：仅供 ch03 对照区块用；Zustand 不需要 Provider
 *   （store 是模块单例，hook 直接订阅）——这是两者装配成本的直观差异。
 * - StrictMode：开发环境故意双调用渲染/effect，帮你暴露副作用不纯的问题，
 *   生产构建自动关闭。看到渲染计数翻倍、effect 跑两次，先想它。
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ReduxProvider store={reduxStore}>
        <RouterProvider router={router} />
      </ReduxProvider>
    </QueryClientProvider>
  </StrictMode>,
);
