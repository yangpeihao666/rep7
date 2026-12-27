/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// 共享 mock 由另一组并行实现：../../shared/mock-api/src/index
// alias 优先指向共享文件；若它尚未落地（并行开发时序问题），回退到本地同契约实现，
// 共享文件出现后重启 dev/build 即自动切回，无需改代码。
const sharedMock = resolve(__dirname, '../../shared/mock-api/src/index.ts');
const fallbackMock = resolve(__dirname, 'src/mock-fallback.ts');

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@lab/mock-api': existsSync(sharedMock) ? sharedMock : fallbackMock,
      '@lab/lab-core': resolve(__dirname, '../../shared/lab-core/src/index.ts'),
    },
  },
  server: {
    port: 5182,
    host: '127.0.0.1',
    // 允许读取上级目录（shared/mock-api 在 apps/react-lab 之外）
    fs: { allow: [resolve(__dirname, '../..')] },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
