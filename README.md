<p align="center">
  <a href="https://getbootstrap.com/">
    <img src="https://getbootstrap.com/docs/4.6/assets/brand/bootstrap-solid.svg" alt="Bootstrap logo" width="72" height="72">
  </a>
</p>

<h3 align="center">Bootstrap Custom v1.2.0</h3>

<p align="center">
  Responsive CSS extensions for Bootstrap 4.6.x
  <br>
  <a href="https://getbootstrap.com/docs/4.6/"><strong>Explore Bootstrap docs »</strong></a>
  <br>
  <br>
  <a href="https://bensitu.github.io/bootstrap-custom/">Interactive demo</a>
  ·
  <a href="https://github.com/bensitu/bootstrap-custom/issues">Report an extension issue</a>
  ·
  <a href="CHANGELOG.md">Release notes</a>
  ·
  <a href="https://themes.getbootstrap.com/">Themes</a>
  ·
  <a href="https://blog.getbootstrap.com/">Blog</a>
</p>


## Quick start

Keep your existing Bootstrap 4.6.x CSS and JavaScript. Copy [bootstrap-custom-overlay.min.css](dist/css/bootstrap-custom-overlay.min.css) to your site and load it **after** Bootstrap. You can use the official npm files, a local copy or [jsDelivr](https://getbootstrap.com/docs/4.6/getting-started/introduction/). The extension needs no additional JavaScript, Sass compilation or changes to Bootstrap.

This example uses the official 4.6.2 CDN stylesheet. If Bootstrap is already on the page, skip the first link. The last link adds optional border and radius utilities.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css"
      integrity="sha384-xOolHFLEh07PJGoPkLv1IbcEPTNtaed2xpHsD9ESMhqIYd0nLMwNLD69Npy4HI+N" crossorigin="anonymous">
<link rel="stylesheet" href="dist/css/bootstrap-custom-overlay.min.css">
<link rel="stylesheet" href="dist/css/bootstrap-custom-styles.min.css">
```

Use exactly one responsive stylesheet. Both offer the same new utilities and components.

| Stylesheet | Existing Bootstrap containers | How to use it |
| --- | --- | --- |
| `bootstrap-custom-overlay.min.css` | Keep their original widths, including the 1140px limit on large screens | Add `container-xxl` alongside `container` where you want a wider layout. |
| `bootstrap-custom-breakpoints.min.css` | Automatically expand from 1400px, as in previous versions | Keep this entry point for sites that use the automatic expansion of `.container` and `.container-sm` through `.container-xl`. |

Both keep `.container-fluid` fluid. Existing Bootstrap utilities and print rules remain available. The responsive styles apply to screen media only.

| Breakpoint | Minimum viewport width | Container maximum width |
| --- | --- | --- |
| `xxl` | 1400px | 1320px |
| `xxxl` | 1600px | 1540px |
| `xxxxl` | 2000px | 1800px |

Use the standard Bootstrap 4 naming conventions with the new breakpoint suffixes.

```html
<div class="container container-xxl">
  <div class="row row-cols-1 row-cols-md-2 row-cols-xxl-3 row-cols-xxxl-4 row-cols-xxxxl-6">
    <div class="col">Content</div>
  </div>
  <div class="row">
    <div class="col-md-6 col-xxl-4 col-xxxl-3 col-xxxxl-2">Responsive column</div>
    <div class="col-xxl">Equal-width column</div>
    <div class="col-xxl-auto">Content-width column</div>
  </div>
  <div class="d-none d-xxl-block d-xxxxl-flex mt-xxxl-3">Large-screen content</div>
</div>
```

Combining `.container` with `.container-xxl` keeps Bootstrap's smaller container limits. Used on its own, `.container-xxl` stays fluid below 1400px. New column classes stack at full width below their breakpoint unless another Bootstrap column class applies.

Open the [interactive demo](https://bensitu.github.io/bootstrap-custom/) to compare layouts or use the [complete jsDelivr example](examples/overlay.html) for a navbar, dropdown and modal. These components use Bootstrap 4's original `data-toggle` and `data-target` attributes. Keep your existing scripts or load jQuery followed by one matching Bootstrap bundle. When using standalone Bootstrap JS, load Popper 1 between jQuery and Bootstrap.

Tests cover Bootstrap 4.6.0, 4.6.1 and 4.6.2. Bootstrap 4 has reached [end of life](https://getbootstrap.com/docs/4.6/end-of-life/).

The separate `dist/css/bootstrap-custom-styles.css` file contains the project's optional `.border-1` through `.border-5` (1px through 5px) and `.rounded-1` through `.rounded-5` (0.25rem, 0.375rem, 0.5rem, 1rem and 2rem) utilities, plus `.rounded-xl` and `.rounded-xxl`. It is not required for the breakpoint extension.

### Responsive utilities

Use `sm` (576px), `md` (768px), `lg` (992px), `xl` (1200px), `xxl`, `xxxl` or `xxxxl` in place of `{bp}`. Omit the infix at the base tier. Breakpoints apply from the stated width upwards. When multiple classes set the same property, the largest active tier wins.

| Family | Examples | Values |
| --- | --- | --- |
| Width and height | `w-{bp}-50`, `h-{bp}-auto` | `0`, `25`, `50`, `75`, `100`, `auto` |
| Minimum dimensions | `min-w-{bp}-0`, `min-h-{bp}-100` | `0`, `100` |
| Maximum dimensions | `mw-{bp}-100`, `mh-{bp}-100` | `100` |
| Viewport sizing | `vw-{bp}-100`, `vh-{bp}-100`, `min-vw-{bp}-100`, `min-vh-{bp}-100` | `100` |
| Position | `position-{bp}-relative` | `static`, `relative`, `absolute`, `fixed`, `sticky` |
| Visibility | `visible-{bp}`, `invisible-{bp}` | Preserves layout space |
| Borders | `border-{bp}`, `border-top-{bp}-0` | All sides or `top`, `right`, `bottom`, `left`. Append `-0` to remove |
| Font size | `fs-6`, `fs-{bp}-3` | `1` through `6` follow the Bootstrap 4 heading sizes |
| Font weight | `font-weight-{bp}-bold` | `light`, `lighter`, `normal`, `bold`, `bolder` |
| Text | `text-{bp}-truncate` | `wrap`, `nowrap`, `truncate`. Truncation needs a constrained block or inline block |

The three large tiers also extend Bootstrap's display, flex, float, text alignment, spacing (including negative margins), column order and offset classes. The grid retains 12 columns, 30px gutters, `row-cols-{bp}-1` through `row-cols-{bp}-6`, and the extension's `row-{bp}` aliases.

```html
<div class="w-100 w-md-75 w-xl-50 w-xxl-25 border-bottom border-bottom-lg-0">
  <h2 class="fs-5 fs-md-3 fs-xxl-2">Reports</h2>
</div>
```

### Responsive components

| Example | Behavior |
| --- | --- |
| `navbar navbar-expand-xxl` | Expand at 1400px. Use the standard toggler and collapse markup. Both old and new containers work. |
| `table-responsive-xxxl` | Scroll horizontally below 1600px. Apply this class to a wrapper around the table. |
| `dropdown-menu dropdown-menu-xxl-right` | Align right from 1400px. Use `data-display="static"` on the toggle for [responsive alignment](https://getbootstrap.com/docs/4.6/components/dropdowns/#responsive-alignment). Both `left` and `right` are supported. |
| `list-group list-group-horizontal-xxxxl` | Switch from a column to a row at 2000px. |
| `modal-dialog modal-xxxl` | Follow the standard dialog limits, then grow to 1320px at 1400px and 1540px at 1600px. |

All five families support `xxl`, `xxxl` and `xxxxl`. Each modal stops growing at its own container maximum. The screen stylesheet also exposes `--breakpoint-xxl`, `--breakpoint-xxxl` and `--breakpoint-xxxxl` on `:root` for runtime inspection.

### Sass integration

For a combined Dart Sass build, load the framework first so the extension wins the cascade. The screen grid uses a separate Sass module to avoid sharing placeholders with Bootstrap. Override `$custom-border-radii` in the styles entry point to customize the numeric radii independently of Bootstrap's component defaults.

```scss
@use "scss/bootstrap";
@use "scss/bootstrap-custom-overlay";
@use "scss/bootstrap-custom-styles";
```

If overriding `$custom-grid-breakpoints` and `$custom-container-max-widths`, provide both maps with identical ordered keys and increasing lengths with units. Each container must fit within its breakpoint. Avoid Bootstrap's existing tier names and the reserved suffixes `fluid`, `auto`, `print`, `first`, `last` and `cols`. Pass shared overrides such as `$grid-columns`, `$grid-gutter-width` and `$theme-colors` to both modules when using a customized Bootstrap build. The radius aliases `.rounded-xl` and `.rounded-xxl` are generated only if your radius map includes keys 4 and 5 respectively.

### Build and verify only the extensions

The extension has its own locked build dependencies and uses Dart Sass. Use Node.js 22 or 24 for this workflow. The root project's framework and documentation tools require Node.js 22.17 or newer.

```sh
npm ci --prefix build/custom-breakpoints
npm run css-custom
npm --prefix build/custom-breakpoints run lint
npm exec --prefix build/custom-breakpoints -- playwright install chromium
npm run test-custom
npm run test-custom-upstream
npm run test:pages
```

For local testing with an installed Chrome or Edge, set `PLAYWRIGHT_CHANNEL` to `chrome` or `msedge` instead of downloading Chromium. To run all three engines, install `chromium firefox webkit` with the Playwright command above and set `PLAYWRIGHT_BROWSERS` to `chromium firefox webkit`. CI runs Chromium on Node.js 22 and all three engines on Node.js 24.

`npm run css-custom` writes only the three extension stylesheets, their minified variants and source maps. The tests check that framework Sass, JavaScript, compiled files and maps stay byte-for-byte unchanged. Browser tests compare expanded and minified styles at 21 widths and in print. The selector checks reject overlay rules that target original markup without a new class, except for the three new breakpoint properties on `:root`.

`npm run test-custom-upstream` tests all three official 4.6.x releases using locked npm files, including the interactive example with both bundled and standalone JavaScript. `npm run test-custom-cdn` runs the same example against live jsDelivr URLs and requires internet access. Run `npm run release-sri` after changing a built asset. Commit the generated files and [integrity manifest](dist/integrity.json) together.

### Demo and GitHub Pages

Open [demo/index.html](demo/index.html) with internet access to compare the same HTML in two independent frames. Both load Bootstrap 4.6.2 from jsDelivr. Only the second frame loads the extension stylesheets. At 1600px, the sample grid fits 12 items into four columns and three rows. The original layout uses two columns and six rows. The demo measures container widths, row counts and list heights as the viewport changes. Its controls and scripts stay outside the library.

`npm run build:pages` stages the static demo, example, extension CSS, maps and license in `.cache/pages/`. `npm run test:pages` builds the site and checks its controls and relative paths under a project URL.

Select **GitHub Actions** under **Settings → Pages → Build and deployment → Source**. [Deploy examples](.github/workflows/pages.yml) runs on pushes to `main` and can also be started manually on `main`. It verifies the committed CSS and asset hashes, tests the staged demo in Chrome and publishes only `.cache/pages/` to the `github-pages` environment.

[Custom CSS](.github/workflows/custom-breakpoints.yml) runs the full compatibility tests independently. Pull requests and tags run the tests without deploying the demo.

### Verify the full release

Use Node.js 22.17+ or 24, npm 11 and Chrome or Chromium for the framework tests. The documentation validator needs Java. Its npm installer can provision a local runtime. The legacy jQuery 1.9.1 test cases load the library from jsDelivr.

```sh
npm ci
npm ci --prefix build/custom-breakpoints
npm exec --prefix build/custom-breakpoints -- playwright install chromium
npm run dist:release
npm test
npm --prefix build/custom-breakpoints run lint
npm run test-custom
npm run test-custom-upstream
npm run test:pages
npm run verify:release
npm pack --dry-run
```

`npm run dist` and `npm run dist:release` rebuild only the extensions and local SHA-384 manifest. Explicit framework maintenance commands (`dist:framework`, `css` and `js`) can change the bundled framework files. `npm test` runs the framework tests and validates the documentation, demo and example HTML. `verify:release` checks source maps, documentation assets, CDN hashes, minified browser behavior and compressed size limits.

The bundled framework was built locally. Use the integrity manifest for those exact bytes. Official CDN assets have their own integrity hashes for each version. The root package keeps the upstream name and version for the framework build. Distribute this fork using its Git tag and release assets.

## What's included

Within the download you'll find the following directories and files, logically grouping common assets and providing both compiled and minified variations.

<details><summary>Download contents</summary>

```text
bootstrap/
└── dist/
    ├── integrity.json
    ├── css/
    │   ├── bootstrap-custom-breakpoints.css
    │   ├── bootstrap-custom-breakpoints.css.map
    │   ├── bootstrap-custom-breakpoints.min.css
    │   ├── bootstrap-custom-breakpoints.min.css.map
    │   ├── bootstrap-custom-overlay.css
    │   ├── bootstrap-custom-overlay.css.map
    │   ├── bootstrap-custom-overlay.min.css
    │   ├── bootstrap-custom-overlay.min.css.map
    │   ├── bootstrap-custom-styles.css
    │   ├── bootstrap-custom-styles.css.map
    │   ├── bootstrap-custom-styles.min.css
    │   ├── bootstrap-custom-styles.min.css.map
    │   ├── bootstrap-grid.css
    │   ├── bootstrap-grid.css.map
    │   ├── bootstrap-grid.min.css
    │   ├── bootstrap-grid.min.css.map
    │   ├── bootstrap-reboot.css
    │   ├── bootstrap-reboot.css.map
    │   ├── bootstrap-reboot.min.css
    │   ├── bootstrap-reboot.min.css.map
    │   ├── bootstrap.css
    │   ├── bootstrap.css.map
    │   ├── bootstrap.min.css
    │   └── bootstrap.min.css.map
    └── js/
        ├── bootstrap.bundle.js
        ├── bootstrap.bundle.js.map
        ├── bootstrap.bundle.min.js
        ├── bootstrap.bundle.min.js.map
        ├── bootstrap.js
        ├── bootstrap.js.map
        ├── bootstrap.min.js
        └── bootstrap.min.js.map
```
</details>

We provide compiled CSS and JS (`bootstrap.*`), as well as compiled and minified CSS and JS (`bootstrap.min.*`). [Source maps](https://developers.google.com/web/tools/chrome-devtools/javascript/source-maps) (`bootstrap.*.map`) are available for use with certain browsers' developer tools. Bundled JS files (`bootstrap.bundle.js` and minified `bootstrap.bundle.min.js`) include [Popper](https://popper.js.org/), but not [jQuery](https://jquery.com/).


## Bugs and feature requests

Report extension issues in [bensitu/bootstrap-custom](https://github.com/bensitu/bootstrap-custom/issues). Include the loaded CSS order, browser, viewport width and a minimal example.


## Documentation

The bundled Hugo site documents the upstream Bootstrap 4.6 framework. This README and [the changelog](CHANGELOG.md) document the extension.

Documentation search is powered by [Algolia's DocSearch](https://community.algolia.com/docsearch/). Working on our search? Be sure to set `debug: true` in `site/assets/js/search.js`.

### Running documentation locally

1. Run `npm ci` and `npm ci --prefix build/custom-breakpoints` to install the locked dependencies, including Hugo.
2. Run `npm test` to test the bundled framework and validate the docs.
3. Run `npm start` to build the extensions, serve the documentation and watch for changes.
4. Open `http://localhost:9001/` in your browser, and voilà.

Learn more about using Hugo by reading its [documentation](https://gohugo.io/documentation/).

### Documentation for previous releases

You can find all our previous releases docs on <https://getbootstrap.com/docs/versions/>.

[Previous releases](https://github.com/twbs/bootstrap/releases) and their documentation are also available for download.


## Contributing

Please read through our [contributing guidelines](https://github.com/twbs/bootstrap/blob/v4-dev/.github/CONTRIBUTING.md). Included are directions for opening issues, coding standards, and notes on development.

Moreover, if your pull request contains JavaScript patches or features, you must include [relevant unit tests](https://github.com/twbs/bootstrap/tree/v4-dev/js/tests). All HTML and CSS should conform to the [Code Guide](https://github.com/mdo/code-guide), maintained by [Mark Otto](https://github.com/mdo).

Editor preferences are available in the [editor config](https://github.com/twbs/bootstrap/blob/v4-dev/.editorconfig) for easy use in common text editors. Read more and download plugins at <https://editorconfig.org/>.


## Community

Get updates on Bootstrap's development and chat with the project maintainers and community members.

- Follow [@getbootstrap on Twitter](https://twitter.com/getbootstrap).
- Read and subscribe to [The Official Bootstrap Blog](https://blog.getbootstrap.com/).
- Join [the official Slack room](https://bootstrap-slack.herokuapp.com/).
- Chat with fellow Bootstrappers in IRC. On the `irc.libera.chat` server, in the `#bootstrap` channel.
- Implementation help may be found at Stack Overflow (tagged [`bootstrap-4`](https://stackoverflow.com/questions/tagged/bootstrap-4)).
- Developers should use the keyword `bootstrap` on packages which modify or add to the functionality of Bootstrap when distributing through [npm](https://www.npmjs.com/browse/keyword/bootstrap) or similar delivery mechanisms for maximum discoverability.


## Versioning

Bootstrap Custom uses its own version in [the extension manifest](build/custom-breakpoints/package.json), Git tags and CSS banners. The root package version remains 4.6.2 for the original Bootstrap toolchain. See [release notes](CHANGELOG.md) for changes in this fork.

## Creators

**Mark Otto**

- <https://twitter.com/mdo>
- <https://github.com/mdo>

**Jacob Thornton**

- <https://twitter.com/fat>
- <https://github.com/fat>


## Thanks

<a href="https://www.browserstack.com/">
  <img src="https://live.browserstack.com/images/opensource/browserstack-logo.svg" alt="BrowserStack Logo" width="192" height="42">
</a>

Thanks to [BrowserStack](https://www.browserstack.com/) for providing the infrastructure that allows us to test in real browsers!


## Sponsors

Support this project by becoming a sponsor. Your logo will show up here with a link to your website. [[Become a sponsor](https://opencollective.com/bootstrap#sponsor)]

[![](https://opencollective.com/bootstrap/sponsor/0/avatar.svg)](https://opencollective.com/bootstrap/sponsor/0/website)
[![](https://opencollective.com/bootstrap/sponsor/1/avatar.svg)](https://opencollective.com/bootstrap/sponsor/1/website)
[![](https://opencollective.com/bootstrap/sponsor/2/avatar.svg)](https://opencollective.com/bootstrap/sponsor/2/website)
[![](https://opencollective.com/bootstrap/sponsor/3/avatar.svg)](https://opencollective.com/bootstrap/sponsor/3/website)
[![](https://opencollective.com/bootstrap/sponsor/4/avatar.svg)](https://opencollective.com/bootstrap/sponsor/4/website)
[![](https://opencollective.com/bootstrap/sponsor/5/avatar.svg)](https://opencollective.com/bootstrap/sponsor/5/website)
[![](https://opencollective.com/bootstrap/sponsor/6/avatar.svg)](https://opencollective.com/bootstrap/sponsor/6/website)
[![](https://opencollective.com/bootstrap/sponsor/7/avatar.svg)](https://opencollective.com/bootstrap/sponsor/7/website)
[![](https://opencollective.com/bootstrap/sponsor/8/avatar.svg)](https://opencollective.com/bootstrap/sponsor/8/website)
[![](https://opencollective.com/bootstrap/sponsor/9/avatar.svg)](https://opencollective.com/bootstrap/sponsor/9/website)


## Backers

Thank you to all our backers! 🙏 [[Become a backer](https://opencollective.com/bootstrap#backer)]

[![Backers](https://opencollective.com/bootstrap/backers.svg?width=890)](https://opencollective.com/bootstrap#backers)


## Copyright and license

Code and documentation copyright 2011-2022 the [Bootstrap Authors](https://github.com/twbs/bootstrap/graphs/contributors) and [Twitter, Inc.](https://twitter.com) Code released under the [MIT License](https://github.com/twbs/bootstrap/blob/main/LICENSE). Docs released under [Creative Commons](https://creativecommons.org/licenses/by/3.0/).
