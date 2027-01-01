import fs from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

const svg = fs.readFileSync('art/icon/app-icon.svg')
fs.mkdirSync('public/icons', { recursive: true })
for (const size of [180, 192, 512]) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
  fs.writeFileSync(`public/icons/icon-${size}.png`, png)
}
