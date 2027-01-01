import { test, expect } from '@playwright/test'

test('雙指縮放、開箱演出、聲音開關與主畫面圖示', async ({ page, context, isMobile }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const shot = (name: string) =>
    page.screenshot({ path: `artifacts/v0.1.2/${info.project.name}-${name}.png` })
  await page.goto('./')
  await page.waitForFunction(() => !!window.__PIGGY_GILI__)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const view = () => page.evaluate(() => window.__PIGGY_GILI__!.getView())
  const position = () =>
    page.evaluate(() => JSON.stringify(window.__PIGGY_GILI__!.getState().world.players.Piggy))

  if (isMobile) {
    await page.waitForTimeout(200)
    const before = await view(),
      spot = await position()
    const cdp = await context.newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', xs: number[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: xs.map((x, id) => ({ x, y: 400, id })) })
    await touch('touchStart', [170])
    await touch('touchStart', [170, 220])
    for (let i = 1; i <= 5; i++) await touch('touchMove', [170 - 10 * i, 220 + 10 * i])
    await touch('touchEnd', [120])
    await touch('touchEnd', [])
    expect((await view()).scale / before.scale).toBeCloseTo(3, 1)
    expect(await position()).toBe(spot)
    await button('全景').click()
  }

  await button('關閉聲音').click()
  await page.reload()
  await page.waitForFunction(() => !!window.__PIGGY_GILI__)
  await button('開啟聲音').click()
  await expect(button('關閉聲音')).toBeVisible()

  await expect(button('接單')).toBeVisible({ timeout: 10000 })
  await page.waitForTimeout(900)
  await shot('arriving')
  await button('接單').click()
  await button('製作').click({ timeout: 1500 }).catch(() => {})
  await button('出餐').click({ timeout: 15000 })
  await page.waitForTimeout(450)
  await shot('payment')

  await page.evaluate(() => window.__PIGGY_GILI__!.grantCoinsForTest(3000))
  await button('圖鑑').click()
  await button('開啟吉娃娃盲盒（600 G）').click()
  await expect(button('立即打開盲盒')).toBeVisible()
  await page.waitForTimeout(200)
  await shot('box')
  await expect(page.getByRole('dialog', { name: '開箱結果' })).toBeVisible({ timeout: 5000 })
  await page.waitForTimeout(600)
  await shot('reveal')
  await button('收下').click()
  await button('開啟吉娃娃盲盒（600 G）').click()
  await button('立即打開盲盒').click({ force: true })
  await button('關閉開箱').click()

  for (const selector of ['link[rel=manifest]', 'link[rel=apple-touch-icon]', 'link[rel=icon]']) {
    const url = await page.locator(selector).evaluate((l) => (l as HTMLLinkElement).href)
    expect((await page.request.get(url)).headers()['content-type']).toMatch(/image\/png|manifest/)
  }
  expect(errors).toEqual([])
})
