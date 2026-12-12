'use strict'

const fs = require('fs')
const path = require('path')
const CleanCSS = require('clean-css')
const { normalizeMap, writeStylesheet } = require('./css-output')

for (const name of ['bootstrap', 'bootstrap-grid', 'bootstrap-reboot']) {
  const file = path.resolve(__dirname, '../dist/css', `${name}.css`)
  // Hand CleanCSS the current map explicitly, without a second URL to follow.
  const css = fs.readFileSync(file, 'utf8').replace(/\s*\/\*# sourceMappingURL=[^*]+\*\/\s*$/, '')
  const map = JSON.parse(fs.readFileSync(`${file}.map`, 'utf8'))
  writeStylesheet(name, css, normalizeMap(map, path.basename(file)), CleanCSS)
}
