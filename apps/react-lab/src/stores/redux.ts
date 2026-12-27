import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

/**
 * Redux Toolkit 对照实现：同一个计数器，看看样板量差异。
 * RTK 已经比老 Redux 简化很多（createSlice 自动生成 action/reducer，
 * 内部用 Immer 允许「看似可变」的写法），但仍需：slice + store + Provider
 * + useSelector/useDispatch + 类型导出。Zustand 版见 counter.ts，一共十几行。
 * 何时才需要 Redux：见 ch03 页面说明（大型团队强约束、时间旅行调试、
 * 复杂中间件链、已有 Redux 生态）。中小项目 Zustand + React Query 通常够了。
 */
const counterSlice = createSlice({
  name: 'counter',
  initialState: { count: 0 },
  reducers: {
    inc: (state) => { state.count += 1; }, // Immer 草稿：写法可变，产物不可变
    dec: (state) => { state.count -= 1; },
    addBy: (state, action: PayloadAction<number>) => { state.count += action.payload; },
    reset: (state) => { state.count = 0; },
  },
});

export const { inc, dec, addBy, reset } = counterSlice.actions;

export const reduxStore = configureStore({
  reducer: { counter: counterSlice.reducer },
});

// 从 store 反推类型，类比 Java 里用泛型把类型一路传下去，避免手写重复定义
export type RootState = ReturnType<typeof reduxStore.getState>;
export type AppDispatch = typeof reduxStore.dispatch;
