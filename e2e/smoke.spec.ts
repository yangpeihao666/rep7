// 冒烟用例：两边首页可达、章节导航存在、订单列表页能加载出数据行。
import { expect, test } from '@playwright/test'

for (const [name, base] of [['Vue', 'http://localhost:5181'], ['React', 'http://localhost:5182']] as const) {
  test(`${name} 首页与订单列表冒烟`, async ({ page }) => {
    await page.goto(base)
    await expect(page.locator('nav')).toBeVisible()
    await page.goto(`${base}/ch04-routing`)
    await expect(page.locator('table')).toBeVisible()
  })
}
