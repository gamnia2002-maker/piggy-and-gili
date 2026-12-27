export type Point = { x: number; y: number }
export const width = 28,
  height = 22
export const nodes = {
  playerSpawn: { x: 10, y: 15 },
  barCounter: { x: 10, y: 14 },
  drinkStation: { x: 8, y: 12 },
  grillStation: { x: 12, y: 12 },
  houseDoor: { x: 7, y: 9 },
  houseCenter: { x: 7, y: 5 },
  npcEntry: { x: 2, y: 17 },
  npcOrderSpot: { x: 11, y: 15 },
  npcDiningSpot: { x: 20, y: 13 },
  npcExit: { x: 25, y: 17 },
  yardCenter: { x: 15, y: 6 },
}
export const nodeNames: Record<keyof typeof nodes, string> = {
  playerSpawn: '角色出生點',
  barCounter: '餐車櫃檯',
  drinkStation: '調酒台',
  grillStation: '烤台',
  houseDoor: '小屋入口',
  houseCenter: '小屋中央',
  npcEntry: '顧客入口',
  npcOrderSpot: '點餐處',
  npcDiningSpot: '用餐區',
  npcExit: '顧客出口',
  yardCenter: '庭院中央',
}
export const stringLights = [
  { x: 17, y: 10 },
  { x: 24, y: 10 },
  { x: 24, y: 15 },
]
export function isInsideHouse(x: number, y: number) {
  return x >= 2 && x <= 11 && y >= 2 && y <= 9
}
export function zoneAt({ x, y }: Point) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height) return null
  if (isInsideHouse(x, y)) return 'house'
  if (x >= 12 && x <= 19 && y >= 2 && y <= 9) return 'yard'
  if (x >= 4 && x <= 16 && y >= 11 && y <= 15) return 'bar'
  if (x >= 17 && x <= 24 && y >= 10 && y <= 15) return 'outdoor'
  if (x >= 2 && x <= 25 && y >= 16 && y <= 18) return x >= 20 && x <= 23 ? 'deck' : 'boardwalk'
  return y >= 20 ? 'ocean' : y === 19 ? 'beach' : 'path'
}
export function walkable(p: Point) {
  const zone = zoneAt(p)
  if (zone === 'house') return (p.x === 7 && p.y === 9) || (p.x > 2 && p.x < 11 && p.y > 2 && p.y < 9)
  return zone !== null && zone !== 'ocean'
}
