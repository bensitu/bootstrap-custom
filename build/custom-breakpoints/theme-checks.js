'use strict'

const assert = require('node:assert/strict')
const path = require('node:path')

const fixture = `<table class="table"><thead><tr><th>Item</th><th>Total</th></tr></thead>
  <tbody><tr><th scope="row">Ink</th><td>18</td></tr></tbody></table>
  <div class="accordion-item"><h2 class="accordion-header">
    <button class="accordion-button" aria-expanded="true">Details</button></h2>
    <div class="accordion-body">Description</div></div>
  <button class="btn btn-primary btn-xs">Print</button>`

async function contrast(page, selector, label) {
  const values = await page.locator(selector).evaluateAll(nodes => {
    const rgb = value => value.match(/[\d.]+/g).map(Number)
    const luminance = color => rgb(color).slice(0, 3).reduce((sum, channel, i) => {
      const c = channel / 255
      return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    }, 0)
    return nodes.map(node => {
      const style = getComputedStyle(node)
      const fg = luminance(style.color)
      let surface = node
      while (surface && rgb(getComputedStyle(surface).backgroundColor)[3] === 0) {
        surface = surface.parentElement
      }
      const bg = surface ? luminance(getComputedStyle(surface).backgroundColor) : 1
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    })
  })
  assert.equal(values.length, 4)
  assert.ok(values.every(ratio => ratio >= 4.5), label + ': ' + values.join(', '))
}

async function checkTheme(page, name, css, { checkButtons = false, suffix = 'min.css' } = {}) {
  const sheet = part => path.resolve(__dirname, '../../dist/css/bootstrap-custom-' + part + '.' + suffix)
  await page.setContent('<!doctype html><style>' + css.replace(/@import[^;]+;/g, '') + '</style>' + fixture)
  const table = page.locator('table')
  const cells = page.locator('th:first-child')
  const colors = () => cells.evaluateAll(nodes => nodes.map(node => {
    const style = getComputedStyle(node)
    return [style.color, style.backgroundColor, style.position]
  }))
  const button = page.locator('.btn-xs')
  const size = () => button.evaluate(node => {
    const s = getComputedStyle(node)
    return [s.padding, s.fontSize, s.lineHeight, s.borderRadius, node.offsetHeight]
  })
  const initial = await colors()
  const before = await size()
  if (checkButtons) {
    const tables = await page.addStyleTag({ path: sheet('tables') })
    await table.evaluate(node => node.classList.add('table-sticky-header'))
    assert.equal((await colors())[0][2], 'sticky')
    assert.deepEqual(await size(), before, 'Table-only install does not change host buttons')
    await table.evaluate(node => node.classList.remove('table-sticky-header'))
    await tables.evaluate(node => node.remove())
  }
  await page.addStyleTag({ path: sheet('components') })
  assert.deepEqual(await colors(), initial, name + ' plain table')
  await table.evaluate(node => node.classList.add('table-sticky-header', 'table-sticky-first-column'))
  const selector = 'th:first-child, .accordion-button, .accordion-body'
  await contrast(page, selector, name)
  for (const [, background, position] of await colors()) {
    assert.equal(position, 'sticky')
    assert.match(background, /^rgb\(/, name + ' opaque surface')
  }
  await table.evaluate(node => node.classList.add('table-striped', 'table-hover'))
  await contrast(page, selector, name + ' striped')
  await page.locator('tbody th').hover()
  await contrast(page, selector, name + ' hover')
  await page.locator('.accordion-button').evaluate(node => node.setAttribute('aria-expanded', 'false'))
  await contrast(page, selector, name + ' collapsed')
  if (checkButtons) {
    assert.notDeepEqual(await size(), before, 'The extension size applies outside protected regions')
    await page.locator('body').evaluate(node => node.classList.add('bc-preserve-buttons'))
    assert.deepEqual(await size(), before, 'Keep host button metrics')
    await page.addStyleTag({ content: `
      table { --bc-table-surface: #123; --bc-table-color: #fff; --bc-table-hover-bg: #234; }
      .accordion-item { --bc-accordion-bg: #123; --bc-accordion-color: #fff;
        --bc-accordion-border: #456; --bc-focus-color: #789; }` })
    const toggle = page.locator('.accordion-button')
    await toggle.focus()
    assert.equal(await toggle.evaluate(el => getComputedStyle(el).outlineColor), 'rgb(119, 136, 153)')
    await page.locator('tbody th').hover()
    assert.deepEqual((await colors()).map(row => row[1]), ['rgb(17, 34, 51)', 'rgb(34, 51, 68)'])
    await contrast(page, selector, 'Local dark palette')
  }
}

module.exports = checkTheme
