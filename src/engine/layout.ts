import { furniture } from '../data/furniture'
import { walkable, zoneAt, type Point } from '../data/mapLayout'
import { key, validateWalkability } from './bfs'
import { transact } from './economy'
import { fail, success, type GameState, type Piece, type Placement } from './types'
export const definition = (type: string) => furniture.find((f) => f.id === type)
export function footprint(piece: Piece) {
  const cells: Point[] = []
  const p = piece.placement
  if (!p) return cells
  const { width, height } = definition(piece.type)!
  for (let i = 0; i < width; i++)
    for (let j = 0; j < height; j++)
      cells.push({ x: p.x + (p.rotated ? j : i), y: p.y + (p.rotated ? i : j) })
  return cells
}
export const obstacles = (pieces: Piece[]) => new Set(pieces.flatMap(footprint).map(key))
export function buyFurniture(state: GameState, type: string, idempotencyKey: string) {
  const item = definition(type)
  if (!item) return fail(state, '找不到這件傢俱')
  const paid = transact(state, { amount: -item.price, idempotencyKey })
  if (!paid.ok) return paid
  const serial = state.serial + 1
  return success({
    ...paid.state,
    serial,
    pieces: [...state.pieces, { id: 'piece' + serial, type, placement: null }],
  })
}
export function placeFurniture(state: GameState, id: string, placement: Placement) {
  const piece = state.pieces.find((p) => p.id === id)
  if (!piece) return fail(state, '尚未擁有這件傢俱')
  const item = definition(piece.type)!
  if (placement.rotated && !item.rotatable) return fail(state, '這件傢俱無法旋轉')
  const blocked = obstacles(state.pieces.filter((p) => p !== piece))
  const moved = { ...piece, placement }
  for (const cell of footprint(moved)) {
    if (!walkable(cell) || zoneAt(cell) !== item.zone)
      return fail(state, '請將傢俱完整放在所屬區域的可用格位')
    if (blocked.has(key(cell))) return fail(state, '此位置已有傢俱')
    blocked.add(key(cell))
  }
  const check = validateWalkability(
    blocked,
    Object.values(state.players).map((p) => p.position),
  )
  if (!check.ok) return fail(state, check.reason)
  if (state.pets.some((p) => blocked.has(key(p.position)))) return fail(state, '請等吉娃娃走開再擺放')
  return success({ ...state, pieces: state.pieces.map((p) => (p === piece ? moved : p)) })
}
export function storeFurniture(state: GameState, id: string) {
  if (!state.pieces.some((p) => p.id === id && p.placement)) return fail(state, '找不到已擺放的傢俱')
  return success({ ...state, pieces: state.pieces.map((p) => (p.id === id ? { ...p, placement: null } : p)) })
}
export function sellFurniture(state: GameState, id: string) {
  const piece = state.pieces.find((p) => p.id === id)
  if (!piece) return fail(state, '找不到可出售的傢俱')
  const paid = transact(state, {
    amount: Math.floor((definition(piece.type)!.price * 7) / 10),
    idempotencyKey: 'sell:' + id,
  })
  return paid.ok ? success({ ...paid.state, pieces: state.pieces.filter((p) => p !== piece) }) : paid
}
