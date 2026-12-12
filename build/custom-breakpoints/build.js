'use strict'

const fs = require('node:fs')
const path = require('node:path')
const sass = require('sass')
const postcss = require('postcss')
const autoprefixer = require('autoprefixer')
const CleanCSS = require('clean-css')
const { normalizeMap, writeStylesheet } = require('../css-output')

const root = path.resolve(__dirname, '../..')
const outputDirectory = path.join(root, 'dist/css')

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
  writeStylesheet(name, prefixed.css, map, CleanCSS)
}

async function build() {
  await buildStylesheet('bootstrap-custom-breakpoints')
  await buildStylesheet('bootstrap-custom-overlay')
  await buildStylesheet('bootstrap-custom-styles')
}

build().catch(error => {
  console.error(error)
  process.exitCode = 1
})
