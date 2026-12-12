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
const itemCount = 12
const demos = {
  grid: {
    classes: 'row row-cols-1 row-cols-md-2 row-cols-xxl-3 row-cols-xxxl-4 row-cols-xxxxl-6',
    title: 'Grid',
    note: 'The grid shows 3 columns at XXL, 4 at XXXL and 6 at XXXXL.',
    items: Array.from({ length: itemCount }, (_, index) => {
      const number = String(index + 1).padStart(2, '0')
      return `<div class="col"><div class="tile">${number}</div></div>`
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
let ready = false
let mode = 'grid'
let pixels = 1600
let fit = true
const containerClasses = 'container container-xxl'
let scheduled
let copyTimer
let snippet = ''
const panes = ['base', 'custom'].map(id => {
  const element = $(id)
  return {
    element,
    frame: element.querySelector('iframe'),
    viewport: element.querySelector('.window'),
    preview: element.querySelector('.preview')
  }
})

function resetScroll() {
  for (const pane of panes) {
    pane.viewport.scrollTo(0, 0)
  }
}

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
    content = Array.from({ length: itemCount }, (_, i) => `    <div class="col">${i + 1}</div>`).join('\n')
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
  if (!ready) {
    return
  }

  const demo = demos[mode]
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
        <span class="step">0${i + 1}</span>
        <span>${label}</span>
      </li>`)
    html = `<ul class="${selected}">${items.join('')}</ul>`
  }

  for (const { frame, element } of panes) {
    const root = frame.contentDocument.getElementById('example')
    root.className = containerClasses
    root.innerHTML = html
    frame.title = (element.id === 'base' ? 'Bootstrap 4.6.2' : 'Bootstrap Custom') + ' ' + demo.title
  }

  resetScroll()
  markup()
  update()
}

function readLayout({ frame, element }) {
  const doc = frame.contentDocument
  const root = doc.getElementById('example')
  const style = frame.contentWindow.getComputedStyle(doc.documentElement)
  const active = presets.filter(([name]) => {
    const min = style.getPropertyValue('--breakpoint-' + name.toLowerCase())
    return parseFloat(min) <= pixels
  }).pop()
  const layout = {
    tier: active[0],
    width: root.offsetWidth,
    height: root.firstElementChild.offsetHeight,
    total: doc.getElementById('surface').offsetHeight
  }

  if (mode === 'grid') {
    const cells = [...doc.getElementById('tiles').children]
    const columns = cells.filter(cell => cell.offsetTop === cells[0].offsetTop).length
    layout.rows = new Set(cells.map(cell => cell.offsetTop)).size
    layout.items = cells.length
    layout.label = `${columns} ${columns === 1 ? 'column' : 'columns'} · ${layout.rows} rows`
  } else if (mode === 'width') {
    const bar = doc.getElementById('bar')
    const track = bar.parentNode.getBoundingClientRect().width
    const { width } = bar.getBoundingClientRect()
    const percent = Math.round(100 * width / track)
    bar.textContent = percent + '%'
    layout.free = Math.round(track - width)
    layout.label = `${percent}% · ${Math.round(width)}px bar`
  } else {
    layout.horizontal = frame.contentWindow.getComputedStyle(root.firstElementChild).flexDirection === 'row'
    layout.items = root.firstElementChild.childElementCount
    layout.label = `${layout.horizontal ? 'Horizontal' : 'Vertical'} · ${layout.height}px tall`
  }

  element.querySelector('.badge').textContent = layout.tier
  element.querySelector('.stats').textContent = `${layout.width}px container · ${layout.label}`
  return layout
}

function compare(original, overlay) {
  const wider = overlay.width - original.width
  let result = wider ? `${wider}px wider container` : 'Same layout at this width'
  if (mode === 'grid' && overlay.rows < original.rows) {
    result = `${original.rows - overlay.rows} fewer rows for ${overlay.items} items`
  } else if (mode === 'width' && overlay.free > original.free) {
    result = `${overlay.free}px available beside the bar`
  } else if (mode === 'list' && overlay.horizontal !== original.horizontal) {
    result = `${overlay.items} list items in one row`
  }

  const { view } = $('stage').dataset
  const current = view === 'base' ? original : overlay
  press('preset', overlay.tier)
  $('measure').textContent = view === 'compare' ? result : `${pixels}px viewport`
  $('tier').textContent = current.tier + ' · ' + pixels + 'px'
  $('explain').textContent = view === 'base' ?
    'Bootstrap 4.6.2 uses XL from 1200px up. Its container has a maximum width of 1140px.' :
    demos[mode].note
}

function measure() {
  if (!ready) {
    return
  }

  // Wait for both browsing contexts to apply the requested viewport width.
  if (panes.some(pane => pane.frame.contentWindow.innerWidth !== pixels)) {
    schedule()
    return
  }

  const [original, overlay] = panes.map(readLayout)
  compare(original, overlay)
  const visible = panes.find(pane => !pane.element.inert)
  const scale = fit ? Math.min(1, visible.viewport.clientWidth / pixels) : 1
  const heights = [original.total, overlay.total]
  panes.forEach(({ frame, preview }, i) => {
    frame.height = heights[i]
    frame.style.transform = `scale(${scale})`
    preview.style.width = pixels * scale + 'px'
    preview.style.height = Math.ceil(heights[i] * scale) + 'px'
  })

  const delta = original.height - overlay.height
  const difference = $('difference')
  difference.hidden = $('stage').dataset.view !== 'compare' || !fit || delta * scale < 36
  difference.textContent = `${delta}px less vertical space`
  const zoom = Math.round(scale * 100)
  $('zoom').textContent = fit ? zoom + '% ↗' : 'Fit'
  $('zoom').setAttribute('aria-label', fit ? `Preview at ${zoom}%. Show actual size` : 'Fit to width')
  $('zoom').setAttribute('aria-pressed', String(!fit))
}

function schedule() {
  cancelAnimationFrame(scheduled)
  scheduled = requestAnimationFrame(measure)
}

function update() {
  for (const { frame } of panes) {
    frame.width = pixels
  }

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
  resetScroll()
  schedule()
})
$('help').addEventListener('click', () => $('guide').showModal())

for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    const view = button.dataset.mode
    press('mode', view)
    $('stage').dataset.view = view
    for (const { element } of panes) {
      element.inert = view !== 'compare' && element.id !== view
    }

    resetScroll()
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
  if (!ready) {
    return
  }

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

// The original frame receives only the official Bootstrap stylesheet.
function loadFrame({ element, frame }) {
  const assets = $('assets').cloneNode(true)
  if (element.id === 'base') {
    assets.content.querySelectorAll('[data-extension]').forEach(link => link.remove())
  }

  return new Promise((resolve, reject) => {
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument
      if (!doc || !doc.getElementById('example')) {
        return
      }

      // WebKit can fire load before applying the styles. Check the actual
      // breakpoints from the parent, even when the frame is off screen.
      const styles = [...doc.querySelectorAll('link[rel=stylesheet]')]
      const deadline = performance.now() + 3000
      const checkStyles = () => {
        const css = frame.contentWindow.getComputedStyle(doc.documentElement)
        const hasBase = css.getPropertyValue('--breakpoint-xl')
        const hasOverlay = css.getPropertyValue('--breakpoint-xxl')
        if (hasBase && (element.id === 'base' || hasOverlay) && styles.every(link => link.sheet)) {
          resolve()
        } else if (performance.now() < deadline) {
          requestAnimationFrame(checkStyles)
        } else {
          reject(new Error('Missing preview styles'))
        }
      }

      requestAnimationFrame(checkStyles)
    })
    frame.srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Preview</title>
      ${assets.innerHTML}</head><body>${$('surface').innerHTML}</body></html>`
  })
}

new ResizeObserver(schedule).observe($('stage'))
$('copy').disabled = true
update()
Promise.all(panes.map(loadFrame)).then(() => {
  ready = true
  $('copy').disabled = false
  render()
}, () => {
  // Firefox may restore a button's enabled state across reloads.
  $('copy').disabled = true
  $('measure').textContent = 'CSS unavailable'
  $('explain').textContent = 'Check your connection to jsDelivr and the paths to the overlay stylesheets, then reload this page.'
})
