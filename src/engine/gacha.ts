import { affinityLevels, chihuahuas, rarityOrder, type Rarity } from '../data/chihuahuas'
import { nodes } from '../data/mapLayout'
import { transact } from './economy'
import { fail, random, success, type GameState, type Interaction, type Result } from './types'
export const duplicateValue = { common: 10, rare: 20, epic: 40, legendary: 80 }
export const exchangeCost = { common: 30, rare: 60, epic: 120, legendary: 240 }
export const drawPrice = 600
export const affinity = (xp: number) => affinityLevels.filter((l) => l.xp <= xp).at(-1)!
const owns = (s: GameState, id: string) => s.pets.some((p) => p.id === id)
function adopt(s: GameState, id: string) {
  const position = s.pets.length % 2 ? nodes.houseCenter : nodes.yardCenter
  return { ...s, pets: [...s.pets, { id, position: { ...position }, xp: 0 }] }
}
// 剪影只描述幾何形狀，避免帽型代碼與角色名稱相同。
const outlines = [
  '低平帽沿',
  '圓頂葉尖',
  '雙觸角',
  '圓耳兜帽',
  '短帽沿',
  '高頂分枝',
  '環狀花瓣',
  '球形頭罩',
  '鋸齒冠',
  '寬帽沿',
  '弧形冠',
  '放射冠',
]
export function getCodexEntryView(s: GameState, number: number) {
  const dog = chihuahuas.find((d) => d.number === number)
  if (!dog) return null
  const pet = s.pets.find((p) => p.id === dog.id)
  if (!pet)
    return {
      unlocked: false,
      number,
      rarity: dog.rarity,
      silhouette: {
        head: outlines[number - 9] ?? '尖耳',
        tail: number === 4 ? '短尾' : number === 7 ? '蓬尾' : '翹尾',
      },
    } as const
  return { ...dog, unlocked: true, xp: pet.xp, affinity: affinity(pet.xp) } as const
}
export function rollRarity(value: number): Rarity {
  return value < 0.55 ? 'common' : value < 0.85 ? 'rare' : value < 0.97 ? 'epic' : 'legendary'
}
type DrawResult =
  | Extract<Result, { ok: false }>
  | { ok: true; state: GameState; id: string; isNew: boolean; fragments: number }
export function drawGacha(s: GameState, idempotencyKey: string): DrawResult {
  const paid = transact(s, { amount: -drawPrice, idempotencyKey })
  if (!paid.ok) return paid
  const [rolled, r] = random(paid.state)
  const [next, pick] = random(rolled)
  const pity = s.pity
  const missing = chihuahuas.filter((d) => !owns(s, d.id))
  const requireNew = missing.length > 0 && (pity.draws === 0 || pity.withoutNew >= 3)
  let pool = requireNew ? missing : chihuahuas
  // 若保底互斥，保留未達標的計數，下一抽再套用。
  if (pity.withoutLegendary >= 24 && pool.some((d) => d.rarity === 'legendary'))
    pool = pool.filter((d) => d.rarity === 'legendary')
  else if (pity.withoutEpic >= 9 && pool.some((d) => rarityOrder.indexOf(d.rarity) >= 2))
    pool = pool.filter((d) => rarityOrder.indexOf(d.rarity) >= 2)
  const rarity = rollRarity(r)
  const same = pool.filter((d) => d.rarity === rarity)
  if (same.length) pool = same
  else if (pity.withoutEpic >= 9 && pool.some((d) => d.rarity === 'epic'))
    pool = pool.filter((d) => d.rarity === 'epic')
  const fresh = pool.filter((d) => !owns(s, d.id))
  if (fresh.length) pool = fresh
  const dog = pool[Math.floor(pick * pool.length)]
  const isNew = !owns(s, dog.id)
  const fragments = isNew ? 0 : duplicateValue[dog.rarity]
  const state = {
    ...(isNew ? adopt(next, dog.id) : next),
    fragments: s.fragments + fragments,
    pity: {
      draws: pity.draws + 1,
      withoutNew: isNew ? 0 : pity.withoutNew + 1,
      withoutEpic: rarityOrder.indexOf(dog.rarity) >= 2 ? 0 : pity.withoutEpic + 1,
      withoutLegendary: dog.rarity === 'legendary' ? 0 : pity.withoutLegendary + 1,
    },
  }
  return { ok: true, state, id: dog.id, isNew, fragments }
}
export function exchangePet(s: GameState, id: string) {
  const dog = chihuahuas.find((d) => d.id === id)
  if (!dog || owns(s, id)) return fail(s, '請選擇尚未收藏的吉娃娃')
  const cost = exchangeCost[dog.rarity]
  if (s.fragments < cost) return fail(s, '爪印碎片不足')
  return success(adopt({ ...s, fragments: s.fragments - cost }, id))
}
export function interact(s: GameState, id: string, action: Interaction) {
  const pet = s.pets.find((p) => p.id === id)
  if (!pet) return fail(s, '尚未收藏這隻吉娃娃')
  const xp = Math.min(280, pet.xp + { pet: 5, feed: 10, play: 15 }[action])
  if (xp === pet.xp) return success(s)
  return success({ ...s, pets: s.pets.map((p) => (p === pet ? { ...pet, xp } : p)) })
}
