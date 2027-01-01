import { Application, Sprite, Texture } from 'pixi.js'
import { menus } from '../data/menus'
import { isInsideHouse, walkable, zoneAt, type Point } from '../data/mapLayout'
import { definition, footprint } from '../engine/layout'
import { useGameStore } from '../state/useGameStore'
import { advance } from '../ui/order'
import { cell, iso } from './isoMath'
import { clampCamera, clampScale, pinchView, type View } from './gesture'
import { visitorAlpha, Visitors } from './visitors'
import { sound } from '../audio/sound'
import { Art, cream, ink, noise, wood } from './art'
import {
  getChihuahuaSprite,
  getGiliSprite,
  getNpcSprite,
  getPiggySprite,
  npcIds,
  preloadV011Sprites,
  type Facing,
} from './sprites'

const walkCycle = ['idle', 'walk1', 'idle', 'walk2'] as const
function customerFor(orderId: string) {
  let hash = 0
  for (const char of orderId) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  return npcIds[hash % npcIds.length]
}

const state = useGameStore.getState
function layer(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  c.lineJoin = 'round'
  c.lineCap = 'round'
  return new Art(c)
}
export class SeasideWorldRenderer {
  private app?: Application
  private canvas = document.createElement('canvas')
  private roof = layer(1400, 1100)
  private truck = layer(1200, 850)
  private base = layer(2700, 1800)
  private sky = layer(1, 1)
  private front = layer(1, 1)
  private sprites: Sprite[] = []
  private camera = { x: 40, y: 315 }
  private scale = 1
  private width = 0
  private height = 0
  private ratio = Math.min(window.devicePixelRatio || 1, 2)
  private fade = 1
  private lighting = ''
  private hits: { p: Point; action: () => void; h: number }[] = []
  private motion = new Map<string, Point & { dir: Facing }>()
  private visitors = new Visitors()
  private payments: { p: Point; income: number; start: number }[] = []
  private hearts: { p: Point; start: number }[] = []
  private stopped = false
  private frame = 0
  private last = 0
  private focus = 'all'
  async mount(host: HTMLElement) {
    preloadV011Sprites()
    const app = new Application()
    try {
      if (!window.WebGLRenderingContext) throw Error()
      await app.init({
        preference: 'webgl',
        antialias: true,
        resolution: this.ratio,
        backgroundColor: 0x5da9c6,
        autoStart: false,
      })
      if (this.stopped) {
        app.destroy(true)
        return
      }
      this.app = app
      this.canvas = app.canvas
    } catch {
      this.app = undefined
    }
    if (this.stopped) return
    host.replaceChildren(this.canvas)
    this.canvas.setAttribute('aria-label', '海邊世界，點地面移動，拖曳探索')
    this.events()
    this.draw(performance.now())
  }
  destroy() {
    this.stopped = true
    cancelAnimationFrame(this.frame)
    this.app?.destroy(true, { children: true, texture: true, textureSource: true })
    this.canvas.remove()
  }
  center(mode = 'all') {
    this.focus = mode
    const w = this.width,
      h = this.height
    this.camera =
      mode === 'house' ? { x: 60, y: 185 } : mode === 'bar' ? { x: -90, y: 392 } : { x: 42, y: 307 }
    this.scale = mode === 'all' ? Math.min(h / 938, w / 680, 1.42) : Math.min(h / 540, w / 465, 1.85)
    if (mode === 'all' && w < 600) this.camera = { x: -65, y: 298 }
  }
  view(): View {
    return { camera: { ...this.camera }, scale: this.scale }
  }
  zoom(k: number, x = this.width / 2, y = this.height / 2) {
    const s = this.scale
    this.scale = clampScale(s * k)
    this.camera.x += (x - this.width / 2) * (1 / s - 1 / this.scale)
    this.camera.y += (y - this.height / 2) * (1 / s - 1 / this.scale)
  }
  private events() {
    const c = this.canvas
    const fingers = new Map<number, Point>()
    let pinch: { view: View; from: [Point, Point] } | undefined
    let down: Point | undefined,
      drag = false,
      origin: Point
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId)
      const point = { x: e.clientX, y: e.clientY }
      fingers.set(e.pointerId, point)
      if (fingers.size > 2) return
      if (fingers.size === 2) {
        const [a, b] = fingers.values()
        pinch = { view: this.view(), from: [a, b] }
        drag = true
        return
      }
      down = point
      origin = { ...this.camera }
      drag = false
    }
    c.onpointermove = (e) => {
      if (!fingers.has(e.pointerId)) return
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch) {
        const [a, b] = fingers.values()
        Object.assign(this, pinchView(pinch.view, pinch.from, [a, b], { width: this.width, height: this.height }))
        return
      }
      if (!down) return
      const dx = e.clientX - down.x,
        dy = e.clientY - down.y
      if (Math.hypot(dx, dy) > 6) drag = true
      if (drag)
        this.camera = clampCamera({ x: origin.x - dx / this.scale, y: origin.y - dy / this.scale })
    }
    // 雙指放開其中一指後，剩下的手指接續拖曳，不會誤觸地面。
    const lift = (id: number) => {
      fingers.delete(id)
      if (fingers.size >= 2) {
        const [a, b] = fingers.values()
        pinch = { view: this.view(), from: [a, b] }
        return true
      }
      if (!pinch) return false
      pinch = undefined
      down = [...fingers.values()][0]
      origin = { ...this.camera }
      return true
    }
    c.onpointercancel = (e) => {
      if (!lift(e.pointerId)) down = undefined
    }
    c.onpointerup = (e) => {
      if (lift(e.pointerId)) return
      if (!down) return
      down = undefined
      if (drag) return
      const x = (e.clientX - this.width / 2) / this.scale + this.camera.x,
        y = (e.clientY - this.height / 2) / this.scale + this.camera.y,
        s = state()
      if (s.selection) return s.previewFurniture(cell(x, y))
      const hit = this.hits
        .slice()
        .reverse()
        .find(({ p, h }) => Math.abs(p.x - x) < Math.max(23, 16 / this.scale) && y >= p.y - h && y <= p.y + 7)
      if (hit) hit.action()
      else s.move(cell(x, y))
    }
    c.onwheel = (e) => {
      e.preventDefault()
      this.zoom(Math.exp(-e.deltaY * 0.001), e.clientX, e.clientY)
    }
  }
  private resize(w: number, h: number) {
    this.width = w
    this.height = h
    this.center(this.focus)
    this.sky = layer(w * this.ratio, h * this.ratio)
    this.front = layer(w * this.ratio, h * this.ratio)
    if (this.app) {
      this.app.renderer.resize(w, h)
      for (const sprite of this.sprites) sprite.destroy({ texture: true, textureSource: true })
      this.sprites = [this.sky, this.base, this.front].map((a) =>
        this.app!.stage.addChild(new Sprite(Texture.from(a.c.canvas))),
      )
    } else {
      this.canvas.width = w * this.ratio
      this.canvas.height = h * this.ratio
    }
  }
  private draw = (now: number) => {
    this.frame = requestAnimationFrame(this.draw)
    if (now - this.last < 30) return
    const dt = Math.min(0.12, (now - this.last) / 1000)
    this.last = now
    const w = window.innerWidth,
      h = window.innerHeight
    if (w !== this.width || h !== this.height) this.resize(w, h)
    const { world: s, selection } = state(),
      l = s.lighting,
      t = now / 1000
    const selected = s.pieces.find((p) => p.id === selection?.id)
    const zone = selected && definition(selected.type)?.zone
    const pos = s.players[s.active].position
    const inside = zone ? zone === 'house' : isInsideHouse(pos.x, pos.y)
    this.fade += ((inside ? 0.14 : 1) - this.fade) * (1 - Math.exp(-dt * 7))
    const a = this.front,
      c = a.c,
      b = this.sky,
      z = this.scale,
      r = this.ratio
    const ox = w / 2 - this.camera.x * z,
      oy = h / 2 - this.camera.y * z
    const changed = this.lighting !== l
    if (changed) {
      this.lighting = l
      this.base.c.clearRect(0, 0, 2700, 1800)
      this.roof.c.clearRect(0, 0, 1400, 1100)
      this.roof.at(600, 300, () => this.roof.house(l !== 'day'), 2)
      this.truck.c.clearRect(0, 0, 1200, 850)
      this.truck.at(900, 0, () => this.truck.truck(l !== 'day'), 2)
      this.base.at(1125, 375, () => this.base.backdrop(l), 1.5)
    }
    const night = l === 'night',
      sun = l === 'sunset'
    // 海面與角色各自更新，地形只在光影切換時重畫。
    const g = b.c.createLinearGradient(0, 0, 0, h * r)
    const colors = night
      ? ['#172944', '#266183', '#183a66']
      : sun
        ? ['#f8a074', '#f7bd86', '#519cae']
        : ['#5da9c6', '#79dcd8', '#42b3cf']
    colors.forEach((v, i) => g.addColorStop(i / 2, v))
    b.c.fillStyle = g
    b.c.fillRect(0, 0, w * r, h * r)
    b.at(
      ox * r,
      oy * r,
      () => {
        for (let i = 0; i < 1100; i++) {
          const x = noise(i) * 3400 - 1600 + Math.sin(i + t) * 6,
            y = noise(i + 605) * 2200 - 850
          b.oval(x, y, 3 + noise(i + 30) * 22, 1 + noise(i) * 2, i % 3 ? '#ffffff44' : '#11669622')
          if (i % 9 === 0) {
            b.c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2 + i)
            b.poly(cream, [
              x - 6,
              y,
              x - 1,
              y - 1,
              x,
              y - 8,
              x + 1,
              y - 1,
              x + 6,
              y,
              x + 1,
              y + 1,
              x,
              y + 8,
              x - 1,
              y + 1,
            ])
            b.c.globalAlpha = 1
          }
        }
        for (let k = 0; k < 4; k++) {
          const pts: number[] = []
          for (let i = 0; i < 275; i++) {
            const p = iso(i / 10, 19.9 + k * 0.38 + Math.sin(t * 1.7 + i * 0.12 + k) * 0.14)
            pts.push(p.x, p.y)
          }
          b.line(['#fffef5', '#d6fffa99', '#42bdc680', '#f6fffe80'][k], k === 2 ? 14 : 3, ...pts)
        }
        for (const [x, y] of [
          [-525, 85],
          [661, 309],
          [-362, 660],
          [466, 752],
        ]) {
          b.at(x, y + 4 * Math.sin(t + x), () => {
            b.oval(0, 6, 47, 5, '#23799666')
            b.poly(wood, [-34, -7, 35, -7, 21, 5, -24, 5], ink)
            b.line(ink, 3, 0, -7, 0, -77)
            b.poly(cream, [-4, -70, -4, -13, -33, -13])
            b.poly('#fc8358', [4, -61, 4, -13, 35, -13])
            b.poly('#ffcf59', [1, -77, 21, -70, 1, -65])
          })
        }
      },
      z * r,
    )
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    this.hits = []
    a.at(
      ox * r,
      oy * r,
      () => {
        if (zone)
          for (let x = 2; x <= 16; x++)
            for (let y = 2; y <= 15; y++)
              if (zoneAt({ x, y }) === zone && walkable({ x, y }))
                a.tile(x, y, () => a.poly('#53dfd577', [0, -16, 32, 0, 0, 16, -32, 0], '#087977', 1.5))
        if (sun)
          for (const [x, y, w] of [
            [5, 13, 245],
            [2, 9, 320],
            [19, 13, 64],
            [22, 12, 64],
            [16, 6, 40],
          ]) {
            a.tile(x, y, () => a.poly('#9c48253b', [-18, 0, w, w / 2, w + 95, w / 2 + 12, 72, 12]))
          }
        const furniture = (area: 'bar' | 'house') => {
          for (const p of s.pieces)
            if (p.placement && p !== selected && definition(p.type)?.zone === area) {
              const { x, y, rotated } = p.placement,
                d = definition(p.type)!
              a.tile(
                x + ((rotated ? d.height : d.width) - 1) / 2,
                y + ((rotated ? d.width : d.height) - 1) / 2,
                () => a.furniture(p.type, rotated),
              )
            }
        }
        furniture('house')
        const move = (id: string, q: Point) => {
          const target = iso(q.x, q.y),
            p = this.motion.get(id) ?? { ...target, dir: 'south' as Facing }
          const dx = target.x - p.x,
            dy = target.y - p.y,
            len = Math.hypot(dx, dy)
          if (len > 0.4) {
            if (Math.abs(dx) < 0.5) p.dir = dy < 0 ? 'north' : 'south'
            else if (dx < 0 && dy < 0) p.dir = 'north'
            else if (dx > 0 && dy > 0) p.dir = 'south'
            else p.dir = dx < 0 ? 'west' : 'east'
          }
          if (len > 75) Object.assign(p, target)
          else if (len > 0.4) {
            const f = Math.min(1, (dt * 145) / len)
            p.x += dx * f
            p.y += dy * f
          }
          this.motion.set(id, p)
          return { p, moving: len > 0.4 }
        }
        for (const pet of s.pets) {
          const { p, moving } = move(pet.id, pet.position)
          const dog = getChihuahuaSprite(pet.id, p.dir)
          const bounce = moving ? Math.abs(Math.sin(t * 17)) * 2 : 0
          if (dog) {
            a.at(p.x, p.y - bounce, () =>
              c.drawImage(dog, -25, -(50 * 226) / 256, 50, 50),
            )
          }
          if (inside || !isInsideHouse(pet.position.x, pet.position.y))
            this.hits.push({
              p,
              h: 44,
              action: () => {
                if (state().interact(pet.id, 'pet')) {
                  sound.play('bark')
                  this.hearts.push({ p: { ...p }, start: performance.now() / 1000 })
                }
              },
            })
        }
        a.at(0, (this.fade - 1) * 28, () => {
          c.globalAlpha = this.fade
          c.drawImage(this.roof.c.canvas, -300, -150, 700, 550)
        })
        c.save()
        c.globalAlpha = zone === 'bar' ? 0.19 : 1
        c.drawImage(this.truck.c.canvas, -450, 0, 600, 425)
        c.restore()
        furniture('bar')
        if (l !== 'day') {
          c.fillStyle = night ? '#11275e77' : '#ff7b2538'
          c.fillRect(-3000, -3000, 6000, 6000)
          a.lights(true)
          for (const [x, y] of [
            [5, 13],
            [9, 12],
            [3, 9.5],
            [9.6, 9.5],
            [11.5, 4],
            [11.5, 7],
          ])
            a.tile(x, y, () => a.glow(0, -55, 77))
        }
        const bubbles: (() => void)[] = []
        const actors: { y: number; draw: () => void }[] = []
        for (const { position, income } of this.visitors.update(s.orders, dt))
          this.payments.push({ p: iso(position.x, position.y), income, start: t })
        for (const v of this.visitors.list) {
          const p = iso(v.position.x, v.position.y),
            o = s.orders.find((o) => o.id === v.id),
            m = menus.find((m) => m.id === o?.menuId)
          const walking = v.phase !== 'waiting' || v.path.length > 0
          actors.push({
            y: p.y,
            draw: () =>
              a.at(p.x, p.y, () => {
                c.save()
                c.globalAlpha = visitorAlpha(v)
                const customer = getNpcSprite(customerFor(v.id), v.dir) ?? getNpcSprite(customerFor(v.id), 'south')
                if (customer) {
                  const height = walking ? 79 : 79 + Math.sin(t * 2.2 + v.slot) * 0.85
                  a.oval(0, 1, 13, 3.4, '#65483e33')
                  c.save()
                  if (walking) {
                    c.translate(0, -Math.abs(Math.sin(t * 9)) * 3)
                    c.rotate(Math.sin(t * 9) * 0.05)
                  }
                  c.drawImage(customer, -31.6, -(height * 293) / 320, 63.2, height)
                  c.restore()
                }
                c.restore()
              }),
          })
          if (v.phase === 'leaving' || !o || !m) continue
          this.hits.push({ p, h: 115, action: () => advance(o) })
          if (v.phase === 'arriving') continue
          bubbles.push(() =>
            a.at(p.x, p.y, () => {
              a.rect(-21, -112, 42, 40, 12, cream, ink)
              if (m.category === 'drink') {
                a.poly(m.iconColor, [-9, -103, 9, -103, 6, -87, -6, -87], ink, 1.6)
                a.line(ink, 1.8, 1, -96, 5, -108, 10, -108)
                a.oval(-7, -102, 5, 5, '#ffcf45', wood, 1)
              } else {
                a.rect(-11, -103, 22, 16, 7, '#ffb450', ink, 1.6)
                a.line(ink, 4, -11, -94, 11, -94)
                a.line('#7fae36', 2, -11, -97, 11, -97)
              }
              a.rect(-15, -82, 30, 5, 2, '#e9cfad')
              a.rect(
                -15,
                -82,
                30 * (o.status === 'preparing' ? 1 - o.remaining / m.prepSeconds : 1),
                5,
                2,
                o.status === 'ready' ? '#1ea47b' : '#f2995d',
              )
            }),
          )
        }
        for (const id of ['GiLi', 'Piggy'] as const) {
          const { p, moving } = move(id, s.players[id].position)
          if (!inside && isInsideHouse(s.players[id].position.x, s.players[id].position.y)) continue
          const piggy = id === 'Piggy'
          const blink = (t + (piggy ? 0 : 1.7)) % (piggy ? 4.1 : 5.3) < 0.15
          const pose = moving ? walkCycle[Math.floor(t * 9) % 4] : blink ? 'blink' : 'idle'
          const sprite = piggy ? getPiggySprite : getGiliSprite
          const playerSprite = sprite(p.dir, pose) ?? sprite(p.dir)
          if (playerSprite) {
            const height = 86 * (moving ? 1 : 1 + Math.sin(t * 2.4) * 0.009)
            actors.push({
              y: p.y,
              draw: () =>
                a.at(p.x, p.y, () =>
                  c.drawImage(playerSprite, -34.4, -(height * 292) / 320, 68.8, height),
                ),
            })
          }
          bubbles.push(() => a.at(
            p.x,
            p.y,
            () => {
              const active = s.active === id,
                w = active ? 58 : 118
              a.at(
                active ? 0 : 38 / z,
                id === 'Piggy' ? -93 : -100,
                () => {
                  a.rect(-w / 2, -11, w, 22, 11, active ? '#593825' : cream, active ? cream : ink, 1.4)
                  a.text(active ? id : id + ' 夥伴預覽', 0, 1, 14, active ? cream : ink)
                },
                Math.max(1, 0.8 / z),
              )
            },
            1.12,
          ))
        }
        // 依腳底位置排序，走在前方的人才會遮住後方的人。
        actors.sort((p, q) => p.y - q.y).forEach(({ draw }) => draw())
        for (const draw of bubbles) draw()
        if (selection?.target && selected) {
          const { target, rotated, reason } = selection
          const cells = footprint({ ...selected, placement: { ...target, rotated } })
          const last = cells.at(-1)!
          a.tile((target.x + last.x) / 2, (target.y + last.y) / 2, () => {
            c.globalAlpha = 0.7
            a.furniture(selected.type, rotated)
          })
          for (const p of cells)
            a.tile(p.x, p.y, () =>
              a.poly(
                reason ? '#ff383848' : '#0bffc248',
                [0, -16, 32, 0, 0, 16, -32, 0],
                reason ? '#cc1e26' : '#00825f',
                4,
              ),
            )
          if (reason)
            a.tile(target.x, target.y, () => {
              a.oval(0, -20, 13, 13, cream, '#cc1e26', 4)
              a.line('#cc1e26', 4, -9, -29, 9, -11)
            })
        }
        this.payments = this.payments.filter((v) => t - v.start < 1.4)
        for (const { p, income, start } of this.payments) {
          const age = t - start
          a.at(p.x, p.y - 96 - age * 34, () => {
            c.save()
            c.globalAlpha = Math.min(1, (1.4 - age) * 2)
            a.rect(-35, -13, 70, 26, 13, '#593825', '#ffcf59')
            a.text('+' + income + ' G', 0, 1, 15, '#ffe08a')
            c.restore()
          })
        }
        this.hearts = this.hearts.filter((h) => t - h.start < 1)
        for (const h of this.hearts)
          for (let k = -1; k < 2; k++)
            a.at(h.p.x + k * 15, h.p.y - 48 - (t - h.start) * 55 + 9 * Math.abs(k), () => {
              c.fillStyle = '#f23964'
              c.fill(new Path2D('M0 7 Q-14 -4 -6 -8 Q-2 -10 0 -5 Q3 -10 7 -8 Q13 -3 0 7'))
            })
      },
      z * r,
    )
    if (this.app) {
      this.sprites.forEach((sp, i) => {
        if (i === 1) {
          sp.position.set(ox - 750 * z, oy - 250 * z)
          sp.scale.set(z / 1.5)
        } else sp.scale.set(1 / r)
        if (i !== 1 || changed) sp.texture.source.update()
      })
      this.app.render()
    } else {
      const out = this.canvas.getContext('2d')!
      out.drawImage(b.c.canvas, 0, 0)
      out.drawImage(this.base.c.canvas, (ox - 750 * z) * r, (oy - 250 * z) * r, 1800 * z * r, 1200 * z * r)
      out.drawImage(c.canvas, 0, 0)
    }
  }
}
