import { it, expect } from 'vitest'
import { furniture } from '../../src/data/furniture'
import { nodes, zoneAt, isInsideHouse } from '../../src/data/mapLayout'
import { findPath, key, validateWalkability } from '../../src/engine/bfs'
import {
  buyFurniture,
  footprint,
  obstacles,
  placeFurniture,
  sellFurniture,
  storeFurniture,
} from '../../src/engine/layout'
import { createInitialState, movePlayer, switchPlayer, tickWorld } from '../../src/engine/world'
import { generateOrder, processOrder } from '../../src/engine/orders'
const s = createInitialState()
const blocked = obstacles(s.pieces)
it('預設地圖所有必要節點兩兩相通，沿途只走相鄰格', () => {
  expect(validateWalkability(blocked).ok).toBe(true)
  for (const from of Object.values(nodes))
    for (const to of Object.values(nodes)) {
      const path = findPath(from, to, blocked)!
      let p = from
      for (const q of path) {
        expect(Math.abs(q.x - p.x) + Math.abs(q.y - p.y)).toBe(1)
        expect(blocked.has(key(q))).toBe(false)
        p = q
      }
      expect(p).toEqual(to)
    }
})
it.each([
  [-1, 1],
  [28, 1],
  [1, 22],
  [2, 2],
  [1, 20],
  [3.5, 4],
])('邊界、牆面與海面無法抵達 %i %i', (x, y) => {
  expect(findPath(nodes.playerSpawn, { x, y })).toBeNull()
})
it('地圖區域包含屋頂、觀景平台與海岸', () => {
  expect(isInsideHouse(7, 9)).toBe(true)
  expect(isInsideHouse(7, 10)).toBe(false)
  expect([18, 19, 20, 21].map((y) => zoneAt({ x: 21, y }))).toEqual(['deck', 'beach', 'ocean', 'ocean'])
})
it.each([
  ['surf', 5, 12],
  ['coffee', 8, 4],
] as const)('購買、擺放、移動、旋轉、收納與出售 %s', (type, x, y) => {
  const bought = buyFurniture(s, type, 'buy').state
  const price = furniture.find((f) => f.id === type)!.price
  expect(bought.coins).toBe(500 - price)
  expect(buyFurniture(bought, type, 'buy').state).toBe(bought)
  const id = bought.pieces.at(-1)!.id
  const placed = placeFurniture(bought, id, { x, y, rotated: false }).state
  expect(footprint(placed.pieces.at(-1)!)).toEqual([
    { x, y },
    { x: x + 1, y },
  ])
  const rotated = placeFurniture(placed, id, { x, y: y + 1, rotated: true }).state
  expect(footprint(rotated.pieces.at(-1)!)).toEqual([
    { x, y: y + 1 },
    { x, y: y + 2 },
  ])
  const stored = storeFurniture(rotated, id).state
  expect(stored.pieces.at(-1)?.placement).toBeNull()
  expect(stored.coins).toBe(bought.coins)
  const sold = sellFurniture(stored, id).state
  expect(sold.coins).toBe(bought.coins + price * 0.7)
  expect(sellFurniture(sold, id).state).toBe(sold)
})
it.each([
  ['initial1', 10, 14, '餐車櫃檯'],
  ['initial3', 7, 9, '小屋入口'],
  ['initial3', 7, 8, '小屋中央'],
  ['initial1', 8, 12, '調酒台'],
  ['initial1', 4, 11, '已有傢俱'],
  ['initial1', 6, 6, '所屬區域'],
] as const)('拒絕不合法的位置 %s %i %i 並提示原因', (id, x, y, reason) => {
  const result = placeFurniture(s, id, { x, y, rotated: false })
  expect(result).toMatchObject({ ok: false, reason: expect.stringContaining(reason) })
  expect(result.state).toBe(s)
})
it('合併後圍住調酒台也會拒絕', () => {
  expect(validateWalkability(new Set(['7,12', '8,11', '9,12', '8,13'])).ok).toBe(false)
  expect(validateWalkability(new Set(['7,10']))).toMatchObject({
    reason: expect.stringContaining('小屋入口'),
  })
})
it('禁止旋轉固定燈柱與跨界擺放', () => {
  expect(placeFurniture(s, 'initial0', { x: 5, y: 11, rotated: true }).ok).toBe(false)
  expect(placeFurniture(s, 'initial2', { x: 9, y: 4, rotated: false }).ok).toBe(false)
})
it('固定時間步可分批重現，切換主角後各自保有路徑', () => {
  const moving = movePlayer(s, nodes.houseCenter).state
  expect(tickWorld(tickWorld(moving, 0.1, 1), 0.15, 2)).toEqual(tickWorld(moving, 0.25, 3))
  const switched = switchPlayer(moving)
  expect(switched.active).toBe('GiLi')
  expect(tickWorld(switched, moving.players.Piggy.path.length / 4, 0).players.Piggy.position).toEqual(
    nodes.houseCenter,
  )
  expect(tickWorld(s, 2, 0).players.GiLi.position).not.toEqual(s.players.GiLi.position)
})
it('新佈置擋住下一步時角色停下', () => {
  const moving = movePlayer(s, { x: 9, y: 15 }).state
  const placed = placeFurniture(moving, 'initial1', { x: 9, y: 15, rotated: false }).state
  expect(tickWorld(placed, 0.25, 0).players.Piggy).toEqual(s.players.Piggy)
})
it('預覽夥伴會幫忙製作，時間推進帶動光影', () => {
  const pending = generateOrder(s).state
  const accepted = processOrder(pending, {
    id: pending.orders[0].id,
    action: 'accept',
    player: 'Piggy',
  }).state
  expect(tickWorld(accepted, 60, 0).orders[0].participants).toContain('GiLi')
  expect(tickWorld(s, 1200, 0).lighting).toBe('sunset')
  expect(tickWorld(s, 2400, 0).lighting).toBe('night')
  expect(tickWorld(s, 3600, 0).lighting).toBe('day')
})
