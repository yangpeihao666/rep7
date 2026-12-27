import { existsSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// 共享 mock 的真实位置：frontend-lab/shared/mock-api/src/index.ts
// 本文件在 apps/vue-lab/，向上两级到 frontend-lab/，再进 shared/。
const sharedMock = fileURLToPath(new URL('../../shared/mock-api/src/index.ts', import.meta.url))
// 兜底：共享包尚未就绪（并行开发时）用本应用内的同契约实现，保证 dev/build/test 不被阻塞；
// 共享文件一旦出现，下次启动即自动切回真实共享实现（existsSync 在配置加载时求值）。
const fallbackMock = fileURLToPath(new URL('./src/api/mock-fallback.ts', import.meta.url))
const mockEntry = existsSync(sharedMock) ? sharedMock : fallbackMock

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // @ 指向本应用 src；@lab/mock-api 指向共享 mock（比相对路径 ../../../ 更稳、重构不碎）
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@lab/mock-api': mockEntry,
      // L2/L3 共享纯逻辑（CSS/事件循环/安全/迷你框架/状态机等）
      '@lab/lab-core': fileURLToPath(new URL('../../shared/lab-core/src/index.ts', import.meta.url)),
    },
  },
  server: {
    port: 5181,
    host: '127.0.0.1',
    fs: {
      // 允许 Vite 读取上级目录（shared/mock-api 在应用根目录之外，默认会被 fs 限制拦下）
      allow: [fileURLToPath(new URL('../..', import.meta.url))],
    },
  },
  test: {
    // Vitest 与 Vite 共用同一份配置（含 alias），单测里 import '@lab/mock-api' 同样成立
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.ts'],
  },
})
