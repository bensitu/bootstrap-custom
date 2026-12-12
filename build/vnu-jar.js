#!/usr/bin/env node

/*!
 * Validate the generated documentation and HTML test fixtures.
 * Copyright 2017-2022 The Bootstrap Authors
 * Copyright 2017-2022 Twitter, Inc.
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 */

'use strict'

const { vnu } = require('vnu-jar')

// vnu-jar accepts multiple ignores joined with a `|`.
// Also note that the ignores are string regular expressions.
const ignores = [
  // "autocomplete" is included in <button> and checkboxes and radio <input>s due to
  // Firefox's non-standard autocomplete behavior - see https://bugzilla.mozilla.org/show_bug.cgi?id=654072
  'Attribute “autocomplete” is only allowed when the input type is.*',
  'Attribute “autocomplete” not allowed on element “button” at this point.',
  // IE11 doesn't recognise <main> / give the element an implicit "main" landmark.
  // Explicit role="main" is redundant for other modern browsers, but still valid.
  'The “main” role is unnecessary for element “main”.',
  // Per https://www.w3.org/TR/html-aria/#docconformance having "aria-disabled" on a link is
  // NOT RECOMMENDED, but it's still valid - we explain in the docs that it's not ideal,
  // and offer more robust alternatives, but also need to show a less-than-ideal example
  'An “aria-disabled” attribute whose value is “true” should not be specified on an “a” element that has an “href” attribute.'
].join('|')

vnu.check([
  '--asciiquotes',
  '--skip-non-html',
  '--Werror',
  '--filterpattern',
  ignores,
  '_site/',
  'demo/index.html',
  'examples/overlay.html',
  'js/tests/'
]).then(output => {
  if (output) {
    console.log(output.trim())
  }
}).catch(error => {
  console.error(error.message.trim())
  process.exitCode = 1
})
