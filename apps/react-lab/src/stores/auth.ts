import { create } from 'zustand';

/**
 * Zustand 登录态 store。
 * 对比 Java：相当于一个单例 Bean 持有会话状态，但订阅粒度是「选择器」：
 * 组件用 useAuthStore(s => s.user) 只订阅 user，user 不变就不重渲染。
 * 这是 Zustand 相对「一个大 Context」的核心优势——Context 值一变，
 * 所有消费者全重渲染；Zustand 按选择器结果做 Object.is 比较后才通知。
 */
export interface AuthState {
  user: string | null;
  login: (name: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  login: (name) => set({ user: name }),
  logout: () => set({ user: null }),
}));

/** 组件外读取（如路由守卫）：getState() 不订阅，类比直接读单例字段。 */
export const isLoggedIn = () => useAuthStore.getState().user !== null;
