import fs from 'node:fs'
import path from 'node:path'

// Strictly Simplified-only Chinese characters (none of these are valid Taiwan Traditional Chinese)
const SIMPLIFIED_ONLY = new Set(
  '体国来对时发会这为学关开动车长门间书电头买卖进还过边连选种点经图画馆乐鱼鸟鸡猫猪马龙风飞饭饮厅墙桥灯树叶云视听说话语请谢认记议论试证确设计划构标检验质资费钱币奖礼装摆饰简难复层双单两万亿号区场园线网联备储盘页栏钮键触缩击暂营业订单顾厨轻购纳转宠亲观阳昼换预览错误实现应该没个们从给让与仅总统计组织据库录册码归属权护卫队战胜损扩变独专游戏识别显隐详馈汇优协规铁严绝须获断恢导频调欢围数额价账锁随兑诗轮廓征围顶柜娇纪'.split('')
)

const DASH_REGEX = /[—–―─]|(?<![!\-<])--(?![>\-=\w])/g
const TARGET_PATHS = ['src', 'PROJECT_NOTES.md', 'README.md', 'index.html']
const EXT_OK = new Set(['.ts', '.tsx', '.css', '.md', '.html', '.json'])

function walk(p, out = []) {
  if (!fs.existsSync(p)) return out
  const st = fs.statSync(p)
  if (st.isFile()) {
    if (EXT_OK.has(path.extname(p))) out.push(p)
    return out
  }
  for (const entry of fs.readdirSync(p)) {
    if (entry === 'node_modules' || entry === 'dist' || entry.startsWith('.')) continue
    walk(path.join(p, entry), out)
  }
  return out
}

const files = TARGET_PATHS.flatMap(d => walk(d))
const issues = []

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8')
  const lines = content.split(/\r?\n/)
  lines.forEach((line, idx) => {
    for (const ch of line) {
      if (SIMPLIFIED_ONLY.has(ch)) {
        issues.push({ file, line: idx + 1, kind: 'SIMPLIFIED', detail: ch, text: line.trim().slice(0, 80) })
      }
    }
    const cleaned = line
      .replace(/<!--.*?-->/g, '')
      .replace(/var\(--[a-zA-Z0-9-]+/g, '')
      .replace(/--[a-zA-Z0-9-]+\s*:/g, '')
    const dashMatches = cleaned.match(DASH_REGEX)
    if (dashMatches) {
      issues.push({ file, line: idx + 1, kind: 'DASH', detail: dashMatches.join(','), text: line.trim().slice(0, 80) })
    }
  })
}

console.log(`Scanned ${files.length} files. Simplified/Dash issues: ${issues.length}`)
if (issues.length > 0) {
  for (const i of issues.slice(0, 50)) {
    console.log(`[${i.kind}] ${i.file}:${i.line} (${i.detail}) -> ${i.text}`)
  }
  process.exit(1)
}
