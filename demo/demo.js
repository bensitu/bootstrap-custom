'use strict'

const $ = id => document.getElementById(id)
const presets = [
  ['XS', 375],
  ['SM', 576],
  ['MD', 768],
  ['LG', 992],
  ['XL', 1200],
  ['XXL', 1400],
  ['XXXL', 1600],
  ['XXXXL', 2000]
]
const colors = ['lilac', 'blue', 'mint', 'peach']
const motifs = [
  '<g fill="none" stroke="currentColor" stroke-width="14"><circle cx="155" cy="105" r="105"/><circle cx="155" cy="105" r="79"/><circle cx="155" cy="105" r="53"/><circle cx="155" cy="105" r="27"/></g>',
  '<path fill="currentColor" d="M0 112L68 0h33L33 112zm51 0L119 0h33L84 112zm51 0L170 0h33l-68 112zm51 0L221 0v112z"/>',
  '<path fill="currentColor" d="M15 112a56 56 0 0 1 56-56A56 56 0 0 1 15 112M71 56A56 56 0 0 1 127 0a56 56 0 0 1-56 56m0 0a56 56 0 0 1 56 56 56 56 0 0 1-56-56M127 0a56 56 0 0 1 56 56 56 56 0 0 1-56-56M127 112a56 56 0 0 1 56-56 56 56 0 0 1-56 56"/>',
  Array.from(
    { length: 18 },
    (_, i) => '<path fill="currentColor" transform="rotate(' + i * 20 + ' 124 58)" d="M120 71l-8 88h24l-8-88z"/>'
  ).join(''),
  Array.from(
    { length: 6 },
    (_, i) =>
      '<path d="M0 ' +
      (62 + i * 17) +
      ' Q40 ' +
      (-43 + i * 17) +
      ' 86 ' +
      (35 + i * 17) +
      'T200 ' +
      (5 + i * 17) +
      '" fill="none" stroke="currentColor" stroke-width="9"/>'
  ).join(''),
  '<path fill="currentColor" d="M0 112L75 0l75 112H0M90 0h90v112z"/>'
]
const demos = {
  grid: {
    classes: 'row row-cols-1 row-cols-md-2 row-cols-xxl-3 row-cols-xxxl-4 row-cols-xxxxl-6',
    title: 'Grid',
    note: 'The grid shows 3 columns at XXL, 4 at XXXL and 6 at XXXXL.',
    items: Array.from({ length: 12 }, (_, i) => {
      const number = String(i + 1).padStart(2, '0')
      const color = colors[[0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2][i]]
      return (
        '<div class="col"><div class="tile rounded-3 ' +
        color +
        '"><svg aria-hidden="true" viewBox="0 0 180 112" preserveAspectRatio="xMaxYMid meet">' +
        motifs[i % 6] +
        '</svg><span>' +
        number +
        '</span></div></div>'
      )
    }).join('')
  },
  width: {
    classes: 'w-100 w-xxl-75 w-xxxl-50 w-xxxxl-25',
    title: 'Width',
    note: 'The bar fills its container, then shrinks to 75% at XXL, 50% at XXXL and 25% at XXXXL.'
  },
  list: {
    classes: 'list-group list-group-horizontal-xxxl',
    title: 'List group',
    note: 'The list changes from a column to a row at 1600px.',
    labels: ['Plan', 'Design', 'Test', 'Launch']
  }
}
let custom = true
let mode = 'grid'
let pixels = 1600
let fit = true
let doc
const containerClasses = 'container container-xxl'
let scheduled
let copyTimer
let snippet = ''
const frame = $('frame')

function press(key, value) {
  document
    .querySelectorAll('[data-' + key + ']')
    .forEach(el => el.setAttribute('aria-pressed', String(el.dataset[key] === value)))
}

function markup() {
  const demo = demos[mode]
  const block = mode === 'list' ? 'ul' : 'div'
  let content = '    Sample content'
  if (mode === 'grid') {
    content = Array.from({ length: 12 }, (_, i) => `    <div class="col">${i + 1}</div>`).join('\n')
  } else if (mode === 'list') {
    content = demo.labels.map(label => `    <li class="list-group-item">${label}</li>`).join('\n')
  }

  snippet = `<div class="${containerClasses}">
  <${block} class="${demo.classes}">
${content}
  </${block}>
</div>`
  const highlight = document.createElement('em')
  highlight.textContent = demo.classes
  $('markup').replaceChildren(
    '<div class="' + containerClasses + '">\n  <' + block + ' class="',
    highlight,
    '"> … </' + block + '>\n</div>'
  )
  $('copyLabel').textContent = 'Copy HTML'
}

function render() {
  press('demo', mode)
  if (!doc) {
    return
  }

  const demo = demos[mode]
  const root = doc.getElementById('example')
  const selected = demo.classes
  let html = ''
  if (mode === 'grid') {
    html = '<div id="tiles" class="' + selected + '">' + demo.items + '</div>'
  }

  if (mode === 'width') {
    html =
      '<div class="barTitle">Reference width</div><div class="track"><div class="w-100">100%</div></div><div class="barTitle">Responsive width</div><div class="track"><div id="bar" class="' +
      selected +
      '">—</div></div>'
  }

  if (mode === 'list') {
    const items = demo.labels.map((label, i) => `
      <li class="list-group-item flex-fill">
        <span class="swatch ${colors[i]}">0${i + 1}</span>
        <div><b>${label}</b><small>Step ${i + 1}</small></div>
      </li>`)
    html = `<ul class="${selected}">${items.join('')}</ul>`
  }

  root.className = containerClasses
  root.innerHTML = html
  frame.title = 'Bootstrap ' + demo.title
  $('stage').scrollTo(0, 0)
  markup()
  update()
}

function measure() {
  if (!doc) {
    return
  }

  const root = doc.getElementById('example')
  const frameWidth = frame.contentWindow.innerWidth
  if (frameWidth !== pixels) {
    schedule()
    return
  }

  const css = frame.contentWindow.getComputedStyle(doc.documentElement)
  const active = presets
    .filter(([name]) => {
      const min = css.getPropertyValue('--breakpoint-' + name.toLowerCase()).trim()
      return min !== '' && parseFloat(min) <= frameWidth
    })
    .pop()
  if (!active) {
    $('measure').textContent = 'CSS unavailable'
    return
  }

  const tier = active[0]
  press('preset', tier)
  $('tier').textContent = tier + ' · ' + frameWidth + 'px'
  $('containerWidth').textContent = root.offsetWidth + 'px'
  let text
  if (mode === 'grid') {
    const cells = [...doc.getElementById('tiles').children]
    const count = cells.filter(cell => cell.offsetTop === cells[0].offsetTop).length
    text = count === 1 ? '1 column' : count + ' columns'
  } else if (mode === 'width') {
    const el = doc.getElementById('bar')
    const pct = Math.round((el.getBoundingClientRect().width / el.parentNode.getBoundingClientRect().width) * 100)
    el.textContent = pct + '%'
    text = pct + '% wide'
  } else {
    text = frame.contentWindow.getComputedStyle(root.firstElementChild).flexDirection === 'row' ? 'Horizontal' : 'Vertical'
  }

  $('measure').textContent = text
  $('explain').textContent = custom ?
    demos[mode].note :
    'Bootstrap 4.6.2 stops at XL and caps containers at 1140px. Select “With overlay” to try the larger breakpoints.'
  const stage = $('stage')
  const space = stage.clientWidth - parseFloat(getComputedStyle(stage).paddingLeft) * 2
  const scale = fit ? Math.min(1, Math.max(1, space) / frameWidth) : 1
  const height = doc.getElementById('surface').offsetHeight
  frame.height = height
  frame.style.transform = 'scale(' + scale + ')'
  $('preview').style.width = frameWidth * scale + 'px'
  $('preview').style.height = Math.ceil(height * scale) + 'px'
  $('zoom').textContent = fit ? Math.round(scale * 100) + '% ↗' : 'Fit'
  $('zoom').setAttribute(
    'aria-label',
    fit ? 'Preview at ' + Math.round(scale * 100) + '%. Show actual size' : 'Fit to width'
  )
  $('zoom').setAttribute('aria-pressed', String(!fit))
}

function schedule() {
  cancelAnimationFrame(scheduled)
  scheduled = requestAnimationFrame(measure)
}

function update() {
  frame.width = pixels
  $('slider').value = pixels
  $('px').value = pixels
  $('slider').style.setProperty('--pct', ((pixels - 320) / 2240) * 100 + '%')
  $('slider').setAttribute('aria-valuetext', pixels + ' pixels')
  $('less').disabled = pixels === 320
  $('more').disabled = pixels === 2560
  schedule()
}

function resizeToWidth(v) {
  if (Number.isFinite(v)) {
    pixels = Math.max(320, Math.min(2560, Math.round(v)))
  }

  update()
}

presets.forEach(([name, n], i) => {
  const button = document.createElement('button')
  button.dataset.preset = name
  button.className = i >= 5 ? 'extra' : ''
  button.innerHTML = name + '<small>' + n + '</small>'
  button.setAttribute('aria-label', name + ' ' + n + 'px')
  button.addEventListener('click', () => resizeToWidth(n))
  $('presets').append(button)
})
$('less').addEventListener('click', () => resizeToWidth(pixels - 1))
$('more').addEventListener('click', () => resizeToWidth(pixels + 1))
$('slider').addEventListener('input', e => resizeToWidth(e.target.valueAsNumber))
$('px').addEventListener('change', e => resizeToWidth(e.target.valueAsNumber))
$('px').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.target.blur()
  }
})
$('zoom').addEventListener('click', () => {
  fit = !fit
  $('stage').scrollTo(0, 0)
  schedule()
})
$('help').addEventListener('click', () => $('guide').showModal())
function applyOverlay() {
  for (const link of doc.querySelectorAll('[data-extension]')) {
    link.sheet.disabled = !custom
  }
}

for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    custom = button.dataset.mode === 'custom'
    press('mode', button.dataset.mode)
    if (doc) {
      applyOverlay()
    }

    $('stage').scrollTo(0, 0)
    schedule()
  })
}

for (const button of document.querySelectorAll('[data-demo]')) {
  button.addEventListener('click', () => {
    mode = button.dataset.demo
    render()
  })
}

$('copy').addEventListener('click', async () => {
  clearTimeout(copyTimer)
  let ok = false
  try {
    await navigator.clipboard.writeText(snippet)
    ok = true
  } catch {
    const field = document.createElement('textarea')
    field.value = snippet
    field.style.cssText = 'position:fixed;left:-10000px;top:0'
    document.body.append(field)
    field.select()
    try {
      ok = document.execCommand('copy')
    } catch {}

    field.remove()
    $('copy').focus()
  }

  if (!ok) {
    $('markup').textContent = snippet
    getSelection().selectAllChildren($('markup'))
  }

  $('copyLabel').textContent = ok ? 'Copied' : 'Selected. Copy manually.'
  copyTimer = setTimeout(() => {
    $('copyLabel').textContent = 'Copy HTML'
  }, 2200)
})
new ResizeObserver(schedule).observe($('stage'))
frame.addEventListener('load', () => {
  const preview = frame.contentDocument
  if (!preview || !preview.getElementById('example')) {
    return
  }

  if ([...preview.querySelectorAll('link[rel=stylesheet]')].some(link => !link.sheet)) {
    $('measure').textContent = 'CSS unavailable'
    $('explain').textContent = 'Check your connection to jsDelivr and the paths to the overlay stylesheets, then reload this page.'
    $('copy').disabled = true
    return
  }

  doc = preview
  $('copy').disabled = false
  applyOverlay()
  render()
})
update()
frame.srcdoc =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Preview</title>' +
  $('assets').innerHTML +
  '</head><body>' +
  $('surface').innerHTML +
  '</body></html>'
