import type { Point } from '../data/mapLayout'
export type Player = 'Piggy' | 'GiLi'
export type Lighting = 'day' | 'sunset' | 'night'
export type Interaction = 'pet' | 'feed' | 'play'
export type Placement = Point & { rotated: boolean }
export type Piece = { id: string; type: string; placement: Placement | null }
export type Order = {
  id: string
  menuId: string
  status: 'pending' | 'accepted' | 'preparing' | 'ready' | 'completed'
  participants: Player[]
  remaining: number
  income?: number
  teamTip?: number
}
export type Pet = { id: string; position: Point; xp: number }
export interface GameState {
  version: 1
  roomId: string
  processedTxIds: string[]
  coins: number
  serial: number
  seed: number
  players: Record<Player, { position: Point; path: Point[] }>
  active: Player
  lighting: Lighting
  steps: number
  remainder: number
  businessPaused: boolean
  orders: Order[]
  unlockedMenus: string[]
  nextArrival: number
  workedAt: Partial<Record<Player, number>>
  pieces: Piece[]
  pets: Pet[]
  fragments: number
  pity: { draws: number; withoutNew: number; withoutEpic: number; withoutLegendary: number }
}
export type Transaction = { idempotencyKey: string; amount: number }
export type OrderCommand = { id: string; action: 'accept' | 'prepare' | 'serve'; player: Player }
export type Result = { ok: true; state: GameState } | { ok: false; state: GameState; reason: string }
export const success = (state: GameState): Result => ({ ok: true, state })
export const fail = (state: GameState, reason: string): Result => ({ ok: false, state, reason })
// 將亂數種子一起存檔，讓相同的輸入可以重現。
export function random(state: GameState): [GameState, number] {
  const seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0
  return [{ ...state, seed }, seed / 4294967296]
}
