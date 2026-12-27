import { nodes, nodeNames, walkable, type Point } from '../data/mapLayout'
export const key = ({ x, y }: Point) => x + ',' + y
export const neighbors = ({ x, y }: Point) => [
  { x: x + 1, y },
  { x: x - 1, y },
  { x, y: y + 1 },
  { x, y: y - 1 },
]
function search(start: Point, blocked: ReadonlySet<string>, target?: Point) {
  const previous = new Map<string, Point | null>()
  if (!walkable(start) || blocked.has(key(start))) return previous
  previous.set(key(start), null)
  const queue = [start]
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    if (target && key(p) === key(target)) break
    for (const next of neighbors(p)) {
      const id = key(next)
      if (walkable(next) && !blocked.has(id) && !previous.has(id)) {
        previous.set(id, p)
        queue.push(next)
      }
    }
  }
  return previous
}
// 回傳每一步的落點，原地為空陣列，無路可走為空值。
export function findPath(start: Point, end: Point, blocked: ReadonlySet<string> = new Set()): Point[] | null {
  const route = search(start, blocked, end)
  if (!route.has(key(end))) return null
  const path: Point[] = []
  for (let p = end; key(p) !== key(start); p = route.get(key(p))!) path.push(p)
  return path.reverse()
}
// 雙向網格只需從出生點走訪一次，即可證明所有節點兩兩連通。
export function validateWalkability(blocked: ReadonlySet<string>, occupants: Point[] = []) {
  const visited = search(nodes.playerSpawn, blocked)
  for (const name of Object.keys(nodes) as (keyof typeof nodes)[]) {
    if (!visited.has(key(nodes[name])))
      return { ok: false, reason: '此位置會阻擋通往' + nodeNames[name] + '的路線' } as const
  }
  if (occupants.some((p) => !visited.has(key(p)))) return { ok: false, reason: '此位置會困住角色' } as const
  return { ok: true } as const
}
