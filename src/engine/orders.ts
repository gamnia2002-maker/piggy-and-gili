import { zoneAt } from '../data/mapLayout'
import { menus } from '../data/menus'
import { transact } from './economy'
import { definition } from './layout'
import { fail, random, success, type GameState, type Order, type OrderCommand } from './types'
export const orderPool = (s: GameState) => menus.filter((m) => s.unlockedMenus.includes(m.id))
export function unlockMenu(s: GameState, id: string) {
  const menu = menus.find((m) => m.id === id)
  if (!menu || s.unlockedMenus.includes(id)) return fail(s, '餐點不存在或已解鎖')
  if (!orderPool(s).some((m) => m.stage === menu.stage - 1)) return fail(s, '請先解鎖上一階段的餐點')
  const paid = transact(s, { amount: -menu.unlockCost, idempotencyKey: 'menu:' + id })
  return paid.ok ? success({ ...paid.state, unlockedMenus: [...s.unlockedMenus, id] }) : paid
}
export function setBusinessPaused(s: GameState, paused: boolean) {
  return paused === s.businessPaused ? s : { ...s, businessPaused: paused }
}
// 過去三十秒內有實際完成工序才計入人手。
export function orderLimit(s: GameState) {
  const active = (['Piggy', 'GiLi'] as const).every((id) => {
    const last = s.workedAt[id]
    return last !== undefined && s.steps - last < 120 && zoneAt(s.players[id].position) === 'bar'
  })
  return active ? 4 : 2
}
export function generateOrder(s: GameState) {
  if (s.businessPaused) return fail(s, '目前暫停營業')
  const active = s.orders.filter((o) => o.status !== 'completed')
  if (active.length >= orderLimit(s)) return fail(s, '目前訂單已滿')
  const pool = orderPool(s)
  if (!pool.length) return fail(s, '尚未解鎖餐點')
  const [next, roll] = random(s)
  const menu = pool[Math.floor(roll * pool.length)]
  const serial = s.serial + 1
  const order: Order = {
    id: 'order' + serial,
    menuId: menu.id,
    status: 'pending',
    participants: [],
    remaining: menu.prepSeconds,
  }
  const [timed, delay] = random(next)
  const interval = orderLimit(s) === 4 ? 18 + Math.floor(delay * 13) : 25 + Math.floor(delay * 16)
  return success({ ...timed, serial, orders: [...active, order], nextArrival: s.steps + interval * 4 })
}
export function processOrder(s: GameState, { id, action, player }: OrderCommand) {
  const current = s.orders.find((o) => o.id === id)
  if (!current || current.status === 'completed') return fail(s, '此訂單已完成或不存在')
  const participants = [...new Set([...current.participants, player])]
  const order = { ...current, participants }
  let next = s
  if (action === 'accept' && current.status === 'pending') order.status = 'accepted'
  else if (action === 'prepare' && current.status === 'accepted') order.status = 'preparing'
  else if (action === 'serve' && current.status === 'ready') {
    const menu = menus.find((m) => m.id === order.menuId)!
    const bonus = s.pieces.reduce((sum, p) => sum + (p.placement ? definition(p.type)!.tipBonus : 0), 0)
    order.teamTip = participants.length === 2 ? Math.floor((menu.price * 15) / 100) : 0
    order.income =
      menu.price - menu.ingredientCost + order.teamTip + Math.floor(menu.price * Math.min(0.05, bonus))
    const paid = transact(s, { idempotencyKey: 'serve:' + id, amount: order.income })
    if (!paid.ok) return paid
    next = paid.state
    order.status = 'completed'
  } else return fail(s, '目前無法執行這道工序')
  return success({
    ...next,
    workedAt: { ...s.workedAt, [player]: s.steps },
    orders: s.orders.map((o) => (o === current ? order : o)),
  })
}
export function advanceOrders(s: GameState, seconds: number) {
  const orders = s.orders.map((order): Order => {
    if (order.status !== 'preparing') return order
    const remaining = Math.max(0, order.remaining - seconds)
    return { ...order, remaining, status: remaining ? 'preparing' : 'ready' }
  })
  const next = { ...s, orders }
  return !s.businessPaused && s.steps >= s.nextArrival ? generateOrder(next).state : next
}
