import { useRef } from 'react';

/**
 * 渲染计数器：用 useRef 记录组件函数被调用（渲染）了几次。
 * 关键理解：ref.current 的修改不触发重渲染（它不是 state），
 * 所以可以在渲染期间安全自增——这正是它与 useState 的分工：
 * state = 影响 UI 的数据（类比需要通知观察者的字段）；
 * ref   = 不影响 UI 的「实例变量」（类比 Java 对象的普通成员变量）。
 * 注意 StrictMode 开发环境会双调用渲染函数，计数约为真实值的 2 倍，
 * 看相对变化即可，不要把绝对值当性能结论。
 */
export function useRenderCount(): number {
  const count = useRef(0);
  count.current += 1;
  return count.current;
}
