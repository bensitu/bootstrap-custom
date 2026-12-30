'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { fileURLToPath } = require('node:url')
const CleanCSS = require('clean-css')

const outputDirectory = path.resolve(__dirname, '../../dist/css')

function normalizeMap(map, filename) {
  map.file = filename
  map.sources = map.sources.map(sourcePath => {
    const source = sourcePath.startsWith('file:') ? path.relative(outputDirectory, fileURLToPath(sourcePath)) : sourcePath
    const portable = source.replace(/\\/g, '/')
    // CleanCSS can resolve the intermediate PostCSS source against the working directory.
    const intermediate = filename.replace(/\.min\.css$/, '.css')
    return path.posix.basename(portable) === intermediate ? intermediate : portable
  })
  map.sourcesContent = map.sourcesContent.map(content => content === null ? null : content.replace(/\r\n/g, '\n'))
  return map
}

function writeStylesheet(name, css, map) {
  const output = path.join(outputDirectory, `${name}.css`)
  const minified = new CleanCSS({
    level: 1,
    format: { breakWith: 'lf' },
    rebaseTo: outputDirectory,
    sourceMap: true,
    sourceMapInlineSources: true
  }).minify({ [output]: { styles: css, sourceMap: JSON.stringify(map) } })
  if (minified.warnings.length > 0) {
    console.warn(name, minified.warnings.join('\n'))
  }
  if (minified.errors.length > 0) {
    throw new Error(minified.errors.join('\n'))
  }

  fs.mkdirSync(outputDirectory, { recursive: true })
  fs.writeFileSync(output, `${css}\n/*# sourceMappingURL=${name}.css.map */\n`)
  fs.writeFileSync(`${output}.map`, JSON.stringify(map))
  fs.writeFileSync(path.join(outputDirectory, `${name}.min.css`),
    `${minified.styles}\n/*# sourceMappingURL=${name}.min.css.map */\n`)
  fs.writeFileSync(path.join(outputDirectory, `${name}.min.css.map`),
    JSON.stringify(normalizeMap(JSON.parse(minified.sourceMap.toString()), `${name}.min.css`)))
  console.log(`Built ${name}.css, ${name}.min.css and their source maps.`)
}

module.exports = { outputDirectory, normalizeMap, writeStylesheet }
