import { expect, it } from 'vitest'
import { menus } from '../../src/data/menus'
import { historyLimit, transact } from '../../src/engine/economy'
import {
  generateOrder,
  orderLimit,
  orderPool,
  processOrder,
  setBusinessPaused,
  unlockMenu,
} from '../../src/engine/orders'
import { createInitialState, switchPlayer, quickTravel, tickWorld } from '../../src/engine/world'
import type { GameState, OrderCommand, Player } from '../../src/engine/types'

const initial = createInitialState()
const act = (s: GameState, action: OrderCommand['action'], player: Player = 'Piggy', id = s.orders[0].id) =>
  processOrder(s, { id, action, player })
it.each([100, -100])('同一筆交易只處理一次，金額 %i', (amount) => {
  const command = { amount, idempotencyKey: 'a' }
  const first = transact(initial, command)
  expect(first.state.coins).toBe(500 + amount)
  expect(transact(first.state, command)).toMatchObject({ ok: false, state: first.state })
  expect(initial.coins).toBe(500)
})
it.each([-501, 0, NaN, Infinity, 0.01, Number.MAX_SAFE_INTEGER])(
  '拒絕不合法的金額 %s 且不消耗識別碼',
  (amount) => {
    expect(transact(initial, { amount, idempotencyKey: 'a' }).state).toBe(initial)
  },
)
it('交易紀錄只保留最近一批', () => {
  let s = initial
  for (let i = 0; i <= historyLimit; i++) s = transact(s, { amount: 1, idempotencyKey: String(i) }).state
  expect(s.processedTxIds).toHaveLength(historyLimit)
  expect(s.processedTxIds[0]).toBe('1')
})
it('六道初始餐點與四個階段的資料完整', () => {
  expect(orderPool(initial)).toHaveLength(6)
  expect(orderPool(initial).every((m) => m.price >= 25 && m.price <= 45)).toBe(true)
  expect([1, 2, 3, 4].map((i) => menus.filter((m) => m.stage === i).length)).toEqual([6, 4, 3, 3])
  expect(new Set(menus.map((m) => m.id)).size).toBe(16)
})
it('逐階解鎖並立即加入顧客點餐池', () => {
  const rich = { ...initial, coins: 5000 }
  expect(unlockMenu(rich, 'paw').ok).toBe(false)
  const s = unlockMenu(rich, 'mojito').state
  expect(s.coins).toBe(4700)
  expect(unlockMenu(s, 'mojito').state).toBe(s)
  expect(orderPool(s).at(-1)?.id).toBe('mojito')
  expect(generateOrder({ ...s, seed: 1700 }).state.orders[0].menuId).toBe('mojito')
  expect(unlockMenu(unlockMenu(s, 'hawaii').state, 'paw').ok).toBe(true)
})
it('訂單按順序結算一次，合作小費為售價的百分之十五向下取整', () => {
  const pending = generateOrder(initial).state
  const menu = menus.find((m) => m.id === pending.orders[0].menuId)!
  expect(act(pending, 'prepare').ok).toBe(false)
  const accepted = act(pending, 'accept').state
  expect(act(accepted, 'accept').ok).toBe(false)
  const working = act(accepted, 'prepare', 'GiLi').state
  expect(act(working, 'prepare').ok).toBe(false)
  const early = tickWorld(working, menu.prepSeconds - 0.25, 0)
  expect(act(early, 'serve').ok).toBe(false)
  const ready = tickWorld(early, 0.25, 0)
  const done = act(ready, 'serve').state
  const tip = Math.floor(menu.price * 0.15)
  expect(done.orders[0]).toMatchObject({ status: 'completed', teamTip: tip })
  expect(done.coins).toBe(500 + menu.price - menu.ingredientCost + tip)
  expect(act(done, 'serve').state).toBe(done)
  expect(act({ ...done, orders: ready.orders }, 'serve').state.coins).toBe(done.coins)
})
it('暫停營業不再接待新客，但可完成現有訂單', () => {
  const paused = setBusinessPaused(generateOrder(initial).state, true)
  expect(generateOrder(paused).ok).toBe(false)
  const ready = tickWorld(act(act(paused, 'accept').state, 'prepare').state, 100, 0)
  expect(ready.orders).toHaveLength(1)
  const done = act(ready, 'serve').state
  expect(done.orders[0].teamTip).toBe(0)
  expect(tickWorld(setBusinessPaused(done, false), 1, 0).orders[0].status).toBe('pending')
})
it('切換角色不算工作，雙人實際參與才擴充至四張，閒置後回復並保留舊單', () => {
  let s = generateOrder(generateOrder(initial).state).state
  s = switchPlayer(act(s, 'accept').state)
  expect(orderLimit(s)).toBe(2)
  expect(generateOrder(s).ok).toBe(false)
  s = act(s, 'accept', s.active, s.orders[1].id).state
  expect(orderLimit(s)).toBe(4)
  expect(orderLimit(quickTravel(s, 'house'))).toBe(2)
  s = generateOrder(generateOrder(s).state).state
  expect(s.orders).toHaveLength(4)
  expect(generateOrder(s).ok).toBe(false)
  s = tickWorld(setBusinessPaused(s, true), 31, 0)
  expect(orderLimit(s)).toBe(2)
  expect(s.orders).toHaveLength(4)
})
