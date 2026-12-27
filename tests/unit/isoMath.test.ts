import { expect, it } from 'vitest'
import { cell, iso } from '../../src/renderer/isoMath'
import { width, height } from '../../src/data/mapLayout'
it('等角座標往返涵蓋整座島，格心附近也能選到同一格', () => {
  for (let x = 0; x < width; x++)
    for (let y = 0; y < height; y++) {
      const p = iso(x, y)
      expect(cell(p.x, p.y)).toEqual({ x, y })
      expect(cell(p.x + 7, p.y + 4)).toEqual({ x, y })
    }
})
