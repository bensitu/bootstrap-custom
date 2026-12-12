'use strict'

const autoprefixer = require('autoprefixer')

// Dart Sass retains fractional RGB percentages. Serialize Bootstrap 4's
// legacy color declarations using the nearest 8-bit channel values.
const legacyColors = {
  postcssPlugin: 'bootstrap-legacy-colors',
  Declaration(declaration) {
    if (!/^(?:color|background-color|border(?:-[a-z-]+)?|box-shadow)$/.test(declaration.prop)) {
      return
    }

    const rgb = /rgba?\(([\d.]+)%,\s*([\d.]+)%,\s*([\d.]+)%(,\s*[\d.]+)?\)/g
    declaration.value = declaration.value.replace(rgb, (match, red, green, blue, alpha) => {
      const channels = [red, green, blue].map(value => Math.round(Number(value) * 255 / 100))
      if (alpha) {
        return `rgba(${channels.join(', ')}${alpha})`
      }

      return `#${channels.map(value => value.toString(16).padStart(2, '0')).join('')}`
    })
  }
}

module.exports = ctx => {
  const plugins = [autoprefixer({ cascade: false })]
  if (ctx.file.basename === 'bootstrap.css') {
    plugins.unshift(legacyColors)
  }

  return {
    map: ctx.file.dirname.includes('examples') ?
      false :
      {
        inline: false,
        annotation: true,
        sourcesContent: true
      },
    plugins
  }
}
