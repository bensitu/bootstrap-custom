'use strict'

const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { files } = require('../../dist/integrity.json')
const upstream = require('./cdn-integrity.json')

const root = path.resolve(__dirname, '../..')
const output = path.join(root, '.cache/pages')
const demoFiles = ['demo.js', 'demo.css', 'site.css', 'logo.svg']
const modules = ['overlay', 'styles', 'utilities', 'components', 'containers', 'forms', 'tables']
const sheets = ['bootstrap-custom', ...modules.map(name => 'bootstrap-custom-' + name)]
const assets = [
  'LICENSE',
  'examples/overlay.html',
  'examples/overlay.css',
  ...sheets.flatMap(name => {
    const css = `dist/css/${name}.min.css`
    return [css, css + '.map']
  })
]

// Only the deployed HTML uses integrity attributes for relative URLs.
// The downloadable examples remain usable from a local filesystem.
function stageHTML(source, destination, sourceFile) {
  const html = source.replace(/<(?:link|script)\b[^>]*?\b(?:href|src)="([^"]+)"[^>]*>/g, (tag, url) => {
    const cdn = 'https://cdn.jsdelivr.net/npm/'
    if (url.startsWith(cdn)) {
      const digest = upstream[url.slice(cdn.length)]
      assert.ok(digest && tag.includes(`integrity="${digest}"`) && tag.includes('crossorigin="anonymous"'),
        `Unrecognized CDN tag: ${url}`)
      return tag
    }
    assert.ok(!/^(?:[a-z]+:|\/)/i.test(url), `Expected a relative Pages URL: ${url}`)
    const target = path.resolve(path.dirname(destination), url)
    const file = path.relative(output, target).split(path.sep).join('/')
    assert.ok(!file.startsWith('..') && !path.isAbsolute(file), `Invalid Pages reference: ${url}`)
    assert.ok([...demoFiles, ...assets].includes(file) && fs.existsSync(target),
      `Missing or unlisted Pages asset in ${sourceFile}: ${url}`)
    if (tag.startsWith('<link') && tag.includes('rel="icon"')) {
      assert.equal(file, 'logo.svg', `Unexpected demo icon: ${url}`)
      return tag
    }
    const digest = 'sha384-' + createHash('sha384').update(fs.readFileSync(target)).digest('base64')
    if (file.startsWith('dist/')) {
      assert.equal(digest, files[file.slice(5)], `Stale Pages asset in ${sourceFile}: ${file}`)
    }
    return tag.slice(0, -1) + ` integrity="${digest}">`
  })
  fs.writeFileSync(destination, html)
}

function build() {
  fs.mkdirSync(output, { recursive: true })
  // The source demo sits one level below the project root. Keep URLs relative on Pages.
  const html = fs.readFileSync(path.join(root, 'demo/index.html'), 'utf8')
  for (const file of demoFiles) {
    fs.copyFileSync(path.join(root, 'demo', file), path.join(output, file))
  }
  for (const file of assets) {
    const destination = path.join(output, file)
    fs.mkdirSync(path.dirname(destination), { recursive: true })
    if (!file.endsWith('.html')) {
      fs.copyFileSync(path.join(root, file), destination)
    }
  }

  stageHTML(html.replaceAll('href="../', 'href="./'), path.join(output, 'index.html'), 'demo/index.html')
  const example = 'examples/overlay.html'
  // The downloadable example links to the public demo. Pages can use its own project root.
  const exampleHTML = fs.readFileSync(path.join(root, example), 'utf8')
    .replaceAll('../demo/', '../')
    .replace('href="https://bensitu.github.io/bootstrap-custom/"', 'href="../"')
  stageHTML(exampleHTML, path.join(output, example), example)
  const actual = fs.readdirSync(output, { recursive: true, withFileTypes: true })
    .filter(entry => !entry.isDirectory())
    .map(entry => {
      assert.ok(entry.isFile(), `Unexpected link in Pages artifact: ${entry.name}`)
      return path.relative(output, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')
    })
  assert.deepEqual(actual.sort(), ['index.html', ...demoFiles, ...assets].sort())
  console.log(`Prepared ${actual.length} files for GitHub Pages in .cache/pages`)
}

if (require.main === module) {
  build()
}

module.exports = { output, demoFiles, stageHTML }
