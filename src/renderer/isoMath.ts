import type { Point } from '../data/mapLayout'
export const tileW = 64,
  tileH = 32
export function iso(x: number, y: number): Point {
  return { x: ((x - y) * tileW) / 2, y: ((x + y) * tileH) / 2 }
}
export function cell(x: number, y: number): Point {
  return { x: Math.round(y / tileH + x / tileW), y: Math.round(y / tileH - x / tileW) }
}
