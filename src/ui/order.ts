import type { Order } from '../engine/types'
import { useGameStore } from '../state/useGameStore'
export function advance(order: Order) {
  const s = useGameStore.getState()
  const o = s.world.orders.find((v) => v.id === order.id)
  if (!o) return
  if (o.status === 'pending') s.acceptOrder(o.id)
  if (o.status === 'accepted') s.prepareOrder(o.id)
  if (o.status === 'ready') s.serveOrder(o.id)
}
