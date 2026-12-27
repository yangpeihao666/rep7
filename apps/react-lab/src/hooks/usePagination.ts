import { useCallback, useMemo, useState } from 'react';

/**
 * 分页状态 hook：把 page/pageSize/total 的样板逻辑抽出来复用。
 * 自定义 hook 本质就是「能调用其他 hook 的普通函数」，
 * 类比把一段带状态的逻辑抽成 Java 的一个小组件类——
 * 但它没有实例，每次渲染都重新执行，状态靠 useState 的槽位保存。
 */
export function usePagination(initialPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [total, setTotal] = useState(0);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(total / pageSize)),
    [total, pageSize],
  );
  const canPrev = page > 1;
  const canNext = page < totalPages;

  // useCallback：函数引用稳定，传给 memo 子组件时才不会每次都「变了」
  const goTo = useCallback(
    (p: number) => setPage(Math.min(Math.max(1, p), totalPages)),
    [totalPages],
  );
  const next = useCallback(() => { if (canNext) setPage((p) => p + 1); }, [canNext]);
  const prev = useCallback(() => { if (canPrev) setPage((p) => p - 1); }, [canPrev]);
  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setPage(1); // 改每页条数必须回第一页，否则可能落在不存在的页
  }, []);
  const reset = useCallback(() => setPage(1), []);

  return {
    page, pageSize, total, totalPages, canPrev, canNext,
    setTotal, goTo, next, prev, setPageSize, reset, setPage,
  };
}
