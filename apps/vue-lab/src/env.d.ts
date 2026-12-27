/// <reference types="vite/client" />

// 让 TS 认识 .vue 单文件组件的 import（vue-tsc 会做更细的模板类型检查，
// 这里是给普通 tsc / 编辑器兜底的声明）。
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default component
}
