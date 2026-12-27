export type Facing = 'south' | 'north' | 'west' | 'east'

const root = `${import.meta.env.BASE_URL}sprites/v0.1.1`
export const piggySpriteUrl = (dir: Facing) => `${root}/piggy/piggy-${dir}.png`
export const giliSpriteUrl = (dir: Facing) => `${root}/gili/gili-${dir}.png`
export const berrySpriteUrl = (dir: Facing, silhouette = false) =>
  `${root}/chihuahua-berry/berry-${dir}${silhouette ? '-silhouette' : ''}.png`

const images = new Map<string, HTMLImageElement>()

export function preloadV011Sprites() {
  for (const dir of ['south', 'north', 'west', 'east'] as const) {
    for (const url of [piggySpriteUrl(dir), giliSpriteUrl(dir), berrySpriteUrl(dir)]) {
      if (images.has(url)) continue
      const image = new Image()
      images.set(url, image)
      image.onerror = () => images.delete(url)
      image.src = url
    }
  }
}

function ready(url: string): HTMLImageElement | null {
  const image = images.get(url)
  return image?.complete && image.naturalWidth > 0 ? image : null
}

export const getPiggySprite = (dir: Facing) => ready(piggySpriteUrl(dir))
export const getGiliSprite = (dir: Facing) => ready(giliSpriteUrl(dir))
export const getBerrySprite = (dir: Facing) => ready(berrySpriteUrl(dir))
