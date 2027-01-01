import { describe, expect, it } from 'vitest'
import { cuesFor } from '../../src/audio/cues'
import { nodes } from '../../src/data/mapLayout'
import { generateOrder, processOrder } from '../../src/engine/orders'
import type { GameState, Order } from '../../src/engine/types'
import { createInitialState } from '../../src/engine/world'
import { maxScale, pinchView } from '../../src/renderer/gesture'
import { slotAt, Visitors } from '../../src/renderer/visitors'

const size = { width: 390, height: 844 }
const at = (x: number, y: number) => ({ x, y })
describe('雙指縮放', () => {
  const start = { camera: at(0, 300), scale: 1 }
  it('放大時兩指中心的世界座標保持不動', () => {
    const next = pinchView(start, [at(80, 500), at(120, 500)], [at(60, 500), at(140, 500)], size)
    expect(next.scale).toBe(2)
    expect((100 - 195) / next.scale + next.camera.x).toBeCloseTo(100 - 195)
    expect((500 - 422) / next.scale + next.camera.y).toBeCloseTo(300 + 78)
  })
  it('間距不變時只平移，並限制縮放上限', () => {
    const pan = pinchView(start, [at(0, 0), at(100, 0)], [at(50, 20), at(150, 20)], size)
    expect(pan).toEqual({ scale: 1, camera: at(-50, 280) })
    expect(pinchView(start, [at(0, 0), at(1, 0)], [at(0, 0), at(390, 0)], size).scale).toBe(maxScale)
  })
})
describe('顧客走位', () => {
  const order = (id: string, status: Order['status'] = 'pending'): Order => ({
    id,
    menuId: 'tea',
    status,
    participants: [],
    remaining: 3,
  })
  const run = (v: Visitors, orders: Order[], seconds: number) => {
    for (let i = 0; i < seconds * 30; i++) v.update(orders, 1 / 30)
  }
  it('從入口走到點餐處，完成後付款並由出口離場', () => {
    const v = new Visitors()
    v.update([order('a')], 0)
    expect(v.list[0]).toMatchObject({ phase: 'arriving', position: nodes.npcEntry })
    run(v, [order('a')], 5)
    expect(v.list[0]).toMatchObject({ phase: 'waiting', position: slotAt(0), dir: 'south' })
    const done = { ...order('a', 'completed'), income: 19 }
    expect(v.update([done], 0.03)).toEqual([{ position: slotAt(0), income: 19 }])
    expect(v.update([done], 0.03)).toEqual([])
    expect(v.list[0].phase).toBe('leaving')
    run(v, [done], 5)
    expect(v.list).toEqual([])
  })
  it('前方客人離開後，後方客人往前遞補', () => {
    const v = new Visitors()
    run(v, [order('a'), order('b')], 6)
    expect(v.list[1].position).toEqual(slotAt(1))
    run(v, [order('b')], 2)
    expect(v.list.find((x) => x.id === 'b')).toMatchObject({ phase: 'waiting', position: slotAt(0) })
  })
  it('讀檔時已完成的訂單不會重新出現客人', () => {
    const v = new Visitors()
    expect(v.update([{ ...order('a', 'completed'), income: 9 }], 1)).toEqual([])
    expect(v.list).toEqual([])
  })
})
describe('音效觸發', () => {
  const view = (world: GameState, patch = {}) => ({ world, error: null, loading: false, ...patch })
  it('訂單每道工序各觸發一次', () => {
    const empty = createInitialState(1)
    const pending = generateOrder(empty).state
    const { id } = pending.orders[0]
    const accepted = processOrder(pending, { id, action: 'accept', player: 'Piggy' }).state
    expect(cuesFor(view(empty), view(pending))).toEqual(['arrive'])
    expect(cuesFor(view(pending), view(accepted))).toEqual(['accept'])
    expect(cuesFor(view(accepted), view(accepted))).toEqual([])
    const ready = { ...accepted, orders: [{ ...accepted.orders[0], status: 'ready' as const }] }
    const served = processOrder(ready, { id, action: 'serve', player: 'Piggy' }).state
    expect(cuesFor(view(ready), view(served))).toEqual(['coin'])
  })
  it('讀檔不播放訂單音效，新的錯誤只提示一次', () => {
    const empty = createInitialState(1)
    const loaded = generateOrder(empty).state
    expect(cuesFor(view(empty, { loading: true }), view(loaded, { loading: true }))).toEqual([])
    expect(cuesFor(view(empty), view(empty, { error: '海灣幣不足' }))).toEqual(['error'])
    expect(cuesFor(view(empty, { error: 'x' }), view(empty, { error: 'x' }))).toEqual([])
  })
})
