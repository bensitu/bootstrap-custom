'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { version } = require('./package.json')

const root = path.resolve(__dirname, '../..')
const output = path.join(root, '.cache/pages')
const assets = [
  'LICENSE',
  'examples/overlay.html',
  ...['overlay', 'styles', 'utilities', 'components', 'containers', 'forms', 'tables'].flatMap(name => {
    const css = `dist/css/bootstrap-custom-${name}.min.css`
    return [css, css + '.map']
  })
]

function build() {
  fs.mkdirSync(output, { recursive: true })
  // The source demo sits one level below the project root. Keep URLs relative on Pages.
  const html = fs.readFileSync(path.join(root, 'demo/index.html'), 'utf8')
  assert.ok(html.includes(`<small>v${version}</small>`), 'Update the demo version')
  fs.writeFileSync(path.join(output, 'index.html'), html.replaceAll('href="../', 'href="./'))
  for (const file of ['demo.js', 'demo.css']) {
    fs.copyFileSync(path.join(root, 'demo', file), path.join(output, file))
  }
  for (const file of assets) {
    const destination = path.join(output, file)
    fs.mkdirSync(path.dirname(destination), { recursive: true })
    fs.copyFileSync(path.join(root, file), destination)
  }

  const actual = fs.readdirSync(output, { recursive: true, withFileTypes: true })
    .filter(entry => !entry.isDirectory())
    .map(entry => {
      assert.ok(entry.isFile(), `Unexpected link in Pages artifact: ${entry.name}`)
      return path.relative(output, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')
    })
  assert.deepEqual(actual.sort(), ['index.html', 'demo.js', 'demo.css', ...assets].sort())
  console.log(`Prepared ${actual.length} files for GitHub Pages in .cache/pages`)
}

if (require.main === module) {
  build()
}

module.exports = { output }
