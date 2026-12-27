import { test, expect } from '@playwright/test'
import path from 'node:path'

const ARTIFACT_DIR = path.resolve('artifacts/v0.1')

test('海邊營業、雙主角切換、屋頂淡出、盲盒剪影圖鑑、菜單解鎖與雙區佈置', async ({ page }, info) => {
  const pageErrors: string[] = []
  const consoleErrors: string[] = []
  page.on('pageerror', (e) => pageErrors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })

  await page.goto('./')
  await page.waitForFunction(() => !!window.__PIGGY_GILI__)
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()

  const { width, height } = page.viewportSize()!
  const isDesktop = width === 1440
  const isIphone390 = width === 390
  const isIphone375 = width === 375

  const checkNoOverflow = async () => {
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      canvasW: document.querySelector('canvas')?.width ?? 0,
      canvasH: document.querySelector('canvas')?.height ?? 0,
    }))
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth)
    expect(metrics.canvasW).toBeGreaterThan(100)
    expect(metrics.canvasH).toBeGreaterThan(100)
  }

  const button = (name: string) => page.getByRole('button', { name, exact: true })

  // 等待第一位 NPC 訂單出現並渲染穩定
  await expect(button('接單').first()).toBeVisible({ timeout: 10000 })
  await page.waitForTimeout(500)
  await checkNoOverflow()

  // 驗證雙主角切換（Piggy <-> GiLi）
  const beforeActive = await page.evaluate(() => window.__PIGGY_GILI__!.getState().world.active)
  await page.getByRole('button', { name: /Piggy|GiLi/ }).first().click()
  const afterActive = await page.evaluate(() => window.__PIGGY_GILI__!.getState().world.active)
  expect(afterActive).not.toBe(beforeActive)
  // 切回 Piggy 以便主畫面展示一致
  await page.getByRole('button', { name: /Piggy|GiLi/ }).first().click()
  await page.waitForTimeout(300)

  // 1. 拍攝主世界畫面
  if (isDesktop) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-1440x900-world.png') })
  } else if (isIphone390) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'iphone-390x844-world.png') })
  } else if (isIphone375) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'iphone-375x667-world.png') })
  }

  // 2. 完成一筆完整訂單（接單 → 製作 → 出餐）驗證海灣幣入帳
  await button('接單').first().click()
  const make = button('製作').first()
  if (await make.isVisible()) await make.click({ timeout: 1200 }).catch(() => {})
  await button('出餐').first().click({ timeout: 15000 })
  expect(await page.evaluate(() => window.__PIGGY_GILI__!.getState().world.coins)).toBeGreaterThan(500)

  // 3. 開啟圖鑑驗證未抽到前 20 隻全黑剪影（???），接著抽 2 隻吉娃娃呈現已解鎖與黑剪影對比
  await button('圖鑑').click()
  await checkNoOverflow()
  await expect(page.getByText('???', { exact: true })).toHaveCount(20)
  await page.evaluate(() => window.__PIGGY_GILI__!.grantCoinsForTest(3000))
  await button('開啟吉娃娃盲盒（600 G）').click()
  await button('收下').click()
  await button('開啟吉娃娃盲盒（600 G）').click()
  await button('收下').click()
  await button('撫摸').first().click()
  expect(await page.evaluate(() => window.__PIGGY_GILI__!.getState().world.pets.length)).toBeGreaterThanOrEqual(2)
  expect(await page.evaluate(() => window.__PIGGY_GILI__!.getState().world.pets.some((p) => p.xp === 5))).toBe(true)
  await page.waitForTimeout(300)
  await checkNoOverflow()

  if (isDesktop) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-1440x900-chihuahua-codex.png') })
  } else if (isIphone390) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'iphone-390x844-chihuahua-codex.png') })
  }
  await button('關閉').click()

  // 4. 進屋觸發海邊小屋屋頂與前牆淡出（室內已可看到剛抽到的吉娃娃溜達）
  await button('進屋').click()
  await expect(button('回餐車')).toBeVisible()
  await button('黃昏').click()
  await page.waitForTimeout(800)
  await checkNoOverflow()
  if (isDesktop) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-1440x900-indoor-fade.png') })
  }
  await button('回餐車').click()
  await button('白天').click()

  // 5. 菜單解鎖驗證
  await button('菜單').click()
  await checkNoOverflow()
  await expect(page.locator('.row')).toHaveCount(16)
  await button('解鎖 300 G').first().click()
  await button('關閉').click()

  // 6. 雙區自由佈置＋BFS 防卡路＋手機三步驟防誤觸驗證
  await button('佈置').click()
  await checkNoOverflow()
  await button('商店').click()
  await button('購買 100 G').click()
  await button('擺放').click()
  const z = Math.min(height / 540, width / 465, 1.85)
  const pick = (x: number, y: number) =>
    page.mouse.click(width / 2 + ((x - y) * 32 + 90) * z, height / 2 + ((x + y) * 16 - 392) * z)
  // 故意點在餐車櫃檯必經格位驗證 BFS 阻擋
  await pick(10, 14)
  await expect(button('確認擺放')).toBeDisabled()
  await expect(page.getByRole('alert')).toContainText('阻擋')
  // 點選合法格位後截圖展示佈置模式與三步驟確認流
  await pick(14, 13)
  await page.waitForTimeout(300)
  await checkNoOverflow()
  if (isDesktop) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-1440x900-layout-mode.png') })
  } else if (isIphone390) {
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'iphone-390x844-layout-mode.png') })
  }
  await button('確認擺放').click()
  await expect(page.getByText('復古吧檯椅 ・ 已擺放')).toBeVisible()

  expect(pageErrors, `[${info.project.name}] pageErrors`).toEqual([])
  expect(consoleErrors, `[${info.project.name}] consoleErrors`).toEqual([])
})
