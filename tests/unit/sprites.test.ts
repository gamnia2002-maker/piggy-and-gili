import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { chihuahuas } from '../../src/data/chihuahuas'
import {
  berrySpriteUrl,
  chihuahuaSpriteUrl,
  getBerrySprite,
  getChihuahuaSprite,
  giliSpriteUrl,
  npcIds,
  npcSpriteUrl,
  piggySpriteUrl,
} from '../../src/renderer/sprites'

type Entry = { key: string; path: string; width: number; height: number }
const root = 'public/sprites/v0.1.1'
const manifest: Entry[] = JSON.parse(readFileSync(root + '/manifest.json', 'utf8'))
const entries = new Map(manifest.map((entry) => [entry.key, entry]))
const directions = ['south', 'north', 'west', 'east'] as const

function verify(key: string, url: string, width: number, height: number) {
  const path = '/sprites/v0.1.1/' + key + '.png'
  expect(url).toBe(import.meta.env.BASE_URL + path.slice(1))
  expect(entries.get(key)).toEqual({ key, path, width, height })
  const png = readFileSync('public' + path)
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height])
}

describe('角色貼圖清單', () => {
  it('共收錄 216 張貼圖且無重複鍵值', () => {
    expect(manifest).toHaveLength(216)
    expect(entries.size).toBe(manifest.length)
  })

  it('二十隻吉娃娃各有四個方向的彩圖與剪影', () => {
    expect(new Set(chihuahuas.map((dog) => dog.id)).size).toBe(20)
    for (const { id } of chihuahuas) {
      const size = id === 'berry' ? 256 : 160
      for (const dir of directions) {
        for (const silhouette of [false, true]) {
          const url = chihuahuaSpriteUrl(id, dir, silhouette)
          if (id === 'berry') expect(berrySpriteUrl(dir, silhouette)).toBe(url)
          verify(`chihuahua-${id}/${id}-${dir}${silhouette ? '-silhouette' : ''}`, url, size, size)
        }
      }
    }
  })

  it('六種顧客各有四個方向', () => {
    expect(npcIds).toEqual(['stroller', 'surfer', 'vacationer', 'photographer', 'captain', 'fan'])
    for (const id of npcIds)
      for (const dir of directions) verify(`npc-${id}/${id}-${dir}`, npcSpriteUrl(id, dir), 160, 200)
  })

  it('兩位主角各有四個方向的待機、兩個步態與眨眼', () => {
    for (const id of ['piggy', 'gili']) {
      const spriteUrl = id === 'piggy' ? piggySpriteUrl : giliSpriteUrl
      for (const dir of directions)
        for (const pose of ['idle', 'walk1', 'walk2', 'blink'] as const)
          verify(
            `${id}/${id}-${dir}${pose === 'idle' ? '' : '-' + pose}`,
            spriteUrl(dir, pose),
            256,
            320,
          )
    }
  })

  it('首次取圖會載入，完成後沿用同一張草莓貼圖', () => {
    const image = { complete: false, naturalWidth: 0, src: '' }
    const create = vi.fn(function () {
      return image
    })
    vi.stubGlobal('Image', create)
    try {
      expect(getBerrySprite('east')).toBeNull()
      expect(image.src).toBe(berrySpriteUrl('east'))
      Object.assign(image, { complete: true, naturalWidth: 256 })
      expect(getChihuahuaSprite('berry', 'east')).toBe(image)
      expect(create).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
