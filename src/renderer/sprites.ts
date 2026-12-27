export type Facing = 'south' | 'north' | 'west' | 'east'
export type Pose = 'idle' | 'walk1' | 'walk2' | 'blink'
export const npcIds = ['stroller', 'surfer', 'vacationer', 'photographer', 'captain', 'fan'] as const
type NpcId = (typeof npcIds)[number]

const root = `${import.meta.env.BASE_URL}sprites/v0.1.1`
const playerUrl = (id: string, dir: Facing, pose: Pose) =>
  `${root}/${id}/${id}-${dir}${pose === 'idle' ? '' : '-' + pose}.png`
export const piggySpriteUrl = (dir: Facing, pose: Pose = 'idle') => playerUrl('piggy', dir, pose)
export const giliSpriteUrl = (dir: Facing, pose: Pose = 'idle') => playerUrl('gili', dir, pose)
export const chihuahuaSpriteUrl = (id: string, dir: Facing, silhouette = false) =>
  `${root}/chihuahua-${id}/${id}-${dir}${silhouette ? '-silhouette' : ''}.png`
export const berrySpriteUrl = (dir: Facing, silhouette = false) =>
  chihuahuaSpriteUrl('berry', dir, silhouette)
export const npcSpriteUrl = (id: NpcId, dir: Facing) => `${root}/npc-${id}/${id}-${dir}.png`

const images = new Map<string, HTMLImageElement>()

function ready(url: string): HTMLImageElement | null {
  let image = images.get(url)
  if (!image) {
    image = new Image()
    images.set(url, image)
    image.onerror = () => images.delete(url)
    image.src = url
  }
  return image.complete && image.naturalWidth > 0 ? image : null
}

export function preloadV011Sprites() {
  for (const dir of ['south', 'north', 'west', 'east'] as const) {
    for (const pose of ['idle', 'walk1', 'walk2', 'blink'] as const) {
      ready(piggySpriteUrl(dir, pose))
      ready(giliSpriteUrl(dir, pose))
    }
    ready(berrySpriteUrl(dir))
  }
  for (const id of npcIds) ready(npcSpriteUrl(id, 'south'))
}

export const getPiggySprite = (dir: Facing, pose: Pose = 'idle') => ready(piggySpriteUrl(dir, pose))
export const getGiliSprite = (dir: Facing, pose: Pose = 'idle') => ready(giliSpriteUrl(dir, pose))
export const getChihuahuaSprite = (id: string, dir: Facing) => ready(chihuahuaSpriteUrl(id, dir))
export const getBerrySprite = (dir: Facing) => getChihuahuaSprite('berry', dir)
export const getNpcSprite = (id: NpcId, dir: Facing) => ready(npcSpriteUrl(id, dir))
