import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { Resvg } from '@resvg/resvg-js'

const SRC_ROOT = path.resolve('art/characters')
const OUT_ROOT = path.resolve('public/sprites/v0.1.1')

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
  }
  CRC_TABLE[n] = c >>> 0
}

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([typeBuf, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([lenBuf, body, crcBuf])
}

function encodeRgbaToPng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // 位元深度
  ihdr[9] = 6 // 含透明度的真彩色
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1)
    raw[rowStart] = 0 // 不使用濾波器
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride)
  }
  const idat = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function walkSvg(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkSvg(full, out)
    else if (entry.isFile() && entry.name.endsWith('.svg')) out.push(full)
  }
  return out
}

const svgs = walkSvg(SRC_ROOT).sort()
if (svgs.length === 0) {
  console.log('找不到角色向量圖')
  process.exit(0)
}

fs.mkdirSync(OUT_ROOT, { recursive: true })
const manifest = []

for (const svgPath of svgs) {
  const rel = path.relative(SRC_ROOT, svgPath)
  const relNoExt = rel.replace(/\.svg$/, '')
  const outPng = path.join(OUT_ROOT, relNoExt + '.png')
  fs.mkdirSync(path.dirname(outPng), { recursive: true })

  const svgText = fs.readFileSync(svgPath, 'utf8')
  const folder = path.dirname(rel)
  const dog = folder.startsWith('chihuahua-')
  const compact = folder.startsWith('npc-') || (dog && folder !== 'chihuahua-berry')
  const resvg = new Resvg(svgText, {
    fitTo: compact ? { mode: 'width', value: 160 } : { mode: 'original' },
  })
  const rendered = resvg.render()
  const pngBuf = rendered.asPng()
  fs.writeFileSync(outPng, pngBuf)
  manifest.push({
    key: relNoExt.replace(/\\/g, '/'),
    path: '/sprites/v0.1.1/' + relNoExt.replace(/\\/g, '/') + '.png',
    width: rendered.width,
    height: rendered.height,
  })

  if (dog) {
    const pixels = Buffer.from(rendered.pixels)
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 0
      pixels[i + 1] = 0
      pixels[i + 2] = 0
      // 保留原圖的透明度
    }
    const silPng = encodeRgbaToPng(rendered.width, rendered.height, pixels)
    const outSil = path.join(OUT_ROOT, relNoExt + '-silhouette.png')
    fs.writeFileSync(outSil, silPng)
    manifest.push({
      key: relNoExt.replace(/\\/g, '/') + '-silhouette',
      path: '/sprites/v0.1.1/' + relNoExt.replace(/\\/g, '/') + '-silhouette.png',
      width: rendered.width,
      height: rendered.height,
    })
  }
}

fs.writeFileSync(path.join(OUT_ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(`已將 ${svgs.length} 張向量圖烘焙為 ${manifest.length} 張貼圖`)
