import { useEffect, useState } from 'react';

/**
 * 防抖：value 停止变化 delayMs 后才更新返回值。
 * 原理：每次 value 变化都设一个定时器，effect 清理函数取消上一个——
 * 只有「最后一次变化」能活到触发。类比后端网关的请求合并/限流窗口。
 * 用途：搜索框输入 → 防抖后再发请求，避免每个按键打一次接口。
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer); // 清理函数：下一次 effect 前 / 卸载时执行
  }, [value, delayMs]);
  return debounced;
}
