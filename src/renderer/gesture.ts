import type { Point } from '../data/mapLayout'
export type View = { camera: Point; scale: number }
export const minScale = 0.25,
  maxScale = 2.8
export const clampScale = (scale: number) => Math.max(minScale, Math.min(maxScale, scale))
export const clampCamera = ({ x, y }: Point): Point => ({
  x: Math.max(-640, Math.min(875, x)),
  y: Math.max(-120, Math.min(820, y)),
})
const middle = ([a, b]: [Point, Point]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const span = ([a, b]: [Point, Point]) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
// 讓兩指中心下方的世界座標全程跟著手指，縮放與平移同時成立。
export function pinchView(
  start: View,
  from: [Point, Point],
  to: [Point, Point],
  size: { width: number; height: number },
): View {
  const scale = clampScale((start.scale * span(to)) / span(from))
  const a = middle(from),
    b = middle(to)
  const axis = (camera: number, half: number, before: number, after: number) =>
    camera + (before - half) / start.scale - (after - half) / scale
  return {
    scale,
    camera: clampCamera({
      x: axis(start.camera.x, size.width / 2, a.x, b.x),
      y: axis(start.camera.y, size.height / 2, a.y, b.y),
    }),
  }
}
