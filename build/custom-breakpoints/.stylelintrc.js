'use strict'

const fs = require('node:fs')
const path = require('node:path')
const bootstrap = require('stylelint-config-twbs-bootstrap')
const scss = bootstrap.overrides[0]
const project = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../.stylelintrc'), 'utf8'))

// Apply Bootstrap's Sass rules explicitly to sources outside this build folder.
module.exports = {
  extends: [...bootstrap.extends, ...scss.extends],
  customSyntax: require.resolve('postcss-scss'),
  rules: {
    ...bootstrap.rules, ...scss.rules, ...project.rules,
    'scss/at-rule-no-unknown': [true, { ignoreAtRules: ['container'] }]
  }
}
