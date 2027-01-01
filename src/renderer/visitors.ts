import { nodes, type Point } from '../data/mapLayout'
import type { Order } from '../engine/types'
import type { Facing } from './sprites'

const lane = nodes.npcEntry.y
const speed = 4.2
export const slotAt = (i: number): Point => ({ x: 12.6 + i * 2, y: 15.6 })
export type Visitor = {
  id: string
  position: Point
  path: Point[]
  slot: number
  dir: Facing
  phase: 'arriving' | 'waiting' | 'leaving'
  age: number
}
export type Payment = { position: Point; income: number }
// 顧客走位純屬畫面表現，不寫入存檔，也不影響訂單計時。
export class Visitors {
  private all = new Map<string, Visitor>()
  get list() {
    return [...this.all.values()]
  }
  update(orders: Order[], dt: number): Payment[] {
    const payments: Payment[] = []
    const active = orders.filter((o) => o.status !== 'completed')
    active.forEach(({ id }, slot) => {
      const target = slotAt(slot)
      const v = this.all.get(id)
      if (!v)
        this.all.set(id, {
          id,
          position: { ...nodes.npcEntry },
          path: [{ x: target.x, y: lane }, target],
          slot,
          dir: 'south',
          phase: 'arriving',
          age: 0,
        })
      else if (v.slot !== slot) {
        v.slot = slot
        v.path = v.phase === 'arriving' ? [{ x: target.x, y: lane }, target] : [target]
      }
    })
    for (const v of this.all.values()) {
      v.age += dt
      if (v.phase !== 'leaving' && !active.some((o) => o.id === v.id)) {
        v.phase = 'leaving'
        v.path = [{ x: v.position.x, y: lane }, { ...nodes.npcExit }]
        const income = orders.find((o) => o.id === v.id)?.income
        if (income) payments.push({ position: { ...v.position }, income })
      }
      let left = speed * dt
      while (v.path.length && left > 0) {
        const dx = v.path[0].x - v.position.x,
          dy = v.path[0].y - v.position.y,
          distance = Math.hypot(dx, dy)
        if (distance > 0.01)
          v.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'south' : 'north') : dy > 0 ? 'west' : 'east'
        if (distance <= left) {
          v.position = v.path.shift()!
          left -= distance
        } else {
          v.position = {
            x: v.position.x + (dx / distance) * left,
            y: v.position.y + (dy / distance) * left,
          }
          left = 0
        }
      }
      if (v.path.length) continue
      if (v.phase === 'leaving') this.all.delete(v.id)
      else {
        v.phase = 'waiting'
        v.dir = 'south'
      }
    }
    return payments
  }
}
export function visitorAlpha(v: Visitor) {
  const { x, y } = nodes.npcExit
  if (v.phase === 'leaving') return Math.min(1, Math.hypot(x - v.position.x, y - v.position.y) / 2)
  return Math.min(1, v.age / 0.5)
}
