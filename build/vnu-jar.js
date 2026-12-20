#!/usr/bin/env node

/*!
 * Validate the distributed examples, the Pages site and the plugin fixtures.
 * Copyright 2017-2022 The Bootstrap Authors
 * Copyright 2017-2022 Twitter, Inc.
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 */

'use strict'

const { vnu } = require('vnu-jar')

vnu.check([
  '--asciiquotes',
  '--skip-non-html',
  '--Werror',
  '.cache/pages/index.html',
  '.cache/pages/examples/overlay.html',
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
