import type { chihuahuas } from '../data/chihuahuas'
import { Art, cream, ink } from './art'
export type Dog = (typeof chihuahuas)[number]
const hats: Record<string, string> = {
  sailor: 'M31 27L26 14Q50 3 74 14L69 27Z',
  berry: 'M32 27Q30 7 49 12L42 3L54 9L62 3L56 12Q71 13 68 27Z',
  bee: 'M31 27Q31 17 42 14L34 5L40 3L47 14H54L61 3L67 5L59 15Q70 17 69 27Z',
  pig: 'M30 27Q20 1 39 12Q50 8 61 12Q80 1 70 27Z',
  barista: 'M28 26Q32 6 58 12Q69 14 69 21L80 26Z',
  cactus: 'M34 27V20H28V9H36V14H43V4H56V18H62V11H69V24Z',
  lei: 'M27 27Q20 12 37 16Q40 2 50 14Q63 1 65 16Q81 11 74 27Z',
  astro: 'M18 32Q18 2 50 2Q82 2 82 32Z',
  dino: 'M28 27L30 8L43 16L50 2L58 16L72 9L73 27Z',
  pirate: 'M18 27L14 15Q30 24 38 10Q50 0 62 10Q70 24 86 15L82 27Z',
  moon: 'M35 26Q28 6 51 3Q40 20 68 13L63 27Z',
  sun: 'M25 27L18 16L33 17L32 6L44 12L50 1L56 12L69 6L67 18L82 16L75 27Z',
}
export function dogShapes(d: Dog) {
  const a = d.coatColor,
    b = d.earColor,
    f = d.accentColor
  return [
    ['M70 77Q92 76 89 54Q104 69 87 81L75 85Z', a],
    ['M27 61Q11 79 26 91H40L43 85H57L60 91H74Q87 78 73 60Z', a],
    ['M26 64Q50 70 74 64L68 74H32Z', f],
    ['M19 39Q5 25 10 8Q23 7 36 23Q50 17 64 23Q77 7 90 8Q95 25 81 39Q92 70 50 70Q8 70 19 39Z', a],
    ['M20 32L15 14L32 25Z M80 32L85 14L68 25Z', b],
    ['M31 58Q35 49 50 50Q65 49 69 58Q66 68 50 68Q34 68 31 58', cream],
    [hats[d.hatType] || '', f],
  ] as const
}
export function dogArt(a: Art, d: Dog) {
  a.shadow(19)
  a.at(
    -22,
    -41,
    () => {
      for (const [p, col] of dogShapes(d)) {
        const path = new Path2D(p)
        a.c.lineWidth = 2
        a.c.strokeStyle = ink
        a.c.stroke(path)
        a.c.fillStyle = col
        a.c.fill(path)
      }
      for (const x of [34, 66]) {
        a.oval(x, 44, 6, 7, ink)
        a.oval(x - 2, 42, 2, 2, cream)
      }
      a.oval(50, 54, 5, 3, ink)
      a.oval(50, 61, 3, 3, '#f18384')
    },
    0.44,
  )
}
export function person(a: Art, id: string, dir: string, step: number, shadow: number) {
  const pig = id === 'Piggy',
    girl = id === 'GiLi',
    hero = pig || girl,
    back = dir === 'up',
    side = dir === 'left' || dir === 'right'
  const cloth = pig ? '#42bbc5' : girl ? '#f49864' : id,
    hat = pig ? '#ff98ae' : girl ? '#da995e' : id,
    skin = '#ffdaab'
  a.oval(shadow * 6, 2, 17 + shadow * 8, 7, '#68352844')
  a.at(
    0,
    -Math.abs(step) * 3,
    () => {
      for (const s of [-1, 1]) {
        a.oval(s * 7 + step * s * 3, -5 + step * s * 3, 6, 5, ink)
        a.oval(s * 14, -20 - step * s * 5, 6, 8, skin, ink, 1.6)
        a.oval(s * 13, -26 - step * s * 5, 6, 7, cloth, ink, 1.6)
      }
      a.rect(-13, -34, 26, 26, 8, cloth, ink)
      if (girl) a.poly(cloth, [-11, -24, 11, -24, 17, -8, -17, -8], ink)
      if (hero && !back) {
        a.rect(-9, -26, 18, 16, 4, cream, ink, 1)
        for (const s of [-1, 1]) a.oval(s * 4, -21, 2, girl ? 4 : 2, hat)
        a.oval(0, -18, 6, 5, hat)
        for (const s of [-1, 1]) a.oval(s * 2, -18, 1, 1, ink)
      }
      a.oval(0, -45, 21, girl ? 21 : 18, ink, ink)
      if (!back) {
        const dx = side ? 6 : 0
        a.oval(dx, -38, 18, 13, skin, ink, 1.5)
        for (const s of [-1, 1]) {
          a.oval(dx + s * 7 + dx * 0.5, -38, 2.1, 3, ink)
          a.oval(dx + s * 11, -34, 3, 1.6, '#fa957f')
        }
        a.line(ink, 1.4, dx - 2, -34, dx, -33, dx + 2, -34)
      }
      if (hero) {
        for (const s of [-1, 1])
          if (pig) a.oval(16 * s, -68, 8, 9, hat, ink)
          else {
            a.poly(hat, [s * 6, -63, s * 23, -84, s * 22, -54], ink)
            a.poly('#fead98', [s * 11, -63, s * 20, -77, s * 19, -59])
          }
        a.oval(0, -57, 23, 16, hat, ink)
        if (!back) {
          const dx = side ? 8 : 0
          for (const s of [-1, 1]) {
            a.oval(dx + s * 10, -59, girl ? 4 : 2.3, girl ? 5 : 3, ink)
            a.oval(dx + s * 10 - 1, -60, 1, 1, cream)
          }
          a.oval(dx, -53, 8, 5, pig ? '#ffb9c5' : cream, ink, 1.3)
          if (pig) for (const s of [-1, 1]) a.oval(dx + s * 3, -53, 1.5, 2, ink)
          else a.oval(dx, -55, 3, 2, ink)
        }
      } else {
        a.oval(0, -53, 22, 6, cloth, ink)
        a.rect(-15, -66, 30, 13, 6, cloth, ink)
        a.line(cream, 3, -14, -56, 14, -56)
      }
    },
    dir === 'left' ? -1 : 1,
    1,
  )
}
