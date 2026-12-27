import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'

const OUT_DIR = path.resolve('artifacts/v0.1.1-stage-b')
const SPRITE_DIR = path.resolve('public/sprites/v0.1.1')
fs.mkdirSync(OUT_DIR, { recursive: true })

function toDataUri(relPath) {
  const buf = fs.readFileSync(path.join(SPRITE_DIR, relPath))
  return 'data:image/png;base64,' + buf.toString('base64')
}

const PORT = 4177
const BASE = `http://127.0.0.1:${PORT}`

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'], {
  stdio: ['ignore', 'pipe', 'pipe'],
})

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {}
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('Preview server failed to start')
}

async function seedBerryInWorld(page) {
  // Trigger a clean dirty save by toggling lighting once and back to day
  const sunsetBtn = page.getByRole('button', { name: /黃昏/ })
  const dayBtn = page.getByRole('button', { name: /白天/ })
  if (await sunsetBtn.count()) {
    await sunsetBtn.first().click()
    await page.waitForTimeout(300)
    await dayBtn.first().click()
  }
  await page.waitForTimeout(1600)

  const seeded = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('piggy-and-gili', 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('saves')) req.result.createObjectStore('saves')
      }
      req.onerror = () => reject(req.error)
      req.onsuccess = () => resolve(req.result)
    })
    const existing = await new Promise((resolve, reject) => {
      const tx = db.transaction('saves', 'readonly')
      const req = tx.objectStore('saves').get('world')
      req.onerror = () => reject(req.error)
      req.onsuccess = () => resolve(req.result)
    })
    if (existing && Array.isArray(existing.pets)) {
      const berry = { id: 'berry', position: { x: 11, y: 16 }, xp: 40 }
      existing.pets = existing.pets.filter((p) => p.id !== 'berry').concat(berry)
      existing.lighting = 'day'
      await new Promise((resolve, reject) => {
        const tx = db.transaction('saves', 'readwrite')
        const req = tx.objectStore('saves').put(existing, 'world')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => resolve()
      })
      db.close()
      return true
    }
    db.close()
    return false
  })
  return seeded
}

try {
  await waitForServer(BASE)
  const browser = await chromium.launch()

  // 1. Piggy 4-direction review sheet
  {
    const page = await browser.newPage({ viewport: { width: 1320, height: 520 }, deviceScaleFactor: 2 })
    const items = [
      { label: '正面（朝下・south）', src: toDataUri('piggy/piggy-south.png') },
      { label: '背面（朝上・north）', src: toDataUri('piggy/piggy-north.png') },
      { label: '朝左（西・west）', src: toDataUri('piggy/piggy-west.png') },
      { label: '朝右（東・east）', src: toDataUri('piggy/piggy-east.png') },
    ]
    await page.setContent(`
      <!doctype html>
      <html lang="zh-Hant">
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            background: #FFF8EE;
            color: #65483E;
            font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
            padding: 28px 32px;
          }
          header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 20px; border-bottom: 2px solid #EBDCCB; padding-bottom: 12px; }
          h1 { font-size: 24px; font-weight: 800; letter-spacing: 0.5px; }
          .sub { font-size: 14px; color: #967568; font-weight: 600; }
          .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
          .card {
            background: #FFFFFF;
            border: 2px solid #EBDCCB;
            border-radius: 18px;
            padding: 18px 12px 14px;
            display: flex;
            flex-direction: column;
            align-items: center;
            box-shadow: 0 6px 18px rgba(101, 72, 62, 0.08);
          }
          .stage {
            width: 256px;
            height: 320px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: radial-gradient(circle at 50% 88%, rgba(235, 220, 203, 0.45), transparent 62%);
            border-radius: 12px;
          }
          img { width: 256px; height: 320px; object-fit: contain; display: block; }
          .lbl { margin-top: 12px; font-size: 16px; font-weight: 700; color: #65483E; }
        </style>
      </head>
      <body>
        <header>
          <h1>一福一吉｜Piggy 四方向站姿審圖表（v0.1.1 階段 B）</h1>
          <div class="sub">2.7 頭身微縮繪本風・暖深棕描邊 #65483E・固定左上主光・256×320 預烘焙 PNG</div>
        </header>
        <div class="grid">
          ${items.map((it) => `
            <div class="card">
              <div class="stage"><img src="${it.src}" /></div>
              <div class="lbl">${it.label}</div>
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `, { waitUntil: 'load' })
    await page.screenshot({ path: path.join(OUT_DIR, 'stage-b-piggy-4dir-sheet.png'), fullPage: true })
    await page.close()
  }

  // 2. Berry 4-direction + silhouette review sheet
  {
    const page = await browser.newPage({ viewport: { width: 1460, height: 460 }, deviceScaleFactor: 2 })
    const items = [
      { label: '正面（south）', src: toDataUri('chihuahua-berry/berry-south.png') },
      { label: '背面（north）', src: toDataUri('chihuahua-berry/berry-north.png') },
      { label: '朝左（west）', src: toDataUri('chihuahua-berry/berry-west.png') },
      { label: '朝右（east）', src: toDataUri('chihuahua-berry/berry-east.png') },
      { label: '未解鎖純黑剪影', src: toDataUri('chihuahua-berry/berry-south-silhouette.png') },
    ]
    await page.setContent(`
      <!doctype html>
      <html lang="zh-Hant">
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            background: #FFF8EE;
            color: #65483E;
            font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
            padding: 28px 32px;
          }
          header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 20px; border-bottom: 2px solid #EBDCCB; padding-bottom: 12px; }
          h1 { font-size: 24px; font-weight: 800; letter-spacing: 0.5px; }
          .sub { font-size: 14px; color: #967568; font-weight: 600; }
          .grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 18px; }
          .card {
            background: #FFFFFF;
            border: 2px solid #EBDCCB;
            border-radius: 18px;
            padding: 16px 10px 14px;
            display: flex;
            flex-direction: column;
            align-items: center;
            box-shadow: 0 6px 18px rgba(101, 72, 62, 0.08);
          }
          .stage {
            width: 240px;
            height: 240px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: radial-gradient(circle at 50% 88%, rgba(235, 220, 203, 0.45), transparent 62%);
            border-radius: 12px;
          }
          img { width: 240px; height: 240px; object-fit: contain; display: block; }
          .lbl { margin-top: 12px; font-size: 15px; font-weight: 700; color: #65483E; }
        </style>
      </head>
      <body>
        <header>
          <h1>一福一吉｜代表吉娃娃「草莓 Berry」四方向＋黑影剪影審圖表（v0.1.1 階段 B）</h1>
          <div class="sub">稀有級・256×256 預烘焙 PNG・黑影由透明貼圖 Alpha 自動產出</div>
        </header>
        <div class="grid">
          ${items.map((it) => `
            <div class="card">
              <div class="stage"><img src="${it.src}" /></div>
              <div class="lbl">${it.label}</div>
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `, { waitUntil: 'load' })
    await page.screenshot({ path: path.join(OUT_DIR, 'stage-b-berry-4dir-sheet.png'), fullPage: true })
    await page.close()
  }

  // 3. Desktop 1440x900 & iPhone 390x844 real seaside world with Piggy + Berry
  const report = []
  for (const cfg of [
    { name: 'desktop', width: 1440, height: 900, file: 'stage-b-desktop-world.png' },
    { name: 'iphone', width: 390, height: 844, file: 'stage-b-iphone-world.png' },
  ]) {
    const context = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

    await page.goto(BASE, { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    const seeded = await seedBerryInWorld(page)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForTimeout(1400)

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    await page.screenshot({ path: path.join(OUT_DIR, cfg.file) })
    report.push({ name: cfg.name, seeded, errors, overflow })
    await context.close()
  }

  await browser.close()
  console.log('CAPTURE REPORT:', JSON.stringify(report, null, 2))
  if (report.some((r) => r.errors.length > 0 || r.overflow)) {
    process.exitCode = 1
  }
} finally {
  server.kill('SIGTERM')
}
