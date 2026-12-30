# Optional stylesheets for Bootstrap 4.6.x

For all extensions, load [bootstrap-custom.min.css](../dist/css/bootstrap-custom.min.css) after Bootstrap 4.6.x. The [standalone example](../examples/overlay.html) uses this bundle with Bootstrap from jsDelivr. It preserves existing container widths and includes all the modules below.

To load a subset, replace the bundle with individual files. If you use the [responsive overlay](../README.md#whats-included), load it before the selected modules. Keep your Bootstrap 4 scripts and data attributes.

```html
<link rel="stylesheet" href="dist/css/bootstrap-custom-utilities.min.css">
<link rel="stylesheet" href="dist/css/bootstrap-custom-containers.min.css">
<link rel="stylesheet" href="dist/css/bootstrap-custom-components.min.css">
```

These three modules apply to screens and leave the original print rules in place.

## Browser requirements

Choose stylesheets according to the features available in your target browsers. Bootstrap 4.6.x compatibility refers to the framework version. The extension has its own CSS requirements.

| Stylesheet | Browser features and fallback behavior |
| --- | --- |
| Overlay and breakpoints | The grid uses Flexbox and media queries. Combining responsive borders with `border-start` or `border-end` relies on `:is()`. |
| Styles | Border widths and corner radii use standard CSS properties. |
| Utilities | Mixed display and grid classes use `:where()`. Logical spacing, CSS Grid and flex gaps require the corresponding CSS features. Without line clamping, allow room for the full text. |
| Containers | Layout changes require inline-size container queries. Grids and stacks default to one column. |
| Buttons and loading indicators | Button sizes and placeholder backgrounds use `:where()`. |
| Forms and tables | Floating textarea sizing and several table styles use `:is()`. Sticky cells use `position: sticky` for placement and `:where()` for default backgrounds. Column highlighting requires `:has()`. |
| Helpers | Focusable skip links use `:focus-within` to stay visible while a child has focus. |

Test custom theme colors and any overlapping classes in the parts of your application that use these styles.

## Container queries

Use `bootstrap-custom-containers.min.css` when a widget appears in panels of different widths. Put `bc-container` on a parent whose width is set by the surrounding layout. The grid or stack inside uses the content width of its nearest `bc-container` ancestor.

```html
<div class="bc-container" style="--bc-gap: .75rem">
  <div class="bc-grid bc-cols-sm-2 bc-cols-md-3">
    <div>Open orders</div>
    <div>Packed orders</div>
    <div>Sent orders</div>
  </div>
  <form class="bc-stack bc-row-md mt-3">
    <select class="custom-select" aria-label="Order status">
      <option>All orders</option>
      <option>Open</option>
    </select>
    <button type="reset" class="btn btn-dark flex-shrink-0 w-100 bc-w-md-auto">Reset</button>
  </form>
</div>
```

The [card grid](https://bensitu.github.io/bootstrap-custom/#cards) starts with one column, switches to two at 24rem and three at 36rem. The [filter](https://bensitu.github.io/bootstrap-custom/#filters) moves its button beside the select at 36rem. Browsers without container queries keep the single-column layout.

| Class | Behavior |
| --- | --- |
| `bc-grid bc-cols-{tier}-{n}` | Use 1 through 6 equal columns. |
| `bc-stack bc-row-{tier}`, `bc-stack bc-column-{tier}` | Start vertically and switch direction at a chosen width. |
| `bc-w-{tier}-auto`, `bc-w-{tier}-100` | Switch between intrinsic and full width. Combine with a base width such as `w-100`. |

Container tiers are `sm` (24rem), `md` (36rem) and `lg` (48rem). These thresholds are independent of Bootstrap's viewport breakpoints. The default gap is 1rem. In Sass, configure the module with positive, increasing rem values.

```scss
@use "scss/bootstrap-custom-containers" with (
  $bc-container-breakpoints: (sm: 20rem, md: 32rem, lg: 44rem)
);
```

## Layout and utilities

Use the base class at all widths. For a responsive class, insert `sm`, `md`, `lg`, `xl`, `xxl`, `xxxl` or `xxxxl` at `{bp}`. For example, `gap-2 gap-md-3` changes the spacing from 0.5rem to 1rem at 768px.

### Rows and stacks

Use `g-*`, `gx-*` and `gy-*` on `.row`. These gutter classes require the base `.row` class, even when using a responsive row alias. The row adjusts its negative margins and child spacing so two half-width columns still fit. Keep Bootstrap's native spacing for `.form-row`. Use `gx-*` or `gy-*` to change one axis. Bootstrap 4's `no-gutters` keeps horizontal gutters at zero.

```html
<div class="row g-2 g-lg-4">
  <div class="col-6"><div class="border p-3">First half</div></div>
  <div class="col-6"><div class="border p-3">Second half</div></div>
</div>
```

For flex and CSS Grid layouts, use native `gap`. In browsers without flex gap support, stacks still align their children but need margins for spacing.

```html
<div class="hstack gap-2">
  <button class="btn btn-primary" type="button">Save</button>
  <div class="vr" aria-hidden="true"></div>
  <button class="btn btn-light" type="button">Cancel</button>
</div>
```

| Purpose | Classes |
| --- | --- |
| Spacing | `gap-{bp}-2`, `row-gap-{bp}-2`, `column-gap-{bp}-2`, `g-{bp}-2`, `gx-{bp}-2`, `gy-{bp}-2`. Each accepts 0 through 5. |
| Layout | `d-{bp}-grid`, `d-{bp}-inline-grid`, `row-cols-{bp}-auto`, `justify-content-{bp}-evenly`, `hstack`, `vstack`, `vr` |
| Logical sides | `ms-{bp}-2`, `me-{bp}-auto`, `ps-{bp}-2`, `pe-{bp}-2`, `text-{bp}-start`, `text-{bp}-end`, `float-{bp}-start`, `float-{bp}-end`, `border-start`, `border-end`, `border-start-0`, `border-end-0` |
| Position | Pair `position-absolute` or `position-fixed` with `top-{bp}-0`, `bottom-{bp}-0`, `start-{bp}-0`, `end-{bp}-0`, `left-{bp}-0` or `right-{bp}-0`. Each accepts 0, 50 or 100. |
| Alignment and layers | `translate-middle`, `translate-middle-x`, `translate-middle-y`, `sticky-{bp}-top`, `sticky-{bp}-bottom`, `z-n1`, `z-0` through `z-3` |
| Overflow | `overflow-visible`, `overflow-scroll`, `overflow-x-{bp}-auto`, `overflow-y-{bp}-hidden`. Both axes accept auto, hidden, scroll and visible. |
| Media | `object-fit-{bp}-cover` also accepts contain, fill, scale and none. `object-position-{bp}-center` also accepts top, bottom, left and right. |
| Interaction | `pe-none`, `pe-auto`, `cursor-pointer`, `cursor-grab`, `cursor-grabbing`, `cursor-move`, `cursor-wait`, `cursor-help`, `cursor-text`, `cursor-not-allowed`, `cursor-default`, `cursor-auto` |
| Typography | `fw-{bp}-medium` also accepts lighter, light, normal, semibold, bold and bolder. Use `fst-italic`, `fst-normal`, `font-monospace`, `lh-1`, `lh-sm`, `lh-base` and `lh-lg`. |
| Text | `text-decoration-underline`, `text-decoration-line-through`, `text-clamp-2` through `text-clamp-4`, `white-space-pre-wrap`, `word-break-all`, `word-break-keep-all`, `overflow-wrap-anywhere` |
| Opacity | `opacity-0`, `opacity-25`, `opacity-50`, `opacity-75`, `opacity-100`. Pair a Bootstrap text color such as `text-primary` with `text-opacity-25` through `text-opacity-100` for text alone. |
| Shadows | `shadow-xs`, `shadow-md`, `shadow-xl`, `shadow-xxl`, `shadow-inner`, `shadow-hover` |

Logical sides follow the element's writing direction. Use one spacing convention per axis across breakpoints. For example, use `ms-2 ms-md-3` for the start margin or `ml-2 ml-md-3` for the left margin. Mixing `ms-2` with `ml-md-3` or `mx-md-4` can leave the smaller margin in effect because the extension loads last.

Logical floats fall back to left and right in browsers without `float: inline-start`. For RTL layouts, use browsers with logical float support. Logical offsets and sticky columns require `inset-inline-start` and `inset-inline-end`. For fixed physical offsets, use `left-*` or `right-*`.

Use native `disabled` on disabled buttons. Pointer events alone do not block keyboard activation.

### Media ratios

The immediate child fills the wrapper. Choose `1x1`, `4x3`, `16x9`, `21x9`, `3x2`, `2x3`, `3x4` or `9x16`. Set `--bs-aspect-ratio` to a percentage for a custom height relative to the width.

```html
<div class="ratio ratio-16x9">
  <img class="object-fit-cover" src="coast.jpg" alt="Rocky coastline">
</div>
```

## Components

Use `bootstrap-custom-components.min.css` for all component styles or load individual files from `dist/css/`. Each file has a matching Sass module in `scss/`, for example `@use "scss/bootstrap-custom-tables";`. Avoid loading the same rules twice.

| Stylesheet | Includes |
| --- | --- |
| `bootstrap-custom-dialogs.min.css` | Fullscreen dialogs and responsive variants |
| `bootstrap-custom-forms.min.css` | Floating labels |
| `bootstrap-custom-accordion.min.css` | Accordion controls and panels |
| `bootstrap-custom-buttons.min.css` | Extra button and button group sizes |
| `bootstrap-custom-helpers.min.css` | Numbered lists, toast containers, visually hidden text, skip links and focus rings |
| `bootstrap-custom-tables.min.css` | Sticky cells, table sizing, borders and highlights |
| `bootstrap-custom-loading.min.css` | Placeholders, skeletons and loading animations |

### Using a theme

If your theme already defines classes such as `.btn-xs`, omit the buttons stylesheet to keep the theme's sizing. When using the complete bundle or the components stylesheet, add `bc-preserve-buttons` to a button, group or surrounding section. This excludes that area from the extension's extra size rules. Button size selectors use `:where()`.

Sticky cells and accordion controls use paired foreground and background colors. For a dark panel, set both colors together and use opaque backgrounds so scrolling text stays hidden behind sticky cells. Scope the properties to the panel you want to change.

```css
.order-panel {
  --bc-table-color: #f8f9fa;
  --bc-table-surface: #212529;
  --bc-table-striped-bg: #293037;
  --bc-table-hover-bg: #343a40;
  --bc-accordion-color: #f8f9fa;
  --bc-accordion-bg: #212529;
  --bc-accordion-active-color: #fff;
  --bc-accordion-active-bg: #343a40;
  --bc-accordion-border: #6c757d;
  --bc-focus-color: #80bdff;
}
```

Set `--bc-floating-color` to a label text color that contrasts with the input background. The focus color applies to accordion buttons and `.focus-ring`.

### Dialogs and floating labels

Add `modal-fullscreen` to `modal-dialog` for all widths. The responsive variant `modal-fullscreen-{bp}-down` applies **below** the named breakpoint. A dialog with `modal-lg modal-fullscreen-md-down` returns to its usual size at 768px. Bootstrap 4 still handles opening, Escape and dismissal. A form directly inside `.modal-content` can wrap `.modal-body` and `.modal-footer`. Long content scrolls inside the body while the submit button stays visible.

Place the input before its associated label and supply a placeholder, even if it contains only a space. Set `rows` on `textarea.form-control` to reserve more space. A `select.custom-select` keeps its label raised and a multiple select retains its natural height.

```html
<div class="form-floating">
  <input id="contact" class="form-control" type="email" placeholder=" " aria-describedby="contact-hint">
  <label for="contact">Email address</label>
</div>
<small id="contact-hint">Use your work address.</small>
```

### Accordion and notifications

Use a button with `accordion-button` inside an `accordion-header` heading. Wrap each heading and its collapse panel in `accordion-item`. Put `accordion-body` inside the collapsing element. Add `accordion-flush` to the outer accordion to remove its outside borders.

Follow the [working example](../examples/overlay.html) for matching IDs, `aria-expanded`, `aria-controls`, `data-toggle="collapse"`, `data-target` and `data-parent`. Use Bootstrap 4's Collapse plugin. An existing card accordion keeps its appearance.

Use `toast-container` inside a positioned parent to group Bootstrap 4 toasts. For placement with `top-0 end-0`, load the [Utilities module](#layout-and-utilities) alongside Helpers or Components, or use the complete bundle. Put the live region in the page before showing a notification. Bootstrap 4's Toast plugin still controls visibility.

### Tables, lists and buttons

Use a scrollable wrapper with a bounded height. Put sticky classes on the table. Use a single header row and a single footer row so their cells share an offset.

```html
<div class="table-responsive" style="max-height: 20rem" tabindex="0" role="region" aria-label="Inventory">
  <table class="table table-striped table-sticky-header table-sticky-first-column">
    <thead><tr><th scope="col">Item</th><th scope="col">Quantity</th></tr></thead>
    <tbody><tr><th scope="row">Desk</th><td>12</td></tr></tbody>
  </table>
</div>
```

- Use `table-sticky-footer` and `table-sticky-last-column` for totals and actions. Sticky positioning follows the nearest scrolling ancestor. A dropdown can overlap adjacent cells, but its scrollable wrapper can still clip the menu.
- Choose `table-xs` or `table-lg` for spacing. Use `table-fixed`, `table-nowrap`, `table-striped-columns`, `table-bordered-horizontal` and `table-bordered-vertical` on the table. Add `table-group-divider` to a row group or `caption-top` to the table or caption.
- In browsers supporting `:has()`, `table-hover-column` highlights the focused or hovered column for the first 12 cell positions. Use a regular grid without spanning cells.
- Use `list-group list-group-numbered` on an ordered list with `list-group-item` children. The counter starts at one. Use native list numbering for `start`, `reversed` or per-item `value` attributes.
- Apply `btn-xs` or `btn-xl` alongside `btn`. Use `btn-group-xs` or `btn-group-xl` with `btn-group` to size a group.

### Loading and keyboard focus

```html
<div role="status">
  <span class="visually-hidden">Loading results</span>
  <div class="placeholder-glow" aria-hidden="true">
    <span class="skeleton skeleton-text"></span>
    <span class="placeholder col-6"></span>
  </div>
</div>
```

For a button placeholder, use a disabled button with a variant such as `btn btn-primary placeholder`. Check for existing `.placeholder` or `.skeleton` styles in your theme before loading this module.

Use `placeholder-xs`, `placeholder-sm` or `placeholder-lg` with `placeholder`. Pair `skeleton` with `skeleton-circle`, `skeleton-image`, `skeleton-card`, `skeleton-button` or `skeleton-text`. The optional `placeholder-glow` and `placeholder-wave` effects respect reduced motion preferences.

Use `focus-ring` on a focusable element and `visually-hidden-focusable` on a skip link. Keep meaningful text accessible and hide decorative placeholders with `aria-hidden="true"`.

## Sass utilities

Pass a map to the utilities module to add, replace or disable a family. Use a unique class prefix to avoid overriding styles in your application. The module accepts a CSS property or list of properties, an optional class prefix, a list or map of values and an optional responsive flag.

```scss
@use "scss/bootstrap-custom-utilities" with (
  $enable-custom-gutters: false,
  $custom-utilities: (
    "cursor": false,
    "measure": (
      property: max-width,
      class: measure,
      responsive: true,
      values: (narrow: 40ch, wide: 70ch)
    )
  )
);
```

This produces `measure-narrow` and variants such as `measure-md-wide`.

Use the same `$custom-grid-breakpoints` map for your chosen breakpoint module, Utilities and Components (or standalone Dialogs). Only Overlay and Breakpoints need matching `$custom-container-max-widths`.

## Deploying the example

The example pins jQuery Slim 3.5.1 and the Bootstrap 4.6.2 bundle to reproduce the tested combination. For an existing site, keep one copy of each required script. When changing CDN versions, update the integrity hashes to match the files you serve.

For sites with a Content Security Policy, allow the stylesheet and script origins used by your page. The example loads local styles and images, Bootstrap and jQuery from `https://cdn.jsdelivr.net`, and embedded SVG images from Bootstrap CSS. Test your policy with the [report-only response header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy-Report-Only) before enforcing it.
