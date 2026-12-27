// Playwright E2E 配置（第 8 章）：同时拉起 Vue(5181) 与 React(5182) 两个 dev server 做冒烟。
// 运行前需安装：npm i -D @playwright/test && npx playwright install chromium
// 本机未下载浏览器二进制，此配置与用例为可运行骨架，未实际执行（见 docs/08-测试.md 说明）。
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  webServer: [
    { command: 'npm run dev:vue', url: 'http://localhost:5181', reuseExistingServer: true },
    { command: 'npm run dev:react', url: 'http://localhost:5182', reuseExistingServer: true },
  ],
})
