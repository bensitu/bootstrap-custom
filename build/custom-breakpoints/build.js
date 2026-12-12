'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { fileURLToPath } = require('node:url')
const sass = require('sass')
const postcss = require('postcss')
const autoprefixer = require('autoprefixer')
const CleanCSS = require('clean-css')

const root = path.resolve(__dirname, '../..')
const outputDirectory = path.join(root, 'dist/css')

function normalizeMap(map, filename) {
  map.file = filename
  map.sources = map.sources.map(sourcePath => sourcePath.startsWith('file:') ?
    path.relative(outputDirectory, fileURLToPath(sourcePath)).split(path.sep).join('/') :
    sourcePath.replace(/\\/g, '/'))
  map.sourcesContent = map.sourcesContent.map(content => content === null ? null : content.replace(/\r\n/g, '\n'))
  return map
}

async function buildStylesheet(name) {
  const source = path.join(root, 'scss', `${name}.scss`)
  const output = path.join(outputDirectory, `${name}.css`)
  // Bootstrap 4's unmodified Sass sources use the deprecated import syntax.
  const compiled = sass.compile(source, {
    style: 'expanded',
    sourceMap: true,
    sourceMapIncludeSources: true,
    silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'slash-div', 'if-function', 'abs-percent']
  })
  const prefixed = await postcss([autoprefixer({
    overrideBrowserslist: fs.readFileSync(path.join(root, '.browserslistrc'), 'utf8')
      .split(/\r?\n/).filter(line => line.trim() && !line.startsWith('#')),
    cascade: false
  })]).process(compiled.css, {
    from: output,
    to: output,
    map: {
      prev: normalizeMap(compiled.sourceMap, `${name}.css`),
      inline: false,
      // A URL here would make CleanCSS load the previous build's map from disk.
      annotation: false,
      sourcesContent: true
    }
  })
  const map = normalizeMap(prefixed.map.toJSON(), `${name}.css`)
  const minified = new CleanCSS({
    level: 1,
    format: { breakWith: 'lf' },
    rebaseTo: outputDirectory,
    sourceMap: true,
    sourceMapInlineSources: true
  }).minify({ [output]: { styles: prefixed.css, sourceMap: JSON.stringify(map) } })
  if (minified.errors.length > 0) {
    throw new Error(minified.errors.join('\n'))
  }

  // Write only this extension's artifacts; never rebuild Bootstrap itself.
  fs.writeFileSync(output, `${prefixed.css}\n/*# sourceMappingURL=${name}.css.map */\n`)
  fs.writeFileSync(`${output}.map`, JSON.stringify(map))
  fs.writeFileSync(path.join(outputDirectory, `${name}.min.css`),
    `${minified.styles}\n/*# sourceMappingURL=${name}.min.css.map */\n`)
  fs.writeFileSync(path.join(outputDirectory, `${name}.min.css.map`),
    JSON.stringify(normalizeMap(JSON.parse(minified.sourceMap.toString()), `${name}.min.css`)))
  console.log(`Built ${name}.css, ${name}.min.css and their source maps.`)
}

async function build() {
  await buildStylesheet('bootstrap-custom-breakpoints')
  await buildStylesheet('bootstrap-custom-styles')
}

build().catch(error => {
  console.error(error)
  process.exitCode = 1
})
