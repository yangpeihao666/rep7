import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePagination } from '../hooks/usePagination';
import { useDebounce } from '../hooks/useDebounce';

/** hook 测试：renderHook 在隔离环境里跑 hook，act 包裹状态更新（模拟 React 批处理）。 */
describe('usePagination', () => {
  it('翻页与边界：不能小于 1、不能超过总页数', () => {
    const { result } = renderHook(() => usePagination(10));
    act(() => result.current.setTotal(72));
    expect(result.current.totalPages).toBe(8);
    act(() => result.current.next());
    expect(result.current.page).toBe(2);
    act(() => result.current.goTo(999));
    expect(result.current.page).toBe(8); // 钳制到最后一页
    expect(result.current.canNext).toBe(false);
    act(() => result.current.goTo(0));
    expect(result.current.page).toBe(1);
    expect(result.current.canPrev).toBe(false);
  });

  it('改每页条数回到第一页', () => {
    const { result } = renderHook(() => usePagination(10));
    // 分开 act：goTo 的钳制依赖 totalPages，必须等 setTotal 触发重渲染后闭包才更新
    act(() => result.current.setTotal(72));
    act(() => result.current.goTo(5));
    expect(result.current.page).toBe(5);
    act(() => result.current.setPageSize(20));
    expect(result.current.page).toBe(1);
    expect(result.current.totalPages).toBe(4);
  });
});

describe('useDebounce', () => {
  it('停顿 delayMs 后才更新，期间的新值重置计时', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(
        ({ v }: { v: string }) => useDebounce(v, 400),
        { initialProps: { v: 'a' } },
      );
      expect(result.current).toBe('a');
      rerender({ v: 'ab' });
      act(() => { vi.advanceTimersByTime(300); });
      expect(result.current).toBe('a'); // 还没到 400ms
      rerender({ v: 'abc' }); // 新输入重置计时
      act(() => { vi.advanceTimersByTime(399); });
      expect(result.current).toBe('a');
      act(() => { vi.advanceTimersByTime(1); });
      expect(result.current).toBe('abc');
    } finally {
      vi.useRealTimers();
    }
  });
});
