<p align="center">
  <a href="https://bensitu.github.io/bootstrap-custom/">
    <img src="demo/logo.svg" alt="Bootstrap Custom demo" width="72" height="72">
  </a>
</p>

<h1 align="center">Bootstrap Custom</h1>

<p align="center">
  Independent CSS extensions for Bootstrap 4.6.x, including extra breakpoints, container queries, responsive utilities and optional component styles.
  <br>
  <a href="https://bensitu.github.io/bootstrap-custom/"><strong>Compare layouts, utilities and components »</strong></a>
  <br>
  <br>
  <a href="https://github.com/bensitu/bootstrap-custom/releases/latest">Latest release</a>
  ·
  <a href="CHANGELOG.md">Changelog</a>
  ·
  <a href="https://github.com/bensitu/bootstrap-custom/issues">Issues</a>
</p>


## Table of contents

- [Quick start](#quick-start)
- [What's included](#whats-included)
  - [Optional stylesheets](#optional-stylesheets)
  - [Breakpoints and containers](#breakpoints-and-containers)
  - [Responsive utilities](#responsive-utilities)
  - [Responsive component breakpoints](#responsive-component-breakpoints)
- [Sass integration](#sass-integration)
- [Compatibility and support](#compatibility-and-support)
- [Copyright and license](#copyright-and-license)


## Quick start

Choose a ZIP under **Assets** in the [latest release](https://github.com/bensitu/bootstrap-custom/releases/latest).

- **Overlay** (`*-overlay.zip`) includes the complete CSS bundle, the individual overlay and optional stylesheets, their source maps and the standalone example.
- **Full distribution** (`*-dist.zip`) adds the automatic container expansion stylesheet (`bootstrap-custom-breakpoints`), Sass sources, the comparison demo, documentation and `dist/integrity.json`. The hashes also cover the stylesheets in the matching overlay ZIP.

Both ZIPs require Bootstrap 4.6.x. Starting with 1.4.1, neither ZIP includes compiled Bootstrap CSS or JavaScript.

For all extensions, copy [bootstrap-custom.min.css](dist/css/bootstrap-custom.min.css) to your site and load it **after** Bootstrap. If you already use Bootstrap from npm, a local file or a CDN, keep your existing CSS and JavaScript and add only the second link.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css"
      integrity="sha384-xOolHFLEh07PJGoPkLv1IbcEPTNtaed2xpHsD9ESMhqIYd0nLMwNLD69Npy4HI+N" crossorigin="anonymous">
<link rel="stylesheet" href="dist/css/bootstrap-custom.min.css">
```

Add `container-xxl` alongside `container` to widen a section on large screens. This example shows one column on small screens, two from 768px, three from 1400px and four from 1600px.

```html
<div class="container container-xxl">
  <div class="row row-cols-1 row-cols-md-2 row-cols-xxl-3 row-cols-xxxl-4">
    <div class="col">Overview</div>
    <div class="col">Orders</div>
    <div class="col">Revenue</div>
    <div class="col">Returns</div>
  </div>
</div>
```


## What's included

The complete bundle is available as [bootstrap-custom.css](dist/css/bootstrap-custom.css) and [bootstrap-custom.min.css](dist/css/bootstrap-custom.min.css). It combines the overlay, border and radius styles, utilities, components and container queries. Existing Bootstrap containers keep their original widths.

**Choose the bundle or individual modules.** If you use the bundle, skip the other extension stylesheets. For a modular setup, choose one of these files for extra breakpoints. Both keep `.container-fluid` fluid.

| Stylesheet | Container behavior |
| --- | --- |
| [bootstrap-custom-overlay.min.css](dist/css/bootstrap-custom-overlay.min.css) | Existing containers keep their original widths. Add `.container-xxl` where you want a wider layout. |
| [bootstrap-custom-breakpoints.min.css](dist/css/bootstrap-custom-breakpoints.min.css) | From 1400px, `.container` and `.container-sm` through `.container-xl` expand automatically, as in earlier versions. |

### Optional stylesheets

Both ZIPs include the following modules. Load the ones you need after Bootstrap 4.6.x and any selected breakpoint stylesheet. No additional JavaScript is required.

| Stylesheet | Examples |
| --- | --- |
| [bootstrap-custom-styles.min.css](dist/css/bootstrap-custom-styles.min.css) | Add border widths and corner radii with `border-2` and `rounded-3`. |
| [bootstrap-custom-containers.min.css](dist/css/bootstrap-custom-containers.min.css) | Let [order cards](https://bensitu.github.io/bootstrap-custom/#cards) and [filters](https://bensitu.github.io/bootstrap-custom/#filters) respond to the width of a sidebar or main panel. |
| [bootstrap-custom-utilities.min.css](dist/css/bootstrap-custom-utilities.min.css) | Use `row g-3` for [grid gutters](https://bensitu.github.io/bootstrap-custom/#gutters), `hstack gap-2` for [horizontal stacks](https://bensitu.github.io/bootstrap-custom/#stacks) or `ratio ratio-16x9` for media. |
| [bootstrap-custom-components.min.css](dist/css/bootstrap-custom-components.min.css) | Use `modal-fullscreen-md-down` for small screens, `form-floating` for [floating labels](https://bensitu.github.io/bootstrap-custom/#labels) or `table-sticky-header` for [scrolling tables](https://bensitu.github.io/bootstrap-custom/#table). |

**Need only one component?** Load its [individual stylesheet](docs/extensions.md#components). For example, [bootstrap-custom-tables.min.css](dist/css/bootstrap-custom-tables.min.css) adds sticky cells while leaving your theme's button sizes intact.

See the [class reference and examples](docs/extensions.md) or [try the overlay example](https://bensitu.github.io/bootstrap-custom/examples/overlay.html).
To run the example locally, extract either ZIP and open [examples/overlay.html](examples/overlay.html) in a browser. No build or local server is needed. Bootstrap and jQuery load from jsDelivr, so an internet connection is required.

### Breakpoints and containers

| Breakpoint | Minimum viewport width | Container maximum width |
| --- | --- | --- |
| `xxl` | 1400px | 1320px |
| `xxxl` | 1600px | 1540px |
| `xxxxl` | 2000px | 1800px |

Below 1400px, `.container.container-xxl` follows Bootstrap's usual width limits. Used alone, `.container-xxl` stays fluid below 1400px. At 1500px, the overlay limits `.container-xxl` to 1320px while `.container-xxxl` alone stays fluid until 1600px. The new breakpoints apply to screens only. Their values are available as `--breakpoint-xxl`, `--breakpoint-xxxl` and `--breakpoint-xxxxl` on `:root`.

### Responsive utilities

The complete bundle and both breakpoint stylesheets (Overlay and Breakpoints) include the classes below. For responsive gaps, gutters and logical spacing, see the [Utilities module](docs/extensions.md#layout-and-utilities).

Replace `{bp}` with `sm` (576px), `md` (768px), `lg` (992px), `xl` (1200px), `xxl`, `xxxl` or `xxxxl`. Omit the breakpoint for the base style. For example, this panel uses the full width by default, 75% from 768px, 50% from 1200px and 25% from 1400px.

```html
<div class="w-100 w-md-75 w-xl-50 w-xxl-25 border-bottom border-bottom-lg-0">
  <h2 class="fs-5 fs-md-3 fs-xxl-2">Reports</h2>
</div>
```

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

The three large breakpoints also support Bootstrap's display, flex, float, text alignment, spacing, column order and offset classes. The grid keeps 12 columns and 30px gutters. You can use `col-xxl-4`, `col-xxl-auto` and `row-cols-{bp}-1` through `row-cols-{bp}-6`. The row aliases are `row-xxl`, `row-xxxl` and `row-xxxxl`.

#### Optional borders and corners

Border widths and corner radii are included in the complete bundle and available separately in `bootstrap-custom-styles.min.css`.

- Combine `.border` with `.border-1` through `.border-5` for widths of 1px through 5px.
- Use `.rounded-1` through `.rounded-5` for radii of 0.25rem, 0.375rem, 0.5rem, 1rem and 2rem. The aliases `.rounded-xl` and `.rounded-xxl` match `.rounded-4` and `.rounded-5`.

### Responsive component breakpoints

The complete bundle, Overlay and Breakpoints extend these Bootstrap components to `xxl`, `xxxl` and `xxxxl`.

| Example | Behavior |
| --- | --- |
| `navbar navbar-expand-xxl` | Expand at 1400px. Use the standard toggler and collapse markup. Both old and new containers work. |
| `table-responsive-xxxl` | Scroll horizontally below 1600px. Apply this class to a wrapper around the table. |
| `dropdown-menu dropdown-menu-xxl-right` | Align right from 1400px. Use `data-display="static"` on the toggle for [responsive alignment](https://getbootstrap.com/docs/4.6/components/dropdowns/#responsive-alignment). Both `left` and `right` are supported. |
| `list-group list-group-horizontal-xxxxl` | Switch from a column to a row at 2000px. |
| `modal-dialog modal-xxxl` | Follow the standard dialog limits, then grow to 1320px at 1400px and 1540px at 1600px. |

Each modal stops growing at its own container maximum. For fullscreen dialogs such as `modal-fullscreen-md-down`, use the complete bundle or add the [Dialogs or Components stylesheet](docs/extensions.md#dialogs-and-floating-labels).

The extension adds no JavaScript. For interactive components, keep Bootstrap 4's `data-toggle` and `data-target` attributes. Load jQuery before the Bootstrap bundle. If you use standalone Bootstrap JS, load Popper 1 between jQuery and Bootstrap. See the [complete jsDelivr example](examples/overlay.html).


## Sass integration

Use the `scss` folder from the full distribution with Dart Sass. The build uses Dart Sass 1.105.1 and depends on support for Bootstrap 4's legacy `@import` statements. Keep your existing Bootstrap import and load the complete bundle once.

```scss
@use "scss/bootstrap";
@use "scss/bootstrap-custom";
```

For custom settings or a smaller build, replace the second line with the individual modules you need. The bundle uses this order.

```scss
@use "scss/bootstrap-custom-overlay";
@use "scss/bootstrap-custom-styles";
@use "scss/bootstrap-custom-utilities";
@use "scss/bootstrap-custom-components";
@use "scss/bootstrap-custom-containers";
```

- To change breakpoints, give `$custom-grid-breakpoints` and `$custom-container-max-widths` the same ordered keys. Use increasing lengths in units compatible with the Bootstrap grid (px by default). Each container must fit within its breakpoint.
- Choose new names that differ from Bootstrap's existing breakpoints and the reserved suffixes `fluid`, `auto`, `print`, `first`, `last` and `cols`.
- Apply shared settings such as `$grid-columns`, `$grid-gutter-width` and `$theme-colors` to both Bootstrap and the overlay. Use `$custom-border-radii` in the styles module to customize numeric radii.


## Compatibility and support

**Upgrading from a previous full ZIP?** If your site uses that ZIP's Bootstrap files, such as `dist/css/bootstrap.min.css` or `dist/js/bootstrap.bundle.min.js`, switch those references to your own Bootstrap 4.6.x installation or the official CDN files before replacing the directory. This also applies to the standalone grid and reboot stylesheets. Load Bootstrap Custom after Bootstrap.

If you already load Bootstrap from jsDelivr, keep its URLs and `integrity` attributes. When switching providers, use the hashes for the exact files you load. [`dist/integrity.json`](dist/integrity.json) contains SHA-384 hashes for the extension stylesheets only.

Bootstrap Custom supports Bootstrap 4.6.0, 4.6.1 and 4.6.2. Bootstrap 4 has reached [end of life](https://getbootstrap.com/docs/4.6/end-of-life/). See the [Bootstrap 4.6 documentation](https://getbootstrap.com/docs/4.6/) for the original components and utilities.

The extension targets modern browsers. Internet Explorer and early browsers supported by Bootstrap 4 do not support all extension features. Mixed grid and display utilities use `:where()`. Panel layouts use container queries and fall back to a single column. See [browser requirements](docs/extensions.md#browser-requirements) before choosing modules.

[Report an extension issue](https://github.com/bensitu/bootstrap-custom/issues) with the stylesheet order, browser, viewport width and a minimal example.
For suspected vulnerabilities, follow the [security policy](https://github.com/bensitu/bootstrap-custom/security/policy).


## Copyright and license

Bootstrap Custom is an independent project. The full distribution includes Bootstrap 4.6.2 Sass sources, copyright 2011–2022 Twitter, Inc. and the [Bootstrap Authors](https://github.com/twbs/bootstrap/graphs/contributors). Code is available under the [MIT License](LICENSE) and documentation under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
