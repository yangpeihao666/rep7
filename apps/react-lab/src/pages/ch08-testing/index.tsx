import { ChapterIntro } from '../../components/ChapterIntro';

/**
 * ch08 测试说明页：真实单测在 src/__tests__/ 下，npm test 运行。
 * 工具链：Vitest（运行器，类比 JUnit）+ Testing Library（按用户视角查 DOM，
 * 类比 MockMvc 的「从外部行为断言」）+ jsdom（无浏览器 DOM 环境）。
 */
export default function Ch08() {
  return (
    <>
      <ChapterIntro
        title="ch08 测试"
        lecture="讲义 ch08（与 Vue 版同场景：hook / 组件 / store 三类单测）"
        points={[
          '运行：npm test（Vitest + Testing Library + jsdom），共 10 个用例',
          'hook 测试：renderHook + act，测 usePagination / useDebounce（假定时器）',
          '组件测试：render + screen 按文本/角色查询，user 视角断言，不测实现细节',
          'store 测试：Zustand 无需渲染，直接 getState 调动作断言（类比测 Service）',
        ]}
      />
      <div className="card">
        <h3>用例清单（src/__tests__/）</h3>
        <table className="table">
          <thead><tr><th>文件</th><th>覆盖</th><th>要点</th></tr></thead>
          <tbody>
            <tr><td><code>hooks.test.tsx</code></td><td>usePagination 分页边界、useDebounce 防抖时序</td><td>renderHook + act；vi.useFakeTimers 控制时间</td></tr>
            <tr><td><code>components.test.tsx</code></td><td>OrderTable 渲染/空态/行点击、Modal children 与关闭、StatusBadge 标签</td><td>按文本查询、fireEvent 模拟点击、vi.fn 断言回调</td></tr>
            <tr><td><code>stores.test.ts</code></td><td>Zustand counter 增减重置、auth 登录登出</td><td>beforeEach 重置 store，避免用例间状态污染</td></tr>
          </tbody>
        </table>
        <p className="hint">
          测试哲学（Testing Library）：测「用户看到什么、点了什么」，不测 state 变量名、
          不测渲染次数——实现重构时测试不该碎。类比后端：测 API 契约而非私有方法。
          异步接口测试进阶：用 MSW 或 mock-api 的 setMockConfig({'{'}failNext: true{'}'}) 做故障注入，
          本实验室的 mock 本身就是为此设计的。
        </p>
        <p className="hint">在本目录执行 <code>npm test</code> 即可看到全部用例通过；<code>npx vitest --watch</code> 可边写边跑。</p>
      </div>
    </>
  );
}
