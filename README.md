# Bootstrap Custom v1.2.0

Bootstrap Custom adds three large-screen breakpoints and responsive utilities to Bootstrap 4.6.x. Keep your existing Bootstrap CSS and JavaScript. With the overlay, you choose which containers can grow beyond 1140px.

[Download the overlay (ZIP)](https://github.com/bensitu/bootstrap-custom/releases/download/v1.2.0/bootstrap-custom-v1.2.0-overlay.zip) · [Compare layouts in the interactive demo](https://bensitu.github.io/bootstrap-custom/) · [Release notes](CHANGELOG.md)

## Quick start

Copy `dist/css/bootstrap-custom-overlay.min.css` from the ZIP to your site and load it **after** Bootstrap. If your page already loads Bootstrap from npm, a local file or a CDN, add only the second link.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css"
      integrity="sha384-xOolHFLEh07PJGoPkLv1IbcEPTNtaed2xpHsD9ESMhqIYd0nLMwNLD69Npy4HI+N" crossorigin="anonymous">
<link rel="stylesheet" href="dist/css/bootstrap-custom-overlay.min.css">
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

## Breakpoints and containers

| Breakpoint | Minimum viewport width | Container maximum width |
| --- | --- | --- |
| `xxl` | 1400px | 1320px |
| `xxxl` | 1600px | 1540px |
| `xxxxl` | 2000px | 1800px |

Below 1400px, `.container.container-xxl` follows Bootstrap's usual width limits. Used alone, `.container-xxl` stays fluid below 1400px. The new breakpoints apply to screens only. Their values are available as `--breakpoint-xxl`, `--breakpoint-xxxl` and `--breakpoint-xxxxl` on `:root`.

Choose **one** responsive stylesheet. Both provide the same grid, utilities and components, and both keep `.container-fluid` fluid.

| Stylesheet | When to use it |
| --- | --- |
| [bootstrap-custom-overlay.min.css](dist/css/bootstrap-custom-overlay.min.css) | Keep existing containers at their original widths. Add `.container-xxl` where you want a wider layout. |
| [bootstrap-custom-breakpoints.min.css](dist/css/bootstrap-custom-breakpoints.min.css) | Automatically widen `.container` and `.container-sm` through `.container-xl` from 1400px, as in earlier versions. This file is in the [full distribution (ZIP)](https://github.com/bensitu/bootstrap-custom/releases/download/v1.2.0/bootstrap-custom-v1.2.0-dist.zip). |

## Responsive utilities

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

The three large breakpoints also support Bootstrap's display, flex, float, text alignment, spacing, column order and offset classes. The grid keeps 12 columns and 30px gutters. You can use `col-xxl-4`, `col-xxl-auto`, `row-cols-{bp}-1` through `row-cols-{bp}-6` and the `row-{bp}` aliases.

### Optional borders and corners

For additional border widths and corner radii, copy [bootstrap-custom-styles.min.css](dist/css/bootstrap-custom-styles.min.css) from either ZIP and load it after your responsive stylesheet.

- Combine `.border` with `.border-1` through `.border-5` for widths of 1px through 5px.
- Use `.rounded-1` through `.rounded-5` for radii of 0.25rem, 0.375rem, 0.5rem, 1rem and 2rem. The aliases `.rounded-xl` and `.rounded-xxl` match `.rounded-4` and `.rounded-5`.

## Responsive components

| Example | Behavior |
| --- | --- |
| `navbar navbar-expand-xxl` | Expand at 1400px. Use the standard toggler and collapse markup. Both old and new containers work. |
| `table-responsive-xxxl` | Scroll horizontally below 1600px. Apply this class to a wrapper around the table. |
| `dropdown-menu dropdown-menu-xxl-right` | Align right from 1400px. Use `data-display="static"` on the toggle for [responsive alignment](https://getbootstrap.com/docs/4.6/components/dropdowns/#responsive-alignment). Both `left` and `right` are supported. |
| `list-group list-group-horizontal-xxxxl` | Switch from a column to a row at 2000px. |
| `modal-dialog modal-xxxl` | Follow the standard dialog limits, then grow to 1320px at 1400px and 1540px at 1600px. |

Each component supports `xxl`, `xxxl` and `xxxxl`. Each modal stops growing at its own container maximum.

The extension adds no JavaScript. For interactive components, keep Bootstrap 4's `data-toggle` and `data-target` attributes. Load jQuery before the Bootstrap bundle. If you use standalone Bootstrap JS, load Popper 1 between jQuery and Bootstrap. See the [complete jsDelivr example](examples/overlay.html).

## Sass integration

If your project uses Dart Sass, use the `scss` folder from the full distribution and load Bootstrap first. The third module adds the optional border and radius utilities.

```scss
@use "scss/bootstrap";
@use "scss/bootstrap-custom-overlay";
@use "scss/bootstrap-custom-styles";
```

- To change breakpoints, give `$custom-grid-breakpoints` and `$custom-container-max-widths` the same ordered keys. Use increasing lengths with units. Each container must fit within its breakpoint.
- Choose new names that differ from Bootstrap's existing breakpoints and the reserved suffixes `fluid`, `auto`, `print`, `first`, `last` and `cols`.
- Apply shared settings such as `$grid-columns`, `$grid-gutter-width` and `$theme-colors` to both Bootstrap and the overlay. Use `$custom-border-radii` in the styles module to customize numeric radii.

## Compatibility and support

Bootstrap Custom supports Bootstrap 4.6.0, 4.6.1 and 4.6.2. Bootstrap 4 has reached [end of life](https://getbootstrap.com/docs/4.6/end-of-life/). See the [Bootstrap 4.6 documentation](https://getbootstrap.com/docs/4.6/) for the original components and utilities.

[Report an extension issue](https://github.com/bensitu/bootstrap-custom/issues) with the stylesheet order, browser, viewport width and a minimal example.

## Copyright and license

Copyright 2011–2022 Twitter, Inc. and the [Bootstrap Authors](https://github.com/twbs/bootstrap/graphs/contributors). Code is available under the [MIT License](LICENSE) and documentation under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
