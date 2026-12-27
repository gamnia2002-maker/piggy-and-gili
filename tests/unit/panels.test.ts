import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { chihuahuas } from '../../src/data/chihuahuas'
import { Codex, Menu } from '../../src/ui/Panels'
import { Portrait } from '../../src/ui/Icons'
import { menus } from '../../src/data/menus'
it('未收集的圖鑑只顯示黑色剪影與問號', () => {
  const html = renderToStaticMarkup(createElement(Codex))
  expect(html.match(/\?\?\?/g)).toHaveLength(20)
  for (const dog of chihuahuas) {
    expect(html).not.toContain(dog.name)
    expect(html).not.toContain(dog.story)
    const locked = renderToStaticMarkup(createElement(Portrait, { dog, owned: false }))
    const color = renderToStaticMarkup(createElement(Portrait, { dog, owned: true }))
    const prefix = `chihuahua-${dog.id}/${dog.id}-south`
    expect(locked).toContain(prefix + '-silhouette.png')
    expect(locked).not.toContain(prefix + '.png')
    expect(color).toContain(prefix + '.png')
    expect(color).not.toContain('silhouette')
  }
})
it('菜單列出四階段所有品項', () => {
  const html = renderToStaticMarkup(createElement(Menu))
  for (const m of menus) expect(html).toContain(m.name)
})
