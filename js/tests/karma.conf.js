/* eslint-env node */

'use strict'

const path = require('path')
const { networkInterfaces } = require('os')
const { browsers, browsersKeys } = require('./browsers')

const enabled = value => value === 'true' || value === '1'
const USE_OLD_JQUERY = enabled(process.env.USE_OLD_JQUERY)
const BUNDLE = enabled(process.env.BUNDLE)
const BROWSERSTACK = enabled(process.env.BROWSERSTACK)
const MINIFIED = enabled(process.env.MINIFIED)
const WITH_POPPER = BUNDLE && enabled(process.env.WITH_POPPER)
const JQUERY_FILE = USE_OLD_JQUERY ?
  'https://cdn.jsdelivr.net/npm/jquery@1.9.1/jquery.min.js' :
  'node_modules/jquery/dist/jquery.slim.min.js'

const frameworks = [
  'qunit',
  'sinon'
]

const plugins = [
  'karma-qunit',
  'karma-sinon'
]

const reporters = ['dots']

const detectBrowsers = {
  usePhantomJS: false,
  postDetection(availableBrowser) {
    // On CI just use Chrome
    if (enabled(process.env.CI)) {
      return ['ChromeHeadless']
    }

    if (availableBrowser.includes('Chrome')) {
      return ['ChromeHeadless']
    }

    if (availableBrowser.includes('Chromium')) {
      return ['ChromiumHeadless']
    }

    if (availableBrowser.includes('Firefox')) {
      return ['FirefoxHeadless']
    }

    throw new Error('Please install Chrome, Chromium or Firefox')
  }
}

let files = ['node_modules/hammer-simulator/index.js']
if (!WITH_POPPER) {
  files.unshift('node_modules/popper.js/dist/umd/popper.min.js')
}

const conf = {
  basePath: '../..',
  port: 9876,
  colors: true,
  autoWatch: false,
  singleRun: true,
  concurrency: Infinity,
  client: {
    qunit: {
      showUI: true
    }
  }
}

if (BUNDLE) {
  frameworks.push('detectBrowsers')
  plugins.push(
    'karma-chrome-launcher',
    'karma-firefox-launcher',
    'karma-detect-browsers'
  )
  conf.detectBrowsers = detectBrowsers
  files = [...files,
    JQUERY_FILE,
    `dist/js/bootstrap${WITH_POPPER ? '.bundle' : ''}${MINIFIED ? '.min' : ''}.js`]
} else if (BROWSERSTACK) {
  const network = Object.values(networkInterfaces()).flat()
    .find(address => !address.internal && address.family === 'IPv4')
  conf.hostname = network ? network.address : '127.0.0.1'
  conf.browserStack = {
    username: process.env.BROWSER_STACK_USERNAME,
    accessKey: process.env.BROWSER_STACK_ACCESS_KEY,
    build: `bootstrap-v4-${new Date().toISOString()}`,
    project: 'Bootstrap',
    retryLimit: 2
  }
  plugins.push('karma-browserstack-launcher')
  conf.customLaunchers = browsers
  conf.browsers = browsersKeys
  reporters.push('BrowserStack')
  files = [...files,
    'node_modules/jquery/dist/jquery.slim.min.js',
    'js/dist/util.js',
    'js/dist/tooltip.js',
    // include all of our js/dist files except util.js, index.js and tooltip.js
    'js/dist/!(util|index|tooltip).js']
} else {
  frameworks.push('detectBrowsers')
  plugins.push(
    'karma-chrome-launcher',
    'karma-firefox-launcher',
    'karma-detect-browsers'
  )
  files = [...files,
    JQUERY_FILE,
    'js/coverage/dist/util.js',
    'js/coverage/dist/tooltip.js',
    // include all of our js/dist files except util.js, index.js and tooltip.js
    'js/coverage/dist/!(util|index|tooltip).js']
  conf.detectBrowsers = detectBrowsers
  if (!USE_OLD_JQUERY) {
    plugins.push('karma-coverage-istanbul-reporter')
    reporters.push('coverage-istanbul')
    conf.coverageIstanbulReporter = {
      dir: path.resolve(__dirname, '../coverage/'),
      reports: ['lcov', 'text-summary'],
      thresholds: {
        emitWarning: false,
        global: {
          statements: 90,
          branches: 86,
          functions: 89,
          lines: 90
        }
      }
    }
  }
}

files.push('js/tests/unit/*.js')

conf.frameworks = frameworks
conf.plugins = plugins
conf.reporters = reporters
conf.files = files

module.exports = karmaConfig => {
  conf.logLevel = karmaConfig.LOG_ERROR
  karmaConfig.set(conf)
}
