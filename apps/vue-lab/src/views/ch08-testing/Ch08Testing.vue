<script setup lang="ts">
import ChapterIntro from '@/components/ChapterIntro.vue'

/**
 * 第 08 章：测试——Vitest + @vue/test-utils。
 * 类比 Java：Vitest ≈ JUnit 5（describe/it/expect 语法对应 @Nested/@Test/assert），
 * @vue/test-utils ≈ 把组件挂到 jsdom 里模拟浏览器，mount 后查 DOM、触发事件、断言 emit。
 * 本章真实单测在 src/__tests__/ 下，运行：npm test（或 npx vitest --watch 边改边跑）。
 */
const testFiles = [
  { file: 'src/__tests__/usePagination.test.ts', desc: 'composable 测试：翻页夹紧、总页数、reset 回第一页' },
  { file: 'src/__tests__/useDebounce.test.ts', desc: 'composable 测试：假定时器验证防抖时序与 cancel' },
  { file: 'src/__tests__/stores.test.ts', desc: 'Pinia store 测试：counter 增减/派生/重置、auth 登录切换' },
  { file: 'src/__tests__/components.test.ts', desc: '组件测试：StatusBadge 渲染、OrderTable emit、受控 SearchBox v-model' },
]
</script>

<template>
  <ChapterIntro
    title="08 · 测试"
    doc="docs/08-testing.md"
    :points="[
      'Vitest 跑单测（与 Vite 共用配置与 alias），jsdom 模拟浏览器 DOM',
      'composable 直接调函数断言状态；store 用 setActivePinia(createPinia()) 隔离',
      '组件用 mount 挂载：props 传入、trigger 触发事件、emitted() 断言抛出事件',
      '假定时器 vi.useFakeTimers() 验证防抖等时间相关逻辑，不真等 300ms',
    ]"
  />

  <div class="card">
    <h3>本实验室的真实单测（npm test 运行）</h3>
    <table>
      <thead><tr><th>文件</th><th>覆盖内容</th></tr></thead>
      <tbody>
        <tr v-for="t in testFiles" :key="t.file">
          <td><code>{{ t.file }}</code></td>
          <td>{{ t.desc }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="card">
    <h3>怎么跑</h3>
    <pre>cd apps/vue-lab
npm test              # 跑全部单测（CI 用这个）
npx vitest            # watch 模式：改代码自动重跑相关用例
npm run typecheck     # vue-tsc 类型检查（模板里写错字段也能抓）
npm run build         # 生产构建（懒加载路由拆 chunk）</pre>
    <p class="muted">
      测试分层口诀：纯逻辑（composable/store/工具函数）单测最划算；
      组件测 props→渲染、交互→emit 的契约，不测内部实现细节；
      跨页流程（登录→下单→审批）留给 E2E（如 Playwright），本实验室未引入。
    </p>
  </div>

  <div class="card">
    <h3>一个组件测试长什么样</h3>
    <pre>const wrapper = mount(OrderTable, { props: { orders: [order] } })
await wrapper.find('tbody tr').trigger('click')
expect(wrapper.emitted('select')?.[0]).toEqual([order])</pre>
    <p class="muted">断言的是对外契约（渲染了什么、抛出了什么事件），重构内部实现时测试不碎——与 Java 里测接口行为而非私有字段同理。</p>
  </div>
</template>
