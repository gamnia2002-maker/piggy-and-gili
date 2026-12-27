import 'fake-indexeddb/auto'
import { expect, it, vi } from 'vitest'
import { createGameStore } from '../../src/state/useGameStore'
import { SaveStore } from '../../src/storage/saveStore'
import { nodes } from '../../src/data/mapLayout'
import { createInitialState } from '../../src/engine/world'

it('透過狀態層共同出餐、存檔、重新載入與重置', async () => {
  const db = new SaveStore('共同出餐')
  const store = createGameStore(db, 1)
  const get = store.getState
  await get().load()
  get().tick(1, 1000)
  const id = get().world.orders[0].id
  expect(get().acceptOrder(id)).toBe(true)
  get().switchPlayer()
  expect(get().prepareOrder(id)).toBe(true)
  get().pauseBusiness(true)
  get().tick(10, 11000)
  expect(get().serveOrder(id)).toBe(true)
  expect(get().serveOrder(id)).toBe(false)
  expect(get().world.coins).toBeGreaterThan(500)
  get().enterHouse()
  expect(get().world.players.GiLi.position).toEqual(nodes.houseCenter)
  get().returnToBar()
  get().setLighting('night')
  get().unlockMenu('mojito')
  await get().flush()
  const second = createGameStore(db, 2).getState
  expect(await second().load()).toBe(true)
  expect(second().world).toEqual(get().world)
  expect(second().serveOrder(id)).toBe(false)
  expect(await second().reset()).toBe(true)
  expect(await db.load()).toEqual(second().world)
  expect(second().world.coins).toBe(500)
  db.close()
})
it('佈置預覽不改動世界，確認時重驗最新角色位置', async () => {
  const save = vi.fn(async () => {})
  const get = createGameStore({ save, load: async () => undefined }).getState
  get().buyFurniture('surf')
  await get().flush()
  const before = get().world
  const id = before.pieces.at(-1)!.id
  get().selectFurniture(id)
  get().previewFurniture(nodes.barCounter)
  expect(get().selection?.reason).toContain('餐車櫃檯')
  expect(get().confirmFurniture()).toBe(false)
  get().previewFurniture({ x: 9, y: 14 })
  get().rotateFurniture()
  expect(get().selection?.reason).toBeUndefined()
  await get().flush()
  expect(get().world).toBe(before)
  expect(save).toHaveBeenCalledTimes(1)
  get().move({ x: 9, y: 15 })
  get().tick(0.25, 250)
  expect(get().confirmFurniture()).toBe(false)
  expect(get().error).toContain('角色')
  get().previewFurniture({ x: 6, y: 11 })
  expect(get().confirmFurniture()).toBe(true)
  expect(get().storeFurniture(id)).toBe(true)
  expect(get().sellFurniture(id)).toBe(true)
  await get().flush()
  expect(get().world.coins).toBe(440)
})
it('暫停存檔時仍可抽取、兌換與培養，解除暫停後同步', async () => {
  const save = vi.fn(async () => {})
  const get = createGameStore({
    save,
    load: async () => ({ ...createInitialState(), coins: 2000, fragments: 240 }),
  }).getState
  await get().load()
  get().pauseSaving(true)
  const reward = get().draw('第一次')!
  expect(get().draw('第一次')).toBeUndefined()
  expect(get().exchangePet('luna')).toBe(true)
  get().interact(reward.id, 'play')
  await get().flush()
  expect(save).not.toHaveBeenCalled()
  get().pauseSaving(false)
  await get().flush()
  expect(save).toHaveBeenCalledExactlyOnceWith(get().world)
  expect(get().world.pets[0].xp).toBe(15)
  expect(get().world.coins).toBe(1400)
})
it('載入失敗後不以初始資料覆蓋原存檔，重新讀取可取回進度', async () => {
  const save = vi.fn(async () => {})
  const load = vi.fn(async () => ({ ...createInitialState(), coins: 880 })).mockRejectedValueOnce(new Error())
  const get = createGameStore({ save, load }).getState
  expect(await get().load()).toBe(false)
  expect(get().error).toContain('讀取')
  get().tick(5, 5000)
  await get().flush()
  expect(save).not.toHaveBeenCalled()
  expect(await get().load()).toBe(true)
  expect(get().world.coins).toBe(880)
})
