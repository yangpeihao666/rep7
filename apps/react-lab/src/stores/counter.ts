import { create } from 'zustand';

/** Zustand 版计数器：状态 + 动作写在一起，set 做浅合并（不可变更新）。 */
export interface CounterState {
  count: number;
  inc: () => void;
  dec: () => void;
  reset: () => void;
}

export const useCounterStore = create<CounterState>((set) => ({
  count: 0,
  // 函数式 set 拿到最新 state，避免闭包捕获旧值（stale closure）
  inc: () => set((s) => ({ count: s.count + 1 })),
  dec: () => set((s) => ({ count: s.count - 1 })),
  reset: () => set({ count: 0 }),
}));
