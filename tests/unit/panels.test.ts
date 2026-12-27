import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { chihuahuas } from '../../src/data/chihuahuas'
import { Codex, Menu } from '../../src/ui/Panels'
import { Portrait } from '../../src/ui/Icons'
import { menus } from '../../src/data/menus'
it('未收集的圖鑑只顯示黑色輪廓與問號', () => {
  const html = renderToStaticMarkup(createElement(Codex))
  expect(html.match(/\?\?\?/g)).toHaveLength(20)
  for (const dog of chihuahuas) {
    expect(html).not.toContain(dog.name)
    expect(html).not.toContain(dog.story)
    const svg = renderToStaticMarkup(createElement(Portrait, { dog, owned: false }))
    expect(svg.match(/fill="[^"]+"/g)?.every((fill) => fill === 'fill="#111827"')).toBe(true)
    const color = renderToStaticMarkup(createElement(Portrait, { dog, owned: true }))
    expect(color).toContain(dog.coatColor)
    expect(color).toContain(dog.accentColor)
  }
})
it('菜單列出四階段所有品項', () => {
  const html = renderToStaticMarkup(createElement(Menu))
  for (const m of menus) expect(html).toContain(m.name)
})
