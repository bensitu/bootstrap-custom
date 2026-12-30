# Changelog

All notable changes to Bootstrap Custom are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and version numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Bootstrap Custom is versioned independently of Bootstrap 4.6.x.

## [1.4.2] - 2026-12-29

### Added

- Added `bootstrap-custom.css`, `bootstrap-custom.min.css` and a matching Sass entry point. The bundle combines the overlay, border and radius styles, utilities, components and container queries while preserving existing Bootstrap container widths.

### Changed

- Both ZIPs include the complete bundle alongside the existing modules. The standalone example now loads the bundle.
- Separated browser prefix targets for the extension stylesheets from the original Bootstrap plugin build.
- Moved third-party theme checks to a manual workflow. Button sizing, table styling and contrast remain covered with local styles.
- Clarified browser requirements and the contents of each download.

### Fixed

- Kept submit buttons reachable in fullscreen dialogs with a form wrapping the scrollable body and footer.
- Preserved textarea rows and multiple select heights in floating forms. Hidden toasts no longer block clicks.
- Preserved contextual table colors and kept dropdowns above neighboring sticky cells.
- Restored responsive border overrides on logical sides, added physical fallbacks for logical floats and preserved button placeholder colors.
- Added clearer errors for incompatible Sass breakpoint and container units.
- Added the standard line clamp declaration alongside the prefixed rules for two, three and four lines.
- Improved diagnostics for missing or unlisted assets in the demo and standalone example on GitHub Pages.

## [1.4.1] - 2026-12-26

### Changed

- The full ZIP now contains extension CSS, source maps and extension hashes in `dist/`. The Sass sources and standalone example remain available. The overlay ZIP keeps its existing stylesheet paths.
- Aligned the example with the comparison demo and added a link back to the demo. The original and extended containers retain their own widths.

### Removed

- Removed the locally built Bootstrap CSS, grid, reboot, JavaScript bundles and their source maps from `dist/` and the full ZIP. Sites using these files should switch to Bootstrap 4.6.x from npm, a local installation or a CDN before upgrading. Use the integrity hashes for the selected files.

## [1.4.0] - 2026-12-22

### Added

- Added container queries for card grids, flex direction and control widths. Each panel responds to its own available space.
- Added separate stylesheets for dialogs, forms, accordions, buttons, helpers, tables and loading indicators. The existing components bundle remains available.
- Added CSS custom properties for sticky cells, accordion controls, floating labels and focus rings. Use `.bc-preserve-buttons` to keep button sizes supplied by a host theme.
- Added interactive order cards and filters to the [comparison demo](https://bensitu.github.io/bootstrap-custom/#cards).
- Added a shared Bootstrap Custom logo to the README, demo header and browser tab.

### Changed

- Updated the project description and reporting policies to direct extension issues to Bootstrap Custom.
- Added integrity checks to the demo and example. Release checks validate the distributed files and the staged GitHub Pages site.

### Removed

- Removed the inherited Bootstrap documentation site, its advertising and analytics integrations, and obsolete packaging scripts. Both distribution ZIPs remain available.

### Fixed

- Paired foreground and background colors on sticky cells and accordion controls to keep text readable with dark themes.
- Made release ZIPs reproducible across build time zones.

## [1.3.0] - 2026-12-15

### Added

- Added an optional utilities stylesheet and a configurable Sass utility generator. New classes cover responsive gaps, grid gutters, stacks, alignment, logical spacing, positioning, ratios, media sizing, overflow, opacity, cursors, typography, stacking order and shadows.
- Added an independent component stylesheet with responsive fullscreen dialogs, floating labels, loading placeholders and skeletons, accordion controls, extra button sizes, sticky table cells, table utilities, numbered lists and toast containers.
- Added focus rings, visually hidden labels and focusable skip links. Loading animations respect reduced motion preferences.
- Added side-by-side [demo comparisons](https://github.com/bensitu/bootstrap-custom/blob/v1.3.0/demo/index.html) for responsive gutters, horizontal stacks, floating labels and sticky table headers. Each example identifies its stylesheet and includes reusable HTML.

## [1.2.0] - 2026-12-12

### Added

- Added [bootstrap-custom-overlay.min.css](https://github.com/bensitu/bootstrap-custom/blob/v1.2.0/dist/css/bootstrap-custom-overlay.min.css) for unmodified Bootstrap 4.6.x installations. Existing container widths stay intact. Add `.container-xxl` alongside `.container` to opt into wider layouts.
- Added a [side-by-side layout comparison](https://github.com/bensitu/bootstrap-custom/blob/v1.2.0/demo/index.html), a GitHub Actions workflow for Pages deployment and a [jsDelivr example](https://github.com/bensitu/bootstrap-custom/blob/v1.2.0/examples/overlay.html) with the standard Bootstrap plugins.
- Extended responsive sizing, viewport units, positioning, borders, visibility, font weight and text wrapping to `sm` through `xl`. These utilities now cover all seven responsive tiers through `xxxxl`.
- Added font sizes `.fs-1` through `.fs-6` and their responsive variants, zero widths and heights, and minimum and maximum sizing utilities.
- Added navbar expansion, responsive tables, dropdown alignment, horizontal list groups and modal sizes for `xxl`, `xxxl` and `xxxxl`.
- Exposed `--breakpoint-xxl`, `--breakpoint-xxxl` and `--breakpoint-xxxxl` on `:root` for screen layouts.
- Added release verification and browser tests for Bootstrap 4.6.0, 4.6.1 and 4.6.2 across Chromium, Firefox and WebKit, including bundled and standalone scripts from jsDelivr.

### Changed

- Limited `npm run dist` and `npm run dist:release` to extension assets and the local integrity manifest. The separate `npm run dist:framework` command rebuilt the bundled framework.
- Rebuilt the bundled Bootstrap 4.6.2 CSS, JavaScript, plugins and source maps and updated their [SHA-384 hashes](https://github.com/bensitu/bootstrap-custom/blob/v1.2.0/dist/integrity.json). Official CDN files retained their own hashes.
- Switched the framework build from Node Sass to Dart Sass and separated framework and extension CSS output.
- Isolated extension Sass settings from Bootstrap defaults. Use `$custom-border-radii` for numeric radii and matching ordered keys for custom breakpoint and container maps. See the [Sass integration guide](https://github.com/bensitu/bootstrap-custom/blob/v1.2.0/README.md#sass-integration).

### Fixed

- Kept mixed columns such as `col-md-auto col-xxl-6` at their content width until the larger breakpoint becomes active.
- Preserved zero gutters on responsive rows and corrected flex layout and padding for large containers in existing navbars.
- Preserved explicit theme colors on responsive borders and cleared clipping when a later text utility replaces truncation.
- Prevented Sass placeholder conflicts, invalid breakpoint rules and empty radius aliases in customized builds.
- Corrected source map paths and stale embedded sources, local asset integrity attributes, heading levels and ARIA associations.

### Security

- Updated the HTML validator and scoped dependency overrides for archive detection, file watching and lint caches.

## [1.1.0] - 2026-10-15

### Added

- Added `row-cols` utilities for one to six columns, `order` utilities from 0 to 12 plus `first` and `last`, and Flexbox fill, grow and shrink utilities at all three large breakpoints.
- Made `$custom-grid-breakpoints`, `$custom-container-max-widths` and `$border-widths` configurable in Sass.
- Added an isolated Dart Sass build, `npm run css-custom`, `npm run test-custom` and CI checks for browser behavior and generated files.

### Changed

- Limited the breakpoint stylesheet to screen media and stopped regenerating Bootstrap's original container rules below `xxl`. Bootstrap's print utilities now retain control when printing.

### Fixed

- Restored equal-width behavior for classes such as `.col-xxl` while keeping `.col-xxl-auto` content-sized. Large-screen columns now stack below their breakpoint unless another column class applies.
- Corrected the compiled radii of `.rounded-1`, `.rounded-2` and `.rounded-3` from 0.2rem, 0.25rem and 0.3rem to 0.25rem, 0.375rem and 0.5rem respectively.

## [1.0.0] - 2024-09-04

### Added

- Introduced Bootstrap Custom for Bootstrap 4.6.2 with `xxl` at 1400px, `xxxl` at 1600px and `xxxxl` at 2000px. The corresponding container limits are 1320px, 1540px and 1800px.
- Added responsive containers, row aliases, 12-column grid classes, automatic columns and offsets for the three large breakpoints.
- Added large-screen display, flex, float, spacing, sizing, positioning, border, visibility and text utilities.
- Shipped optional border widths `.border-1` through `.border-5`, numeric radii `.rounded-1` through `.rounded-5` and the `.rounded-xl` and `.rounded-xxl` aliases.
- Provided separate breakpoint and style Sass entry points, expanded and minified CSS, and source maps.

[1.4.2]: https://github.com/bensitu/bootstrap-custom/releases/tag/v1.4.2
[1.4.1]: https://github.com/bensitu/bootstrap-custom/releases/tag/v1.4.1
[1.4.0]: https://github.com/bensitu/bootstrap-custom/releases/tag/v1.4.0
[1.3.0]: https://github.com/bensitu/bootstrap-custom/releases/tag/v1.3.0
[1.2.0]: https://github.com/bensitu/bootstrap-custom/releases/tag/v1.2.0
[1.1.0]: https://github.com/bensitu/bootstrap-custom/releases/tag/1.1.0
[1.0.0]: https://github.com/bensitu/bootstrap-custom/releases/tag/1.0.0
