import { menus } from '../data/menus'
import type { GameState } from '../engine/types'
export type Cue =
  | 'arrive'
  | 'accept'
  | 'pour'
  | 'sizzle'
  | 'ready'
  | 'coin'
  | 'buy'
  | 'place'
  | 'unlock'
  | 'error'
  | 'bark'
  | 'shake'
  | 'reveal'
  | 'fanfare'
type View = { world: GameState; error: string | null; loading: boolean }
// 由前後兩份狀態推導音效，遊戲引擎完全不需要知道聲音存在。
export function cuesFor(prev: View, next: View): Cue[] {
  const cues: Cue[] = []
  if (next.error && next.error !== prev.error) cues.push('error')
  const a = prev.world,
    b = next.world
  if (prev.loading || next.loading || a === b) return cues
  if (a.orders !== b.orders)
    for (const order of b.orders) {
      const before = a.orders.find((o) => o.id === order.id)?.status
      if (before === order.status) continue
      if (order.status === 'pending') cues.push('arrive')
      else if (order.status === 'accepted') cues.push('accept')
      else if (order.status === 'preparing')
        cues.push(menus.find((m) => m.id === order.menuId)?.category === 'drink' ? 'pour' : 'sizzle')
      else if (order.status === 'ready') cues.push('ready')
      else if (before) cues.push('coin')
    }
  if (b.unlockedMenus.length > a.unlockedMenus.length) cues.push('unlock')
  if (a.pieces !== b.pieces) {
    if (b.pieces.length > a.pieces.length) cues.push('buy')
    else if (b.pieces.length < a.pieces.length) cues.push('coin')
    else cues.push('place')
  }
  return cues
}
