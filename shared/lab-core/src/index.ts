/**
 * @lab/lab-core：L2/L3 九个专题的共享纯逻辑（无框架依赖）。
 * 设计选择：核心算法只写一份、两边演示页共用——与 @lab/mock-api 同理，
 * 保证 Vue/React 对照差异只来自框架；单测也只需一份（本包 lab-core.test.ts）。
 */
export * from './css'
export * from './event-loop'
export * from './a11y'
export * from './security'
export * from './mini-vue'
export * from './mini-react'
export * from './perf'
export * from './ssr'
export * from './state-machine'
