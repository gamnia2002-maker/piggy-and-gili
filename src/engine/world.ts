import { initialLayout } from '../data/furniture'
import { menus } from '../data/menus'
import { nodes, walkable, zoneAt, type Point } from '../data/mapLayout'
import { findPath, key, neighbors } from './bfs'
import { obstacles } from './layout'
import { advanceOrders, processOrder } from './orders'
import { fail, random, success, type GameState, type Player } from './types'
export const previewLabel = '單機雙人預覽'
export function createInitialState(seed = 1): GameState {
  return {
    version: 1,
    roomId: 'local',
    processedTxIds: [],
    coins: 500,
    serial: 0,
    seed: seed >>> 0,
    players: {
      Piggy: { position: { ...nodes.playerSpawn }, path: [] },
      GiLi: { position: { ...nodes.drinkStation }, path: [] },
    },
    active: 'Piggy',
    lighting: 'day',
    steps: 0,
    remainder: 0,
    businessPaused: false,
    orders: [],
    unlockedMenus: menus.filter((m) => !m.unlockCost).map((m) => m.id),
    nextArrival: 4,
    workedAt: {},
    pieces: initialLayout.map(({ type, x, y }, i) => ({
      type,
      id: 'initial' + i,
      placement: { x, y, rotated: false },
    })),
    pets: [],
    fragments: 0,
    pity: { draws: 0, withoutNew: 0, withoutEpic: 0, withoutLegendary: 0 },
  }
}
const other = (player: Player): Player => (player === 'Piggy' ? 'GiLi' : 'Piggy')
export function switchPlayer(s: GameState) {
  return { ...s, active: other(s.active) }
}
export function movePlayer(s: GameState, target: Point) {
  const player = s.players[s.active]
  const path = findPath(player.position, target, obstacles(s.pieces))
  if (!path) return fail(s, '無法走到此位置')
  return success({ ...s, players: { ...s.players, [s.active]: { ...player, path } } })
}
export function quickTravel(s: GameState, to: 'house' | 'bar') {
  const position = to === 'house' ? nodes.houseCenter : nodes.playerSpawn
  return { ...s, players: { ...s.players, [s.active]: { position: { ...position }, path: [] } } }
}
function step(state: GameState, blocked: Set<string>) {
  const steps = state.steps + 1
  let s = advanceOrders({ ...state, steps }, 0.25)
  const players = { ...s.players }
  function wander(p: Point, stayInZone = false) {
    const choices = neighbors(p).filter(
      (q) => walkable(q) && !blocked.has(key(q)) && (!stayInZone || zoneAt(q) === zoneAt(p)),
    )
    const [next, r] = random(s)
    s = next
    return choices[Math.floor(r * choices.length)] ?? p
  }
  for (const id of ['Piggy', 'GiLi'] as const) {
    const { position, path } = players[id]
    if (path.length) {
      players[id] = blocked.has(key(path[0]))
        ? { position, path: [] }
        : { position: path[0], path: path.slice(1) }
    }
  }
  const helper = other(s.active)
  const { position, path } = players[helper]
  const order = !s.businessPaused && s.orders.find((o) => o.status === 'accepted')
  if (!path.length) {
    if (order) {
      const menu = menus.find((m) => m.id === order.menuId)!
      const target = menu.station === 'drink_station' ? nodes.drinkStation : nodes.grillStation
      const arrived = s.players[helper].path.length === 1 && key(position) === key(target)
      let assist = arrived
      if (!arrived && steps % 16 === 0) {
        const [next, r] = random(s)
        s = next
        assist = r < 0.4
      }
      if (assist) {
        if (key(position) === key(target))
          s = processOrder(s, { id: order.id, action: 'prepare', player: helper }).state
        else players[helper] = { position, path: findPath(position, target, blocked) ?? [] }
      }
    } else if (steps % 8 === 0 && !s.players[helper].path.length) {
      players[helper] = { position: wander(position, zoneAt(position) === 'bar'), path: [] }
    }
  }
  const pets = s.pets.map((pet, i) =>
    (steps + i) % 8 === 0 ? { ...pet, position: wander(pet.position, true) } : pet,
  )
  const lighting =
    steps % 4800 === 0 ? ({ day: 'sunset', sunset: 'night', night: 'day' } as const)[s.lighting] : s.lighting
  return { ...s, players, pets, lighting }
}
// 只累計遊玩時間，背景休眠期間不追算離線進度。
export function tickWorld(state: GameState, dtSec: number, _nowMs: number) {
  if (!Number.isFinite(dtSec) || dtSec <= 0) return state
  const elapsed = state.remainder + Math.min(dtSec, 3600)
  const count = Math.floor((elapsed + 1e-10) * 4)
  let s = { ...state, remainder: Math.max(0, elapsed - count / 4) }
  const blocked = obstacles(s.pieces)
  for (let i = 0; i < count; i++) s = step(s, blocked)
  return s
}
