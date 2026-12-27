import { iso } from './isoMath'
import { stringLights, zoneAt } from '../data/mapLayout'
import type { Lighting } from '../engine/types'
import { definition } from '../engine/layout'

export const cream = '#fff7dd',
  wood = '#a35d39',
  ink = '#603e32',
  teal = '#259398'
export const noise = (i: number) => Math.abs(Math.sin(i * 312.77 + 12) * 43467) % 1
export class Art {
  constructor(public c: CanvasRenderingContext2D) {}
  at(x: number, y: number, draw: () => void, s = 1, sy = s) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(s, sy)
    draw()
    c.restore()
  }
  tile(x: number, y: number, draw: () => void, s = 1) {
    const p = iso(x, y)
    this.at(p.x, p.y, draw, s)
  }
  path(color: string, stroke = '', width = 2) {
    const c = this.c
    if (color) {
      c.fillStyle = color
      c.fill()
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  oval(x: number, y: number, w: number, h: number, color: string, stroke = '', width = 2) {
    this.c.beginPath()
    this.c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    this.path(color, stroke, width)
  }
  rect(x: number, y: number, w: number, h: number, r: number, color: string, stroke = '', width = 2) {
    this.c.beginPath()
    this.c.roundRect(x, y, w, h, r)
    this.path(color, stroke, width)
  }
  poly(color: string, p: number[], stroke = '', width = 2) {
    this.c.beginPath()
    for (let i = 0; i < p.length; i += 2) this.c.lineTo(p[i], p[i + 1])
    if (color) this.c.closePath()
    this.path(color, stroke, width)
  }
  line(color: string, w: number, ...p: number[]) {
    this.poly('', p, color, w)
  }
  text(t: string, x: number, y: number, size: number, color = ink) {
    const c = this.c
    c.font = 'bold ' + size + 'px "PingFang TC", "Noto Sans CJK TC", Tw, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(t, x, y)
  }
  shadow(w: number, h = w * 0.38) {
    this.oval(3, 2, w, h, '#593b3938')
    this.oval(1, 1, w * 0.73, h * 0.7, '#593b3925')
  }
  glow(x: number, y: number, r: number) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, '#fff5a4ef')
    g.addColorStop(0.28, '#ffc34c88')
    g.addColorStop(1, '#ffaf3700')
    this.c.fillStyle = g
    this.c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  // 以沿格線傾斜的兩個立面組成立體木作
  face(x: number, y: number, side: number, draw: () => void) {
    this.at(x, y, () => {
      this.c.transform(side, 0.5, 0, 1, 0, 0)
      draw()
    })
  }
  box(w: number, d: number, h: number, top: string, left: string, right: string) {
    this.poly(left, [0, 0, w, w / 2, w, w / 2 - h, 0, -h])
    this.poly(right, [w, w / 2, w + d, (w - d) / 2, w + d, (w - d) / 2 - h, w, w / 2 - h])
    this.poly(top, [0, -h, w, w / 2 - h, w + d, (w - d) / 2 - h, d, -d / 2 - h])
  }
  palm() {
    this.shadow(43)
    for (let i = 0; i < 13; i++) {
      const x = -Math.sin(i * 0.19) * 14
      this.oval(x, -i * 7, 10 - i * 0.32, 7, '#995532')
      this.oval(x - 2, -i * 7 - 2, 8 - i * 0.32, 5, '#d59150')
    }
    this.at(
      -10,
      -89,
      () => {
        for (let i = 0; i < 10; i++) {
          this.at(0, 0, () => {
            this.c.rotate(i * 0.628)
            const l = 54 + noise(i) * 24
            this.poly(i % 2 ? '#208466' : '#136c58', [
              0,
              0,
              12,
              -17,
              15,
              -32,
              9,
              -28,
              14,
              -39,
              8,
              -48,
              0,
              -l,
              -6,
              -39,
              -4,
              -34,
              -10,
              -38,
              -10,
              -19,
            ])
            this.poly(i % 2 ? '#70bb55' : '#a8ce54', [0, 0, 0, -l, 8, -48, 14, -39, 9, -28, 15, -32, 12, -17])
          })
        }
        for (const i of [-1, 0, 1]) this.oval(i * 8, 10 - Math.abs(i) * 6, 6, 7, '#a65c32', ink, 1)
      },
      1,
      0.68,
    )
  }
  bush(seed: number) {
    this.shadow(29)
    for (let i = 0; i < 14; i++) {
      const x = noise(seed + i) * 46 - 23,
        y = -noise(seed - i) * 22
      this.oval(x, y, 10, 10, '#398961')
      this.oval(x - 1, y - 4, 9, 7, i % 3 ? '#7ebc55' : '#aed459')
      if (i % 3 === 0) {
        for (let j = 0; j < 5; j++)
          this.oval(
            x + 4 * Math.cos(j * 1.257),
            y - 8 + 4 * Math.sin(j * 1.257),
            3,
            3,
            i % 2 ? cream : '#ff7862',
          )
        this.oval(x, y - 8, 2, 2, '#ffb323')
      }
    }
  }
  ground() {
    const c = this.c
    for (let j = 0; j < 3; j++) {
      c.beginPath()
      for (let i = 0; i < 200; i++) {
        const a = (i * Math.PI) / 100,
          r = 1 + 0.013 * Math.sin(17 * a) + 0.007 * Math.cos(31 * a)
        const x =
          13.5 + (14.25 + j * -0.46) * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.32) * r
        const y =
          9.55 + (10.75 - j * 0.42) * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.32) * r
        const p = iso(x, y)
        c.lineTo(p.x, p.y)
      }
      this.path(['#ecfff4', '#f2ce8b', '#ffe4a9'][j])
    }
    for (let i = 0; i < 1800; i++)
      this.tile(noise(i) * 26 + 0.5, noise(i + 623) * 18.3 + 0.4, () =>
        this.oval(0, 0, noise(i + 25) * 3 + 0.5, 1, i % 3 ? '#da994858' : '#fff5cc'),
      )
    for (let x = 1; x < 26; x++)
      for (let y = 1; y < 20; y++) {
        const z = zoneAt({ x, y })
        this.tile(x, y, () => {
          if (z === 'yard' || (x < 22 && y < 10)) {
            this.oval(0, 0, 42, 23, ['#afcf69', '#b9d673', '#b5d46d'][Math.floor(noise(x + y * 21) * 3)])
            for (let k = 0; k < 6; k++) {
              const a = noise(x + 13 * y + k) * 50 - 25,
                b = noise(y + k) * 25 - 12
              this.line('#95bb58', 2, a - 2, b - 4, a, b, a + 3, b - 3)
            }
          }
          if (z === 'boardwalk' || z === 'deck' || z === 'house' || z === 'outdoor' || z === 'bar') {
            const board = z === 'boardwalk' || z === 'deck'
            if (y === 18) this.at(-32, 0, () => this.box(32, 32, 10, '#af673e', '#aa603f', '#8b533a'))
            this.at(-32, board ? -10 : 0, () => {
              for (let k = 0; k < 3; k++) {
                const a = (k * 32) / 3
                const n = noise(x * 42 + y * 3 + k)
                this.poly(
                  board
                    ? ['#db9561', '#e6a469', '#eeb078'][Math.floor(n * 3)]
                    : ['#f5c98c', '#f3bf7f', '#ffda9e'][Math.floor(n * 3)],
                  [a, -a / 2, a + 32, 16 - a / 2, a + 43, 10.5 - a / 2, a + 11, -5.5 - a / 2],
                  '#ac643a88',
                  0.8,
                )
                this.line('#fff2c680', 1, a + 1, -a / 2, a + 31, 15 - a / 2)
                this.line('#a6603138', 1, a + 10, -a / 2, a + 12 + 15 * n, 1 - a / 2 + 7.5 * n)
              }
            })
          }
          if (y === 19 && x % 2) {
            this.oval(0, 0, 8, 4, '#cf9659')
            this.oval(0, -2, 7, 4, x % 3 ? cream : '#a19b89')
            this.oval(9, 4, 4, 3, '#ed8868')
          }
        })
      }
    for (let i = 0; i < 24; i++)
      this.tile(11 + i * 0.39, 8.7 - Math.sin(i * 0.25) * 1.1, () => {
        this.oval(0, 1, 11, 6, '#ad965f')
        this.oval(0, -1, 11, 6, '#fff0c5')
      })
    for (let x = 2; x <= 25; x += 1.5)
      this.tile(x, 18.36, () => {
        if (x < 24.5) this.line('#965437', 5, 0, -31, 48, -7)
        this.rect(-5, -41, 10, 41, 3, wood)
        this.oval(0, -41, 6, 3, '#ffd89b', wood)
        this.rect(-6, -35, 12, 5, 2, cream)
      })
    for (const x of [5, 17, 22])
      this.tile(x, 17, () => {
        this.at(-30, -18, () => this.box(54, 15, 16, '#ffcd85', wood, ink))
        this.face(-15, -26, 1, () => {
          for (const a of [3, 49]) this.rect(a, -26, 4, 32, 1, ink)
          for (const a of [-30, -19]) this.rect(0, a, 56, 9, 2, '#cf7842', wood)
        })
      })
    for (let i = 0; i < 22; i++) this.tile(1 + i, 1.3, () => this.bush(i), 0.9)
    for (const [x, y] of [
      [2, 5],
      [4, 1],
      [12, 1],
      [18, 2],
      [21, 3],
      [24, 6],
      [2, 12],
      [3, 15],
      [26, 12],
      [26, 16],
      [15, 9],
    ]) {
      this.tile(
        x,
        y,
        () => {
          this.palm()
          this.bush(x)
        },
        1.1 + noise(x) * 0.45,
      )
    }
    for (let i = 0; i < 7; i++) this.tile(12.5 + i, 3.7, () => this.bush(i), 0.68)
    this.tile(16, 6, () => {
      this.shadow(44)
      this.at(-42, 0, () => this.box(44, 42, 39, cream, '#e79e54', '#af673b'))
      this.poly('#d65635', [-50, -39, -27, -58, 0, -15, 47, -39, 20, -82, -27, -58], wood)
      this.face(-42, 0, 1, () => {
        this.rect(10, -30, 24, 30, 10, ink)
        this.oval(22, -37, 4, 4, cream)
      })
    })
    this.tile(1.5, 9.5, () => {
      this.box(320, 256, 5, '#efb878', wood, ink)
      for (let i = 0; i < 18; i++) this.line('#d69154', 1, i * 18, i * 9 - 5, i * 18 + 256, i * 9 - 133)
      this.face(256, -128, 1, () => this.rect(0, -100, 320, 96, 0, cream))
      this.face(256, -128, -1, () => this.rect(0, -100, 256, 96, 0, '#f5d4a3'))
      for (const side of [-1, 1])
        this.face(256, -128, side, () => {
          for (const x of [54, 168]) {
            this.rect(x, -86, 56, 53, 3, '#84cdda', wood, 5)
            this.line(cream, 3, x + 28, -84, x + 28, -35)
            this.line(cream, 3, x + 3, -59, x + 53, -59)
            this.rect(x - 6, -33, 68, 6, 1, wood)
          }
          this.rect(0, -14, side === 1 ? 320 : 256, 9, 0, wood)
        })
      this.oval(295, -3, 74, 36, '#e18a59', '#ffe8b7', 6)
      this.oval(295, -3, 59, 27, '#e18a59', '#ffc890', 2)
    })
  }
  house(lit: boolean) {
    this.tile(1.5, 9.5, () => {
      for (const side of [1, -1])
        this.face(side === 1 ? 0 : 576, side === 1 ? 0 : 32, side, () => {
          const w = side === 1 ? 320 : 256
          this.rect(0, -110, w, 110, 1, side === 1 ? cream : '#efcb99', wood, 3)
          for (let i = 1; i < 10; i++) this.line('#c58c5744', 1, 0, -i * 11, w, -i * 11)
          for (const x of [0, w - 9]) this.rect(x, -106, 9, 106, 0, wood)
          this.rect(0, -9, w, 9, 0, '#b57143')
          for (const x of side === 1 ? [38, 238] : [36, 152]) {
            this.rect(x, -76, 51, 49, 3, '#a46541', cream, 4)
            this.rect(x + 4, -72, 43, 40, 2, lit ? '#ffdf81' : '#85c8d7')
            this.poly('#ffffff58', [x + 5, -71, x + 26, -71, x + 5, -42])
            this.line(cream, 3, x + 25, -72, x + 25, -32)
            this.line(cream, 3, x + 5, -54, x + 46, -54)
            for (const d of [-15, 51]) this.rect(x + d, -76, 14, 48, 2, teal, ink, 1)
            this.at(x + 26, -17, () => this.bush(x), 0.8)
            this.rect(x - 3, -26, 57, 13, 2, '#af5936', ink, 1)
          }
          if (side === 1) {
            this.rect(148, -84, 56, 84, 5, wood)
            this.rect(154, -79, 44, 76, 3, teal)
            this.oval(176, -57, 13, 13, lit ? '#ffde73' : '#b2e7ee', cream, 4)
            this.oval(190, -32, 3, 3, '#ffcf55')
            this.rect(141, -5, 70, 8, 2, '#e0a362', wood)
          }
        })
      this.poly('#ffebc6', [320, 58, 448, -88, 576, -68], wood, 5)
      this.oval(447, -25, 20, 20, teal, wood, 5)
      this.oval(447, -25, 12, 12, lit ? '#ffd577' : '#afe3e9', cream, 3)
      for (const sign of [1, -1]) {
        this.at(128, -243, () => {
          this.c.transform(1, 0.5, sign, sign === 1 ? 0.09 : 1.05, 0, 0)
          this.rect(-14, 0, 350, 146, 2, '#a64829', wood, 6)
          for (let j = 0; j < 9; j++)
            for (let i = 0; i < 22; i++) {
              const x = i * 16 - 15,
                y = j * 16
              this.rect(
                x,
                y,
                16,
                20,
                4,
                ['#db5933', '#ed7140', '#ef8147', '#d85934'][Math.floor(noise(i + j * 22) * 4)],
                '#b94727',
                1.2,
              )
              this.line('#ffac68', 2, x + 3, y + 4, x + 3, y + 15)
            }
        })
      }
      this.line(wood, 13, 114, -250, 464, -75, 320, 76, -30, -99)
      this.line('#ffb269', 6, 114, -254, 464, -79, 320, 72, -30, -103)
      this.at(180, -198, () => {
        this.box(30, 32, 62, cream, '#c55736', '#9f472d')
        this.at(-5, -62, () => this.box(40, 40, 9, cream, wood, ink))
      })
    })
  }
  truck(lit: boolean) {
    this.tile(4.1, 13.3, () => {
      this.at(135, 22, () => this.shadow(165, 51))
      this.at(0, -19, () => this.box(227, 76, 96, '#fff9df', '#61b9c6', '#30889e'))
      this.face(303, 56.5, -1, () => {
        this.rect(0, -87, 76, 89, 7, '#429db0', ink, 2)
        this.rect(1, -91, 75, 62, 6, cream)
        this.rect(8, -83, 60, 43, 6, lit ? '#ffd378' : '#477689', wood, 3)
        this.poly('#fff8ee60', [11, -80, 45, -80, 11, -45])
        for (const x of [13, 62]) this.oval(x, -15, 7, 7, '#fff4af', ink)
        this.rect(-4, -4, 84, 9, 3, '#e9dfcd', ink)
      })
      this.face(0, -19, 1, () => {
        for (const x of [33, 195]) {
          this.oval(x, 1, 19, 21, '#403b39', ink, 3)
          this.oval(x, 1, 11, 12, cream)
          this.oval(x, 1, 6, 7, '#91b4bb')
        }
        this.rect(-2, -98, 230, 96, 9, cream, ink, 3)
        this.rect(-2, -35, 230, 33, 5, '#53b3c3', ink, 1.5)
        this.rect(2, -29, 222, 4, 2, cream)
        this.rect(178, -88, 43, 49, 6, lit ? '#ffd878' : '#41778a', wood)
        this.line('#fff6d8', 3, 200, -87, 200, -39)
        this.rect(10, -88, 155, 55, 3, lit ? '#ffa53c' : '#754532', wood, 5)
        for (let i = 0; i < 12; i++) {
          const x = 16 + i * 12,
            h = 10 + noise(i) * 15,
            col = ['#ef9647', '#9ac760', '#56bfd2', '#ffdad0'][i % 4]
          this.rect(x + 2, -h - 40, 4, 9, 1, col)
          this.rect(x, -h - 33, 8, h, 2, col)
          this.rect(x, -47, 8, 7, 1, cream)
        }
        this.rect(4, -37, 169, 9, 2, '#eeae67', ink)
        for (let i = 0; i < 13; i++) {
          const x = i * 14 - 3,
            col = i % 2 ? cream : '#56b9d1'
          this.poly(col, [x, -98, x + 14, -98, x - 5, -65, x - 19, -65], ink, 0.6)
          this.rect(x - 19, -66, 14, 13, 6, i % 2 ? '#ffeac4' : '#3a98af', wood, 0.8)
        }
        this.rect(0, -137, 123, 36, 9, '#965233', cream, 3)
        this.text('一福一吉', 61, -118, 23, cream)
        for (const x of [11, 112]) this.oval(x, -119, 3, 3, '#ffd35b')
      })
      this.at(178, -58, () => this.box(25, 29, 15, cream, '#d9b48b', wood))
    })
    this.tile(9.3, 14, () => {
      this.at(-33, 0, () => {
        this.box(112, 26, 29, '#ffdaa0', '#b1693e', wood)
        this.face(0, 0, 1, () => {
          for (let i = 0; i < 11; i++) this.rect(i * 10, -25, 8, 23, 1, '#dc9554')
          this.rect(-4, -32, 120, 6, 2, '#8b4e36')
        })
        for (const x of [16, 32, 74])
          this.at(x, x / 2 - 33, () => {
            this.rect(0, -15, 10, 15, 3, '#ffb43e', cream)
            this.line(teal, 2, 6, -9, 8, -22)
            this.oval(0, -14, 4, 4, '#ffe454')
          })
      })
    })
    this.tile(12.5, 12, () => {
      this.at(-25, 0, () => {
        this.box(45, 29, 33, '#534345', '#57515a', '#383741')
        for (let i = 0; i < 8; i++) this.line('#ccc4aa', 2, i * 5, -33 + i * 2.5, i * 5 + 28, -47 + i * 2.5)
        for (let i = 0; i < 3; i++) this.oval(21 + i * 10, -36 + i * 5, 6, 4, '#ff8c49', wood)
      })
    })
  }
  umbrella(color: string) {
    this.shadow(53)
    for (const x of [-29, 29]) {
      this.rect(x - 4, -24, 8, 24, 2, wood)
      this.oval(x, -22, 14, 7, '#ecaa69', wood)
    }
    this.oval(0, -28, 35, 16, '#fabf76', wood, 3)
    this.rect(-3, -95, 6, 72, 2, wood)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        b = a + Math.PI / 6
      this.c.beginPath()
      this.c.moveTo(0, -107)
      this.c.lineTo(Math.cos(a) * 57, -79 + Math.sin(a) * 26)
      this.c.quadraticCurveTo(
        Math.cos(a + 0.26) * 67,
        -69 + Math.sin(a + 0.26) * 28,
        Math.cos(b) * 57,
        -79 + Math.sin(b) * 26,
      )
      this.c.closePath()
      this.path(i % 2 ? cream : color, '#976139', 1)
    }
    this.oval(0, -107, 5, 4, '#ffdb83', wood)
  }
  lights(lit: boolean) {
    stringLights.forEach(({ x, y }, i) => {
      const p = iso(x, y)
      this.tile(x, y, () => {
        this.rect(-4, -120, 8, 120, 3, wood, ink)
        this.oval(0, -120, 6, 4, '#f5bc74')
      })
      if (!i) return
      const prev = stringLights[i - 1],
        q = iso(prev.x, prev.y)
      let a = q.x,
        b = q.y - 115
      for (let k = 1; k <= 12; k++) {
        const u = k / 12,
          l = q.x + (p.x - q.x) * u,
          h = q.y + (p.y - q.y) * u - 115 + Math.sin(Math.PI * u) * 30
        this.line(ink, 2, a, b, l, h)
        a = l
        b = h
        this.line(ink, 2, l, h, l, h + 6)
        if (lit) this.glow(l, h + 10, 25)
        this.oval(l, h + 10, 4.5, 5.5, lit ? '#fff9a8' : '#ffdf71', wood, 1)
      }
    })
  }
  furniture(type: string, rotated: boolean) {
    const d = definition(type)!,
      { primary: a, secondary: b, accent: f } = d.palette
    this.at(
      0,
      0,
      () => {
        this.shadow(19 * d.width)
        if (type === 'parasol') return this.umbrella(a)
        if (type === 'palm') return this.palm()
        if (type === 'lights' || type === 'lamp') {
          const h = type === 'lamp' ? 42 : 90
          this.rect(-3, -h, 6, h, 2, wood)
          this.glow(0, -h, 34)
          this.rect(-9, -h - 6, 18, 19, 6, '#ffdc79', wood)
        } else if (type === 'board') {
          this.face(-16, -8, 1, () => {
            this.rect(0, -48, 34, 48, 2, a, b, 5)
            this.line(f, 2, 10, -38, 15, -30, 20, -38, 10, -38)
            this.line(f, 2, 15, -30, 15, -26)
            for (let i = 0; i < 3; i++) this.line(f, 1, 6, -21 + i * 6, 26, -21 + i * 6)
          })
        } else if (type === 'stool' || type === 'pillow' || type === 'toys') {
          this.rect(-5, -16, 10, 17, 3, b)
          this.oval(0, -14, 22, 11, a, wood)
          this.oval(0, -16, 15, 7, b)
          if (type === 'toys') this.oval(7, -22, 8, 8, f)
        } else if (type === 'surf') {
          this.c.rotate(0.5)
          this.oval(-14, -34, 13, 51, a, b, 3)
          this.line(f, 4, -14, -77, -14, 10)
        } else {
          const w = d.width * 28,
            h = d.height * 27
          this.at(-(w + h) / 2, (h - w) / 4, () => {
            this.box(w, h, type === 'rug' ? 2 : 21, a, b, wood)
            if (['sofa', 'bed', 'shelf', 'neon'].includes(type)) {
              this.at(h - 8, -h / 2, () => this.box(w, 10, 49, b, a, wood))
              this.face(h - 8, -h / 2, 1, () => {
                if (type === 'shelf')
                  for (let i = 0; i < 7; i++) this.rect(3 + i * 7, -43, 6, 20, 1, i % 2 ? f : cream)
                else if (type === 'neon') this.text('BAR', 28, -34, 19, f)
                else this.rect(5, -44, w - 10, 19, 6, f)
              })
            }
          })
        }
      },
      rotated ? -1 : 1,
      1,
    )
  }
  backdrop(l: Lighting) {
    this.ground()

    this.tile(19, 13, () => this.umbrella('#f57a51'))
    this.tile(22, 12, () => this.umbrella('#56adb8'))
    this.lights(l !== 'day')
  }
}
