import { expect, it } from 'vitest'
import { chihuahuas, rarityOrder } from '../../src/data/chihuahuas'
import { nodes, zoneAt } from '../../src/data/mapLayout'
import {
  affinity,
  drawGacha,
  exchangePet,
  getCodexEntryView,
  interact,
  rollRarity,
} from '../../src/engine/gacha'
import { createInitialState, switchPlayer, tickWorld } from '../../src/engine/world'
import { findPath } from '../../src/engine/bfs'
import { obstacles } from '../../src/engine/layout'
import type { GameState } from '../../src/engine/types'
const initial = { ...createInitialState(), coins: 60000 }
const all = chihuahuas.map((d) => ({ id: d.id, xp: 0, position: nodes.yardCenter }))
const draw = (s: GameState) => drawGacha(s, 'draw' + s.pity.draws).state
const rarity = (s: GameState) => chihuahuas.find((d) => d.id === s.pets.at(-1)?.id)?.rarity
it('完整二十隻且剪影只公開編號、稀有度與形狀', () => {
  expect(rarityOrder.map((r) => chihuahuas.filter((d) => d.rarity === r).length)).toEqual([8, 6, 4, 2])
  expect(new Set(all.map((p) => p.id)).size).toBe(20)
  chihuahuas.forEach((dog, i) => {
    expect(getCodexEntryView(initial, i + 1)).toStrictEqual({
      number: i + 1,
      rarity: dog.rarity,
      unlocked: false,
      silhouette: { head: expect.any(String), tail: expect.any(String) },
    })
  })
})
it.each([
  [0, 'common'],
  [0.54999, 'common'],
  [0.55, 'rare'],
  [0.85, 'epic'],
  [0.97, 'legendary'],
] as const)('稀有度區間 %f', (value, expected) => expect(rollRarity(value)).toBe(expected))
it('首抽扣六百，立即出現並公開圖鑑，不可重送', () => {
  const s = draw(initial)
  expect(s.coins).toBe(59400)
  expect(s.pets).toHaveLength(1)
  expect(s.pets[0].position).toEqual(nodes.yardCenter)
  const dog = chihuahuas.find((d) => d.id === s.pets[0].id)!
  expect(getCodexEntryView(s, dog.number)).toMatchObject({ ...dog, unlocked: true })
  expect(drawGacha(s, 'draw0').state).toBe(s)
  const poor = createInitialState()
  expect(draw(poor)).toBe(poor)
})
it('首抽已兌換過同級全部角色也必新', () => {
  expect(draw({ ...initial, pets: all.slice(0, 8) }).pets).toHaveLength(9)
})
it('同級只剩一隻時優先抽到牠', () => {
  expect(draw({ ...initial, pets: all.slice(0, 7) }).pets.at(-1)?.id).toBe('bean')
})
it('連續三次重複後第四抽跨角色必新', () => {
  let s: GameState = { ...initial, pets: all.slice(0, 8), pity: { ...initial.pity, draws: 8 } }
  for (let i = 0; i < 3; i++) s = draw({ ...s, seed: 1 })
  expect(s.fragments).toBe(30)
  expect(s.pity.withoutNew).toBe(3)
  expect(draw(switchPlayer({ ...s, seed: 1 })).pets).toHaveLength(9)
})
it('第十抽與第二十五抽各自套用稀有度保底', () => {
  let s: GameState = initial
  for (let i = 1; i <= 25; i++) {
    s = draw({ ...s, seed: 1 })
    if (i === 10) expect(rarity(s)).toBe('epic')
    if (i < 25) expect(s.pity.withoutLegendary).toBe(i)
  }
  expect(rarity(s)).toBe('legendary')
  expect(s.pity.withoutLegendary).toBe(0)
})
it('保底衝突先給未收藏，未滿足的稀有度留至下一抽', () => {
  const s = draw({
    ...initial,
    pets: all.slice(1),
    pity: { draws: 24, withoutNew: 3, withoutEpic: 9, withoutLegendary: 24 },
  })
  expect(s.pets.at(-1)?.id).toBe('boba')
  expect(s.pity.withoutLegendary).toBe(25)
  const next = draw(s)
  expect(next.fragments).toBe(80)
  expect(next.pity.withoutEpic).toBe(0)
  expect(next.pity.withoutLegendary).toBe(0)
})
it.each([
  [1, 10, 'boba'],
  [1000, 20, 'sailor'],
  [1700, 40, 'sunny'],
  [1950, 80, 'luna'],
] as const)('重複轉碎片且兌換僅一次 %s', (seed, value, id) => {
  const s = draw({ ...initial, seed, pets: all })
  expect(s.fragments).toBe(value)
  expect(s.pets).toHaveLength(20)
  expect(exchangePet({ ...initial, fragments: value * 3 - 1 }, id).ok).toBe(false)
  const exchanged = exchangePet({ ...initial, fragments: value * 3 }, id).state
  expect(exchanged.fragments).toBe(0)
  expect(exchanged.pets[0].id).toBe(id)
  expect(exchangePet({ ...exchanged, fragments: 500 }, id).ok).toBe(false)
})
it('撫摸、餵零食、陪玩累積五級親密度', () => {
  let s = draw(initial)
  const id = s.pets[0].id
  for (const action of ['pet', 'feed', 'play'] as const) s = interact(s, id, action).state
  expect(s.pets[0].xp).toBe(30)
  expect([0, 29, 30, 79, 80, 159, 160, 279, 280].map((n) => affinity(n).level)).toEqual([
    1, 1, 2, 2, 3, 3, 4, 4, 5,
  ])
  for (let i = 0; i < 20; i++) s = interact(s, id, 'play').state
  expect(affinity(s.pets[0].xp).title).toBe('永遠的小寶貝')
})
it('連續模擬不同種子，最遲第七十七抽集滿且寵物不擋路', () => {
  for (let seed = 1; seed <= 100; seed++) {
    let s: GameState = { ...initial, seed }
    for (let i = 0; i < 77 && s.pets.length < 20; i++) s = draw(s)
    expect(new Set(s.pets.map((p) => p.id)).size).toBe(20)
    const next = tickWorld(s, 4, 0)
    expect(next.pets.some((p, i) => p.position !== s.pets[i].position)).toBe(true)
    expect(next.pets.every((p) => ['house', 'yard'].includes(zoneAt(p.position)!))).toBe(true)
    expect(findPath(nodes.houseCenter, nodes.yardCenter, obstacles(next.pieces))).not.toBeNull()
  }
})
