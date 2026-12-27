import { beforeEach, describe, expect, it } from 'vitest';
import { useCounterStore } from '../stores/counter';
import { isLoggedIn, useAuthStore } from '../stores/auth';

/**
 * store 测试：Zustand store 是模块单例，无需渲染组件，
 * 直接 getState() 调动作、断言状态——类比测一个 Service 类。
 * 注意 beforeEach 重置：单例状态会跨用例泄漏，不重置就是 flaky test 温床。
 */
describe('zustand counter store', () => {
  beforeEach(() => useCounterStore.setState({ count: 0 }));

  it('inc/dec/reset 正确更新计数', () => {
    const s = useCounterStore.getState();
    s.inc(); s.inc(); s.dec();
    expect(useCounterStore.getState().count).toBe(1);
    useCounterStore.getState().reset();
    expect(useCounterStore.getState().count).toBe(0);
  });
});

describe('zustand auth store', () => {
  beforeEach(() => useAuthStore.setState({ user: null }));

  it('login/logout 切换登录态，isLoggedIn 同步', () => {
    expect(isLoggedIn()).toBe(false);
    useAuthStore.getState().login('山下');
    expect(useAuthStore.getState().user).toBe('山下');
    expect(isLoggedIn()).toBe(true);
    useAuthStore.getState().logout();
    expect(isLoggedIn()).toBe(false);
  });
});
