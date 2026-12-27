import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'

const OUT_DIR = path.resolve('artifacts/v0.1.1-final')
const SPRITE_DIR = path.resolve('public/sprites/v0.1.1')
fs.mkdirSync(OUT_DIR, { recursive: true })

function toDataUri(relPath) {
  const buf = fs.readFileSync(path.join(SPRITE_DIR, relPath))
  return 'data:image/png;base64,' + buf.toString('base64')
}

const dogs = [
  { id: 'boba', num: 1, name: '奶茶 Boba', rarity: '普通' },
  { id: 'mochi', num: 2, name: '麻糬 Mochi', rarity: '普通' },
  { id: 'cocoa', num: 3, name: '可可 Cocoa', rarity: '普通' },
  { id: 'caramel', num: 4, name: '焦糖 Caramel', rarity: '普通' },
  { id: 'sesame', num: 5, name: '芝麻 Sesame', rarity: '普通' },
  { id: 'pudding', num: 6, name: '布丁 Pudding', rarity: '普通' },
  { id: 'snowball', num: 7, name: '雪球 Snowball', rarity: '普通' },
  { id: 'bean', num: 8, name: '小豆 Bean', rarity: '普通' },
  { id: 'sailor', num: 9, name: '水手 Sailor', rarity: '稀有' },
  { id: 'berry', num: 10, name: '草莓 Berry', rarity: '稀有' },
  { id: 'bumble', num: 11, name: '蜜蜂 Bumble', rarity: '稀有' },
  { id: 'piglet', num: 12, name: '小豬 Piglet', rarity: '稀有' },
  { id: 'latte', num: 13, name: '咖啡師 Latte', rarity: '稀有' },
  { id: 'cactus', num: 14, name: '仙人掌 Cactus', rarity: '稀有' },
  { id: 'sunny', num: 15, name: '衝浪王 Sunny', rarity: '史詩' },
  { id: 'astro', num: 16, name: '太空吉吉 Astro', rarity: '史詩' },
  { id: 'dino', num: 17, name: '小恐龍 Dino', rarity: '史詩' },
  { id: 'captain', num: 18, name: '海盜船長 Captain', rarity: '史詩' },
  { id: 'luna', num: 19, name: '月光 Luna', rarity: '傳說' },
  { id: 'sol', num: 20, name: '夕陽 Sol', rarity: '傳說' },
]

const npcs = [
  { id: 'stroller', name: '海邊散步客（淺色襯衫・草帽）' },
  { id: 'surfer', name: '衝浪客（陽光小麥肌・海灘短褲）' },
  { id: 'vacationer', name: '度假旅人（太陽眼鏡・休閒洋裝）' },
  { id: 'photographer', name: '攝影師（漁夫帽・迷你相機）' },
  { id: 'captain', name: '老船長（白鬍鬚・海軍藍船長帽）' },
  { id: 'fan', name: '吉娃娃愛好者（爪印圖案上衣）' },
]

const rarityColors = {
  '普通': '#8C7A6B',
  '稀有': '#3C85A8',
  '史詩': '#8A56B2',
  '傳說': '#C97A22',
}

const PORT = 4291
const BASE = `http://127.0.0.1:${PORT}/piggy-and-gili/`

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'], {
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

async function seedWorld(page) {
  const sunsetBtn = page.getByRole('button', { name: /黃昏/ })
  const dayBtn = page.getByRole('button', { name: /白天/ })
  if (await sunsetBtn.count()) {
    await sunsetBtn.first().click()
    await page.waitForTimeout(250)
    await dayBtn.first().click()
  }
  await page.waitForTimeout(1400)

  await page.evaluate(async () => {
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
      const showcase = [
        { id: 'berry', position: { x: 11, y: 16 }, xp: 45 },
        { id: 'sailor', position: { x: 13.5, y: 14 }, xp: 30 },
        { id: 'astro', position: { x: 15.5, y: 13.5 }, xp: 85 },
        { id: 'luna', position: { x: 10.5, y: 13.5 }, xp: 120 },
        { id: 'boba', position: { x: 16.5, y: 16.2 }, xp: 15 },
      ]
      const ids = new Set(showcase.map((p) => p.id))
      existing.pets = existing.pets.filter((p) => !ids.has(p.id)).concat(showcase)
      existing.lighting = 'day'
      await new Promise((resolve, reject) => {
        const tx = db.transaction('saves', 'readwrite')
        const req = tx.objectStore('saves').put(existing, 'world')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => resolve()
      })
    }
    db.close()
  })
}

try {
  await waitForServer(BASE)
  const browser = await chromium.launch()

  // 1. 20 Chihuahuas full overview sheet + 2 featured 4-dir & silhouettes
  {
    const page = await browser.newPage({ viewport: { width: 1520, height: 1280 }, deviceScaleFactor: 2 })
    const featured = [
      { id: 'sailor', title: '代表精覽 1：水手 Sailor（四方向＋自動純黑剪影）' },
      { id: 'luna', title: '代表精覽 2：月光 Luna（四方向＋自動純黑剪影）' },
    ]
    await page.setContent(`
      <!doctype html>
      <html lang="zh-Hant">
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #FFF8EE; color: #65483E; font-family: "Noto Sans TC", "PingFang TC", sans-serif; padding: 24px 28px; }
          header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #EBDCCB; padding-bottom: 10px; margin-bottom: 16px; }
          h1 { font-size: 22px; font-weight: 800; }
          .sub { font-size: 13px; color: #927164; font-weight: 600; }
          .grid20 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 20px; }
          .card { background: #FFF; border: 1.5px solid #EBDCCB; border-radius: 14px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; }
          .pair { display: flex; align-items: center; gap: 6px; }
          .pair img.color { width: 112px; height: 112px; object-fit: contain; }
          .pair img.sil { width: 72px; height: 72px; object-fit: contain; opacity: 0.92; }
          .meta { margin-top: 6px; font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 6px; }
          .badge { font-size: 11px; color: #FFF; padding: 1px 6px; border-radius: 8px; }
          .feat-sec { margin-top: 8px; display: grid; gap: 12px; }
          .feat-box { background: #FFF; border: 1.5px solid #EBDCCB; border-radius: 14px; padding: 12px 16px; }
          .feat-title { font-size: 14px; font-weight: 800; margin-bottom: 8px; }
          .feat-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; text-align: center; }
          .feat-row img { width: 118px; height: 118px; object-fit: contain; margin: 0 auto; display: block; }
          .feat-row span { font-size: 12px; font-weight: 700; color: #7C5C50; }
        </style>
      </head>
      <body>
        <header>
          <h1>一福一吉｜20 隻正統吉娃娃全覽檢閱表（v0.1.1 階段 C）</h1>
          <div class="sub">蘋果頭＋45°外張蝙蝠耳＋立體狗吻部・每隻含四方向預烘焙 PNG 與 Alpha 自動純黑剪影</div>
        </header>
        <div class="grid20">
          ${dogs.map((d) => `
            <div class="card">
              <div class="pair">
                <img class="color" src="${toDataUri(`chihuahua-${d.id}/${d.id}-south.png`)}" />
                <img class="sil" src="${toDataUri(`chihuahua-${d.id}/${d.id}-south-silhouette.png`)}" />
              </div>
              <div class="meta">
                <span>#${String(d.num).padStart(2, '0')} ${d.name}</span>
                <span class="badge" style="background:${rarityColors[d.rarity]}">${d.rarity}</span>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="feat-sec">
          ${featured.map((f) => `
            <div class="feat-box">
              <div class="feat-title">${f.title}</div>
              <div class="feat-row">
                <div><img src="${toDataUri(`chihuahua-${f.id}/${f.id}-south.png`)}" /><span>正面 south</span></div>
                <div><img src="${toDataUri(`chihuahua-${f.id}/${f.id}-north.png`)}" /><span>背面 north</span></div>
                <div><img src="${toDataUri(`chihuahua-${f.id}/${f.id}-west.png`)}" /><span>朝左 west</span></div>
                <div><img src="${toDataUri(`chihuahua-${f.id}/${f.id}-east.png`)}" /><span>朝右 east</span></div>
                <div><img src="${toDataUri(`chihuahua-${f.id}/${f.id}-south-silhouette.png`)}" /><span>自動純黑剪影</span></div>
              </div>
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `, { waitUntil: 'load' })
    await page.screenshot({ path: path.join(OUT_DIR, 'v011-chihuahuas-20-sheet.png'), fullPage: true })
    await page.close()
  }

  // 2. 6 Seaside Customer NPCs 4-dir sheet
  {
    const page = await browser.newPage({ viewport: { width: 1320, height: 1180 }, deviceScaleFactor: 2 })
    await page.setContent(`
      <!doctype html>
      <html lang="zh-Hant">
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #FFF8EE; color: #65483E; font-family: "Noto Sans TC", "PingFang TC", sans-serif; padding: 24px 28px; }
          header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #EBDCCB; padding-bottom: 10px; margin-bottom: 16px; }
          h1 { font-size: 22px; font-weight: 800; }
          .sub { font-size: 13px; color: #927164; font-weight: 600; }
          .rows { display: grid; gap: 14px; }
          .npc-row { background: #FFF; border: 1.5px solid #EBDCCB; border-radius: 16px; padding: 12px 18px; display: grid; grid-template-columns: 270px repeat(4, 1fr); align-items: center; gap: 12px; }
          .npc-name { font-size: 15px; font-weight: 800; line-height: 1.5; }
          .npc-id { font-size: 12px; color: #967568; margin-top: 4px; }
          .cell { text-align: center; }
          .cell img { width: 132px; height: 165px; object-fit: contain; display: block; margin: 0 auto; }
          .cell span { font-size: 12px; font-weight: 700; color: #8A6A5D; }
        </style>
      </head>
      <body>
        <header>
          <h1>一福一吉｜6 套新版海邊顧客 NPC 四方向檢閱表（v0.1.1 階段 C）</h1>
          <div class="sub">2.7 頭身繪本微縮風・暖深棕描邊 #65483E・固定左上主光・視覺簡約不搶雙主角焦點</div>
        </header>
        <div class="rows">
          ${npcs.map((n) => `
            <div class="npc-row">
              <div>
                <div class="npc-name">${n.name}</div>
                <div class="npc-id">ID: npc-${n.id}</div>
              </div>
              ${['south', 'north', 'west', 'east'].map((dir) => `
                <div class="cell">
                  <img src="${toDataUri(`npc-${n.id}/${n.id}-${dir}.png`)}" />
                  <span>${dir}</span>
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `, { waitUntil: 'load' })
    await page.screenshot({ path: path.join(OUT_DIR, 'v011-npcs-6-sheet.png'), fullPage: true })
    await page.close()
  }

  // 3. Piggy & GiLi 4-direction walk cycle keyframe sheet
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1180 }, deviceScaleFactor: 2 })
    const dirs = [
      { id: 'south', label: '正面 south' },
      { id: 'north', label: '背面 north' },
      { id: 'west', label: '朝左 west' },
      { id: 'east', label: '朝右 east' },
    ]
    const poses = [
      { key: '', label: '待機 idle' },
      { key: '-walk1', label: '左跨步 walk1' },
      { key: '-walk2', label: '右跨步 walk2' },
      { key: '-blink', label: '眨眼 blink' },
    ]
    await page.setContent(`
      <!doctype html>
      <html lang="zh-Hant">
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #FFF8EE; color: #65483E; font-family: "Noto Sans TC", "PingFang TC", sans-serif; padding: 24px 28px; }
          header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #EBDCCB; padding-bottom: 10px; margin-bottom: 16px; }
          h1 { font-size: 22px; font-weight: 800; }
          .sub { font-size: 13px; color: #927164; font-weight: 600; }
          .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
          .panel { background: #FFF; border: 1.5px solid #EBDCCB; border-radius: 16px; padding: 14px 16px; }
          .panel h2 { font-size: 17px; margin-bottom: 10px; }
          .dir-row { display: grid; grid-template-columns: 82px repeat(4, 1fr); align-items: center; gap: 8px; border-top: 1px solid #F2E6D8; padding: 8px 0; }
          .dir-lbl { font-size: 13px; font-weight: 800; }
          .frame { text-align: center; }
          .frame img { width: 120px; height: 150px; object-fit: contain; display: block; margin: 0 auto; }
          .frame span { font-size: 11px; font-weight: 700; color: #8A6A5D; }
        </style>
      </head>
      <body>
        <header>
          <h1>一福一吉｜Piggy &amp; GiLi 四方向走路循環與眨眼檢閱表（v0.1.1 階段 C）</h1>
          <div class="sub">四方向獨立走路關鍵幀 [idle → walk1 → idle → walk2]＋錯開週期待機呼吸眨眼</div>
        </header>
        <div class="cols">
          ${[{ id: 'piggy', title: '男主角 Piggy（粉色小豬頭帽）' }, { id: 'gili', title: '女主角 GiLi（奶茶色吉娃娃帽）' }].map((ch) => `
            <div class="panel">
              <h2>${ch.title}</h2>
              ${dirs.map((d) => `
                <div class="dir-row">
                  <div class="dir-lbl">${d.label}</div>
                  ${poses.map((p) => `
                    <div class="frame">
                      <img src="${toDataUri(`${ch.id}/${ch.id}-${d.id}${p.key}.png`)}" />
                      <span>${p.label}</span>
                    </div>
                  `).join('')}
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `, { waitUntil: 'load' })
    await page.screenshot({ path: path.join(OUT_DIR, 'v011-walk-cycle-sheet.png'), fullPage: true })
    await page.close()
  }

  // 4. Desktop 1440x900 live world & 5-6. iPhone 390x844 live world + codex
  const report = []
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

    await page.goto(BASE, { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    await seedWorld(page)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForTimeout(1600)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    await page.screenshot({ path: path.join(OUT_DIR, 'v011-desktop-1440x900-world.png') })
    report.push({ name: 'desktop-world', errors, overflow })
    await ctx.close()
  }

  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

    await page.goto(BASE, { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    await seedWorld(page)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForTimeout(1600)
    const overflowWorld = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    await page.screenshot({ path: path.join(OUT_DIR, 'v011-iphone-390x844-world.png') })

    await page.getByRole('button', { name: '圖鑑', exact: true }).click()
    await page.waitForTimeout(600)
    const overflowCodex = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    await page.screenshot({ path: path.join(OUT_DIR, 'v011-iphone-390x844-codex.png') })

    report.push({ name: 'iphone-world-codex', errors, overflowWorld, overflowCodex })
    await ctx.close()
  }

  await browser.close()
  console.log('CAPTURE REPORT:', JSON.stringify(report, null, 2))
  if (report.some((r) => r.errors.length > 0 || r.overflow || r.overflowWorld || r.overflowCodex)) {
    process.exitCode = 1
  }
} finally {
  server.kill('SIGTERM')
}
