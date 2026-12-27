import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chihuahuas } from '../src/data/chihuahuas.ts'

const root = 'art/characters'
const directions = ['south', 'north', 'west', 'east']
const read = (folder, name) => readFileSync(`${root}/${folder}/${name}.svg`, 'utf8')
function save(folder, name, svg) {
  if (
    folder === 'chihuahua-berry' ||
    (/^(piggy|gili)$/.test(folder) && !/-(walk[12]|blink)$/.test(name))
  )
    throw new Error('禁止覆寫基準圖')
  mkdirSync(`${root}/${folder}`, { recursive: true })
  writeFileSync(`${root}/${folder}/${name}.svg`, svg.trim() + '\n')
}

const ink = '#65483E',
  white = '#FFF9EA',
  gold = '#FFCE51',
  navy = '#324863'
const paint = (id) => `url(#${id})`
const path = (d, fill = 'none', width = 3.5, stroke = ink) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>\n`
const oval = (x, y, rx, ry, fill, w = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke-width="${w}"/>\n`
const at = (x, y, body, sx = 1, sy = sx) =>
  `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${body}</g>\n`
const repeat = (items, draw) => items.map(draw).join('')
function mix(hex, amount) {
  return (
    '#' +
    hex
      .slice(1)
      .match(/../g)
      .map((pair) =>
        Math.round(parseInt(pair, 16) * (1 - Math.abs(amount)) + 255 * Math.max(0, amount))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
function gradient(id, base, light = 0.32) {
  return `<radialGradient id="${id}" cx="29%" cy="19%" r="85%"><stop stop-color="${mix(base, light)}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${mix(base, -0.17)}"/></radialGradient>\n`
}
function flower(color, center = gold) {
  return (
    repeat(
      [0, 60, 120, 180, 240, 300],
      (a) => `<g transform="rotate(${a})">${oval(0, -8, 5, 7, color, 1.5)}</g>`,
    ) + oval(0, 0, 6, 6, center, 2)
  )
}
const moon = path('M6 -16C-4 -3 5 10 17 6C9 24 -18 17 -16 -2Q-13 -17 6 -16Z', '#FFF3AC', 2)
const star = path('M0 -17L5 -6L18 -5L9 4L11 16L0 10L-11 16L-9 4L-18 -5L-5 -6Z', gold, 2)
const accent = paint('accent')
function headwear(type, back) {
  switch (type) {
    case 'sailor':
      return (
        path('M-38 8Q-54 -17 -20 -19Q4 -32 33 -17Q52 -11 37 9Z', white) +
        path('M-36 1Q0 -6 36 1L33 16Q0 10 -33 16Z', accent) +
        (back ? '' : at(0, 6, star, 0.53))
      )
    case 'bee':
      return (
        path('M-36 17Q0 0 36 17M-15 9Q-15 -12 -32 -14M15 9Q16 -12 32 -14', 'none', 6) +
        repeat([-32, 32], (x) => oval(x, -15, 8, 8, accent))
      )
    case 'pig':
      return (
        path('M-56 28Q-48 -12 0 -11Q48 -12 56 28Q0 9 -56 28Z', accent) +
        repeat([-1, 1], (s) =>
          at(34 * s, 0, path('M-9 -5Q14 -32 17 -12L18 9Q6 13 -9 -5Z', '#FFB6C7'), s, 1),
        ) +
        (back
          ? ''
          : oval(0, 5, 17, 11, '#FFD1DA') + oval(-6, 5, 2, 4, ink, 0) + oval(6, 5, 2, 4, ink, 0))
      )
    case 'barista':
      return (
        path('M-29 13L-34 -14Q-3 -24 33 -14L28 13Z', white) +
        path('M-30 3H30V15H-30Z', accent) +
        oval(0, -5, 8, 11, accent, 2) +
        path('M1 -14Q-5 -8 2 3', 'none', 2, white)
      )
    case 'cactus':
      return (
        path(
          'M-29 15Q-28 6 -16 5V0Q-40 3 -39 -15Q-33 -25 -27 -14Q-27 -9 -16 -10C-16 -32 15 -32 15 -8Q26 -6 27 -14C29 -25 43 -20 39 -7Q36 5 16 3Q29 6 30 15Z',
          accent,
        ) +
        path('M-4 -18V4M6 -15V3', 'none', 2, '#D6F8A5') +
        at(14, -16, flower('#FF8999'), 0.8)
      )
    case 'dino':
      return (
        path('M-44 12L-35 -9L-19 -2L0 -25L17 -3L35 -11L44 13Z', accent) +
        path('M-53 24Q0 -20 53 24Q0 13 -53 24Z', paint('ear'))
      )
    case 'pirate':
      return (
        path('M-54 -3Q-33 8 -25 -13Q0 -35 25 -13Q33 8 54 -3L44 19Q0 10 -44 19Z', '#382F38') +
        path('M-44 12Q0 4 44 12', 'none', 3, gold) +
        (back
          ? ''
          : oval(0, -5, 13, 10, white, 1) +
            path('M-7 0V6H7V0', white, 0) +
            repeat([-5, 5], (x) => oval(x, -5, 3, 4, ink, 0)))
      )
    case 'moon':
      return path('M-38 18Q0 0 38 18', accent) + at(0, -1, moon, 1.32)
    case 'sun':
      return oval(0, 0, 29, 27, '#FFE56666', 0) + at(0, 0, flower(accent, '#FF9837'), 1.5)
    default:
      return ''
  }
}

function costume(dog, side, back) {
  const band = path('M-41 -13Q0 1 41 -13L38 1Q0 16 -38 1Z', accent)
  const bib = path('M-40 -6Q0 2 40 -6Q26 16 0 29Q-26 16 -40 -6Z', accent)
  switch (dog.accessory) {
    case '珍珠項圈':
      return repeat([-3, -2, -1, 0, 1, 2, 3], (i) =>
        at(i * 12, 6 - i * i, oval(0, 0, 6.8, 7, accent, 2) + oval(-2, -2, 2, 2, white, 0)),
      )
    case '皮項圈':
      return band + path('M-10 -5H10V10H-10Z', gold, 2) + path('M-5 2H5', 'none', 3)
    case '小領巾':
      return bib + at(0, 11, star, 0.48)
    case '藍白領巾':
      return bib + path('M-27 1L0 20L27 1', 'none', 4, white)
    case '黃黑條紋背心':
      return (
        path('M-42 -19H42L46 24Q0 45 -46 24Z', accent) +
        path('M-42 -6Q0 4 42 -6M-43 15Q0 25 43 15', 'none', 10, '#392E2A')
      )
    case '粉紅連帽衣':
      return (
        path('M-47 -24H47L49 27Q0 48 -49 27Z', accent) +
        (back
          ? path('M-32 -7Q0 30 32 -7', '#FFCEE0')
          : path('M-10 -6L-14 15M10 -6L14 15', 'none', 4, white))
      )
    case '小圍裙':
      return back
        ? band + path('M0 3L-18 -5V13L18 -5V13Z', accent)
        : path('M-27 -18H27L38 32Q0 42 -38 32Z', accent) +
            path('M-16 7H16Q14 31 0 29Q-14 31 -16 7Z', '#BF845A', 2)
    case '小花胸針':
      return band + at(0, 7, flower('#FF9098'))
    case '花環與迷你衝浪板':
      return repeat([-2, -1, 0, 1, 2], (i) =>
        at(i * 18, 8 - i * i * 3, flower([accent, '#FF7867', white, '#FF7867', accent][i + 2]), 0.91),
      )
    case '星星背包':
      return back || side
        ? path('M-24 -17Q0 -28 24 -17V25Q0 36 -24 25Z', '#748AC7') + at(0, 5, star, 1.14)
        : band + at(0, 6, star, 0.7)
    case '綠色恐龍連帽衣':
      return (
        path('M-42 -21H42L46 21Q0 42 -46 21Z', paint('ear')) +
        (back
          ? path('M0 -15L14 3L0 12L12 23L0 32L-12 23L0 12L-14 3Z', accent)
          : oval(0, 12, 17, 15, '#EEF7AF', 2))
      )
    case '小披風':
      return (
        path('M-38 -24H38Q48 6 62 30Q40 27 35 36Q0 26 -35 36Q-40 27 -62 30Z', accent) +
        path('M-21 -5L-29 21M21 -5L29 21', 'none', 3, '#AD342F')
      )
    case '月牙墜飾':
      return band + at(0, 15, moon, 0.88)
    case '太陽花領巾':
      return bib + at(0, 10, flower(accent, '#A65B34'), 1.22)
    default:
      return ''
  }
}

// 依基準圖的圖層起點切分，保留左右側各自的光影。
function dogSvg(base, dog, dir) {
  const { id, coatColor, earColor, accentColor, hatType } = dog
  const side = dir === 'west' || dir === 'east',
    back = dir === 'north',
    east = dir === 'east'
  const sign = east ? -1 : 1,
    head = side ? (east ? 159 : 97) : 128
  const fluffy = ['mochi', 'snowball', 'luna', 'sol'].includes(id)
  const cream = id === 'bean' ? accentColor : id === 'sesame' ? '#F8F6F0' : mix(coatColor, 0.52)
  const colors = { apricot: coatColor, ear: earColor, cream, accent: accentColor }
  let svg = base
    .replace(/<radialGradient id="(apricot|ear|cream|berry|leaf|gold)".*?<\/radialGradient>\s*/g, '')
    .replace(
      '</defs>',
      repeat(Object.entries(colors), ([key, c]) => gradient(key, c, key === 'apricot' ? 0.23 : 0.3)) +
        '</defs>',
    )
    .replaceAll('#E9C9A7', mix(coatColor, -0.14))
    .replaceAll('#FFF6DE', cream)
  function section(start, end, replacement) {
    const a = svg.indexOf(start),
      b = svg.indexOf(end, a + 1)
    if (a < 0 || b < 0) throw new Error(`找不到圖層 ${dir} ${start}`)
    svg = svg.slice(0, a) + replacement + svg.slice(b)
  }
  const ears = side ? (east ? '<path d="M150 58' : '<path d="M68 70') : '<g id="ears"'
  const outfit = costume(dog, side, back)
  const wide = ['bumble', 'piglet', 'captain', 'astro', 'dino'].includes(id)
  const chest =
    fluffy || id === 'sesame'
      ? at(
          side ? (east ? 159 : 97) : 128,
          164,
          path(
            'M-31 -14Q-44 4 -32 22L-26 15Q-22 37 -9 38L-8 31L2 45Q20 38 21 23L28 29Q39 13 30 -12Z',
            paint('cream'),
            2,
          ),
        )
      : ''
  if (id === 'sunny' && (back || side)) {
    const board =
      oval(0, 0, 16, 56, accent) +
      path('M0 -52V52', 'none', 5, white) +
      at(0, -25, flower('#FF8261'), 0.65)
    const marker = back ? '<g id="leg111"' : east ? '<path d="M72 162' : '<path d="M179 163'
    svg = svg.replace(
      marker,
      at(
        back ? 65 : east ? 63 : 193,
        162,
        `<g stroke="#65483E" transform="rotate(${back || east ? -24 : 24})">${board}</g>`,
      ) + marker,
    )
  }
  const clothing = at(
    side ? (wide ? 128 + sign * 16 : 128 - sign * 29) : 128,
    side && wide ? 155 : 164,
    outfit,
    side ? (wide ? 1.06 : 0.79) : 1,
    1,
  )
  const tailStart = back
    ? '<path d="M122 197'
    : east
      ? '<path d="M72 162'
      : side
        ? '<path d="M179 163'
        : '<path d="M155 182'
  section(
    back
      ? '<path d="M89 145'
      : side
        ? east
          ? '<path d="M118 132'
          : '<path d="M70 149'
        : '<g id="ribbon"',
    back ? tailStart : ears,
    (back ? '' : chest) + (back && id === 'astro' ? '' : clothing),
  )
  if (back && id === 'astro') svg = svg.replace(ears, at(112, 174, outfit) + ears)
  const tailEnd = back ? ears : '<g id="leg'
  if (fluffy || id === 'dino' || id === 'caramel') {
    const x = side ? (east ? 74 : 182) : back ? 132 : 158
    const tail = fluffy
      ? path(
          'M-6 5Q10 -18 24 -19L21 -27Q32 -24 39 -37L38 -46Q56 -46 60 -28L66 -31Q73 -14 55 1L62 1Q40 22 18 15L20 21Q3 20 -6 5Z',
          id === 'snowball' ? accent : paint('cream'),
        ) + path('M12 1Q36 0 47 -24', 'none', 4, white)
      : id === 'dino'
        ? path('M-9 13L-4 -18L11 -12L18 -28L30 -18L43 -34L45 -17Z', accent) +
          path('M-7 -6Q24 6 61 -31Q51 19 -6 18Z', paint('ear'))
        : path('M0 0Q28 3 34 -24Q46 -34 47 -21Q41 16 2 14Z', paint('apricot')) +
          oval(42, -20, 11, 11, gold) +
          path('M42 -11V-19', 'none', 3) +
          oval(42, -19, 3, 3, ink, 0)
    section(tailStart, tailEnd, at(x, side ? 164 : 190, tail, sign, 1))
  }
  if (fluffy) {
    const tuft = path(
      'M-8 -15Q-18 1 -30 3L-23 9L-32 15Q-20 26 -8 24L-11 31Q5 34 20 23',
      paint('cream'),
      2.5,
    )
    const cheeks = side
      ? at(east ? 111 : 145, 119, tuft, -sign, 1)
      : at(72, 118, tuft) + at(184, 118, tuft, -1, 1)
    const marker = back ? '<g id="strawberry"' : '<g id="eye'
    svg = svg.replace(marker, cheeks + marker)
  }
  if (id === 'bean' && !back)
    svg = svg.replace(/<g id="eye(\d+)"/g, (tag, x) => oval(x, side ? 74 : 76, 14, 7, accent, 0) + tag)
  if (id === 'piglet' || id === 'dino') {
    const rim = path(
      'M-63 13Q-77 -33 -39 -53Q0 -74 39 -53Q77 -33 63 13Q55 -37 0 -42Q-55 -37 -63 13Z',
      id === 'piglet' ? accent : paint('ear'),
      2.5,
    )
    const marker = back
      ? '<path d="M60 119'
      : side
        ? east
          ? '<path d="M143 74'
          : '<path d="M113 74'
        : '<path d="M68 83'
    svg = svg.replace(marker, at(head, 100, rim, side ? 0.88 : 1, 1) + marker)
  }
  let top = at(head, 30, headwear(hatType, back), side ? 0.85 : 1, 1)
  if (id === 'dino' && side)
    top += at(east ? 102 : 154, 139, path('M-9 -7L6 -30L15 -10L31 -19L36 2Z', accent), sign, 1)
  if (id === 'mochi') top = at(side ? (east ? 96 : 160) : 59, 69, flower(accent, white), 1.3)
  if (id === 'sunny' && !back) {
    const lens =
      oval(0, 0, 24, 20, '#26364DDD', 4) + path('M-14 -5L-5 -13M-5 -3L3 -10', 'none', 3, white)
    top += side
      ? at(east ? 186 : 70, 101, lens) + path(east ? 'M164 96L128 89' : 'M92 96L128 89', 'none', 5)
      : path('M58 98H198', 'none', 6) + at(91, 103, lens) + at(165, 103, lens)
  }
  if (id === 'astro')
    top =
      oval(head, 92, side ? 94 : 102, 85, '#A7E9FF30', 5) +
      at(head, 92, path('M-78 -22Q-67 -54 -36 -65', 'none', 8, '#FFFFFFCC')) +
      oval(side ? (east ? 98 : 158) : back ? 128 : 214, 124, 13, 16, '#809CCB') +
      oval(side ? (east ? 98 : 158) : back ? 128 : 214, 124, 7, 9, gold, 1)
  const crown = svg.indexOf('<g id="strawberry"')
  if (crown < 0) throw new Error('找不到草莓頭飾圖層')
  return svg.slice(0, crown) + top + '</g>\n</svg>'
}

// 眨眼時一併移除眼睛的兩處反光與睫毛。
function blink(svg, dir) {
  if (dir === 'north') return svg
  let count = 0
  const result = svg
    .replace(
      /<ellipse cx="(\d+)" cy="111" [^>]*fill="url\(#eye\)"[^>]*>\s*<ellipse [^>]+>\s*<ellipse [^>]+>/g,
      (_, x) => {
        count++
        return path(`M${x - 10} 110q10 11 20 0`, 'none', 4.5)
      },
    )
    .replace(/<path d="M(?:93|81|175) 104L[^"]+" fill="none"\/>/g, '')
  if (count !== (dir === 'south' ? 2 : 1)) throw new Error('眼睛圖層數量不符')
  return result
}
function walk(svg, dir, phase) {
  const side = dir === 'west' || dir === 'east'
  const stride = phase * (dir === 'east' ? -1 : 1)
  const swing = (x, s) => `rotate(${s * 7} ${x} 152) translate(0 ${s * 4})`
  // 吉吉的雙臂共用路徑，分離兩側子路徑後分別擺動。
  return svg
    .replace(/<g id="arms"[^>]*>([\s\S]*?)<\/g>/, (_, arms) =>
      repeat(
        [0, 1],
        (i) =>
          `<g transform="${swing(i ? 178 : 78, i ? phase : -phase)}">${arms.replace(/d="(M[^M"]+)(M[^"]+)"/g, (_, l, r) => `d="${i ? r : l}"`)}</g>`,
      ),
    )
    .replace(/<g id="([^"]+)" transform="translate\((\d+) (\d+)\)"/g, (tag, id, x, y) => {
      let transform = ''
      if (/^(foot|sandal)/.test(id)) {
        const near = +x === 141 || +x === 115
        const s = +x < 128 ? phase : -phase
        transform = side
          ? `translate(${(near ? -1 : 1) * (dir === 'east' ? -1 : 1) * 11} 0) rotate(${(near ? 1 : -1) * stride * 21} ${x} 231)`
          : `translate(0 ${s > 0 ? 232 : 224}) scale(1 ${s > 0 ? 0.98 : 0.88}) translate(0 -230)`
      } else if (/^arm\d/.test(id)) transform = swing(x, +x < 128 ? -phase : phase)
      else if (id === 'near-arm') transform = `rotate(${-stride * 24} ${+x || 128} 156)`
      else if (id === 'back-hair' || id === 'profile-dress' || id === 'sundress')
        transform = `rotate(${phase * 2} 128 145)`
      else if (/^(bonnet|flop|profile$|head|paw-print)/.test(id))
        transform = `rotate(${stride * 1.7} 128 128)`
      return `<g id="${id}" transform="${transform} translate(${x} ${y})"`
    })
    .replace(/<ellipse cx="(96|160)" cy="19[245]" rx="14"/g, (tag, x) =>
      tag.replace('<ellipse', `<ellipse transform="rotate(${stride * 22} ${x} 163)"`),
    )
    .replace('<g stroke="#65483E"', `<g transform="translate(0 ${phase - 2})" stroke="#65483E"`)
}

// 上衣、下身、髮色與膚色
const guests = {
  stroller: ['#FFF4DC', '#99B6B1', '#8B5239', '#FFDBB5'],
  surfer: ['#4DBDBB', '#FF865C', '#663E30', '#D99460'],
  vacationer: ['#FF9896', '#FF9896', '#7C4334', '#FFDCBD'],
  photographer: ['#FFC972', '#619799', '#51383A', '#F8C59F'],
  captain: ['#FFF9E9', navy, '#F6EEE1', '#EFB08A'],
  fan: ['#9BCF88', '#869CDA', '#A85F40', '#FFD2B0'],
}
function guestHat(id, side, back) {
  if (id === 'captain')
    return (
      path('M-59 72C-89 28 -26 33 0 22Q92 35 59 72Z', navy) +
      path('M-60 60Q0 46 60 60V75Q0 66 -60 75Z', '#243548') +
      (back
        ? ''
        : at(side ? -33 : 0, 0, path('M-49 73Q0 63 49 73Q16 92 -49 80Z', navy) + at(0, 56, star, 0.86)))
    )
  if (id === 'stroller' || id === 'photographer') {
    const straw = id === 'stroller',
      color = straw ? '#EFC16F' : '#7ABABA'
    return (
      path('M-55 67Q-51 23 -29 25Q0 19 31 26Q52 28 55 67Z', color) +
      path('M-52 49Q0 42 52 49L56 65H-56Z', straw ? '#D86654' : '#427B85') +
      (straw
        ? oval(0, 69, 82, 13, '#FFDA8F') +
          path('M-63 69Q0 55 63 69M-36 39Q0 29 36 39', 'none', 2, '#BE8745') +
          (back ? path('M0 54L-21 44V65L21 44V65Z', '#DD6854') : '')
        : path('M-54 55Q0 45 54 55L72 79Q0 69 -72 79Z', color) +
          path('M-58 70Q0 61 58 70', 'none', 2, white))
    )
  }
  return id === 'fan' ? at(side ? 30 : 43, 77, flower('#FF8C7E')) : ''
}
function guestSvg(id, dir) {
  const [shirt, pants, hair, skin] = guests[id]
  const side = dir === 'west' || dir === 'east',
    back = dir === 'north',
    east = dir === 'east'
  const dress = id === 'vacationer',
    captain = id === 'captain',
    surfer = id === 'surfer'
  const skinFill = paint('skin'),
    hairFill = paint('hair'),
    cloth = paint('cloth')
  const defs = repeat(Object.entries({ skin, hair, cloth: shirt, pants }), ([key, color]) =>
    gradient(key, color).replace('29%', east ? '71%' : '29%'),
  )
  const leg =
    path('M-15 223H15L13 279H-13Z', skinFill) +
    path(
      side
        ? 'M-15 269Q-34 270 -32 286Q-31 294 15 290V271Z'
        : 'M-16 269Q0 264 16 269Q28 293 8 293H-8Q-28 293 -16 269Z',
      captain ? navy : '#B5724E',
    ) +
    path(side ? 'M-30 285H13' : 'M-17 285Q0 290 17 285', 'none', 3, white)
  const arm =
    path('M-14 168Q-23 225 -5 225Q15 228 13 175Q13 142 -1 148Q-14 151 -14 168Z', skinFill) +
    (surfer
      ? ''
      : path('M-17 179Q-18 148 0 148Q19 148 17 181Z', cloth) + path('M-13 174L12 176', 'none', 2, white))
  let body =
    repeat(side ? [-12, 13] : [-23, 23], (x) => at(x, 0, leg)) +
    (side ? at(-30, 0, arm) : at(-48, 0, arm) + at(48, 0, arm)) +
    at(
      0,
      0,
      path('M-40 200H40L45 245L5 248L0 233L-5 248L-45 245Z', paint('pants')) +
        (surfer ? path('M-42 233H-10M10 233H42', 'none', 6, white) : '') +
        path(
          dress
            ? 'M-27 137Q-41 154 -34 184L-61 246Q0 269 61 246L34 184Q41 154 27 137Z'
            : 'M-27 137Q-46 142 -43 210Q0 223 43 210Q46 142 27 137Z',
          cloth,
        ),
      side ? 0.8 : 1,
      1,
    )
  if (dress)
    body +=
      path('M-30 184Q0 189 30 184M-45 238Q0 251 45 238', 'none', 5, white) +
      repeat([-1, 0, 1], (i) => at(29 * i, 215 - i * i * 5, flower(white), 0.51))
  if (captain)
    body += at(
      0,
      0,
      repeat([162, 180, 198], (y) => path(`M-39 ${y}q39 9 78 0`, 'none', 8, navy)),
      side ? 0.8 : 1,
      1,
    )
  if (!back) {
    const badges = {
      stroller:
        path('M-23 141L-14 163L0 150L14 163L23 141M0 152V211', white, 2) +
        repeat([168, 185, 202], (y) => oval(5, y, 2, 2, ink, 0)),
      surfer:
        path('M-26 140Q0 200 26 140') +
        repeat([-2, -1, 0, 1, 2], (i) => oval(i * 9, 169 - i * i * 4, 5, 6, white, 1.6)),
      photographer:
        path('M-26 142L-14 185H14L26 142') +
        path('M-24 177H-9L-6 170H8L11 177H24V207H-24Z', navy) +
        oval(0, 192, 13, 13, '#C5DDDF') +
        oval(0, 192, 8, 8, navy, 1) +
        oval(-3, 189, 3, 3, white, 0),
      fan:
        oval(0, 187, 16, 12, white, 2) +
        repeat([-15, -5, 5, 15], (x) => oval(x, 166 + Math.abs(x) * 0.45, 4.7, 6, white, 1.5)),
    }
    body += at(side ? -29 : 0, 0, badges[id] ?? '', side ? 0.64 : 1, 1)
  }
  if (side) body += at(6, 0, arm)
  let face =
    repeat(side ? [16] : [-57, 57], (x) => oval(x, 110, 12, 14, skinFill)) +
    path(
      side
        ? 'M-56 80L-61 105Q-77 118 -61 121Q-54 152 9 143Q59 138 55 78Z'
        : 'M-58 80C-65 127 -45 146 0 146S65 127 58 80Z',
      skinFill,
    )
  const locks = dress || id === 'fan'
  if (back)
    face += path(
      locks
        ? 'M-59 107Q-75 30 0 36Q73 31 60 108L66 172Q44 189 23 179Q-8 192 -24 180Q-50 189 -66 172Z'
        : 'M-60 108Q-72 32 0 36Q72 32 60 108L46 132L33 128Q0 145 -33 128L-46 132Z',
      hairFill,
    )
  else {
    face += path(
      side
        ? `M-62 91Q-65 40 -5 36Q71 31 60 109L${locks ? '65 178Q35 192 8 169' : '48 139'}L16 120L8 88L-16 95L-11 82Q-35 96 -62 91Z`
        : 'M-58 116Q-81 35 -7 37Q69 23 59 114L42 85Q24 96 1 81L6 92Q-15 94 -29 82L-46 92Z',
      hairFill,
    )
    if (side) face += oval(17, 111, 11, 14, skinFill) + path('M12 110Q19 102 22 113', 'none', 2)
    if (captain)
      face += at(
        side ? -32 : 0,
        0,
        path('M-52 113Q0 141 52 113Q47 155 22 154Q0 175 -22 154Q-46 155 -52 113Z', hairFill),
        side ? 0.68 : 1,
        1,
      )
    face +=
      path(side ? 'M-55 128Q-47 135 -39 127' : 'M-10 127Q0 137 10 127') +
      repeat(side ? [-35] : [-27, 27], (x) =>
        at(
          x,
          0,
          oval(side ? 16 : x * 0.42, 121, 10, 5, '#EB887A99', 0) +
            (dress
              ? oval(0, 105, 22, 17, navy, 4) + path('M-10 106L-1 96', 'none', 4, '#B3E8EE')
              : oval(0, 106, 8, 11, '#412F2C', 0) +
                oval(east ? 3 : -3, 102, 3.4, 3.4, white, 0) +
                path('M-9 90Q0 84 8 89', 'none', 3)),
        ),
      )
    if (dress) face += path(side ? 'M-13 101L12 105' : 'M-5 103Q0 99 5 103', 'none', 4)
  }
  if (surfer)
    face += path(
      'M-54 72Q-76 52 -40 49L-51 33Q-22 33 -15 42Q6 17 33 31L25 40Q53 31 59 66Q20 49 1 68Z',
      hairFill,
    )
  face += guestHat(id, side, back)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="320" viewBox="0 0 256 320">
<defs>${defs}</defs>
<g stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">
${at(128, 0, body + face, east ? -1 : 1, 1)}</g></svg>`
}

for (const dir of directions) {
  const base = read('chihuahua-berry', `berry-${dir}`)
  for (const dog of chihuahuas)
    if (dog.id !== 'berry') save('chihuahua-' + dog.id, `${dog.id}-${dir}`, dogSvg(base, dog, dir))
  for (const id of Object.keys(guests)) save('npc-' + id, `${id}-${dir}`, guestSvg(id, dir))
  for (const id of ['piggy', 'gili']) {
    const name = `${id}-${dir}`,
      svg = read(id, name)
    save(id, name + '-walk1', walk(svg, dir, 1))
    save(id, name + '-walk2', walk(svg, dir, -1))
    save(id, name + '-blink', blink(svg, dir))
  }
}
