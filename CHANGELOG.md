# Bootstrap Custom changelog

## v1.2.0 — 2026-12-12

This release includes the stability fixes, [code audit](docs/audits/v1.2.0.md) and responsive additions since `1.1.0`. The framework remains Bootstrap 4.6.2.

### Upgrade

Replace the two extension stylesheets and their maps. Keep `bootstrap.css` or `bootstrap.min.css` first, followed by the breakpoint extension and the optional border and radius styles. Existing breakpoints and container limits are unchanged. No JavaScript migration is needed.

Review application CSS that already defines classes such as `.w-md-50`, `.fs-3` or `.modal-xxl`. These names now have built-in behavior. Sass users should pass `$custom-border-radii` for extension radii. Use matching ordered keys for custom breakpoints and container widths. See the [class reference and examples](README.md#responsive-utilities).

### Fixed

- Preserve content-sized columns such as `col-md-auto col-xxl-6` until the new tier is active.
- Keep zero gutters on responsive row aliases, restore truncation with `text-wrap` and align new containers in existing navbars.
- Isolate Sass placeholders and radius defaults in combined builds. Reject invalid breakpoint configurations and prevent stale Sass source maps.

### Added

- Responsive width, height, minimum and maximum dimensions, viewport sizing, positioning, borders, visibility, font sizes, font weights and text wrapping through `xxxxl`.
- Extended navbar expansion, responsive table wrappers, left and right dropdown alignment, horizontal list groups and modal sizes for `xxl`, `xxxl` and `xxxxl`.
- CSS variables for the three added breakpoints and automated coverage for all Bootstrap 4 `xl` class equivalents.

### Maintenance

- Run Playwright against Chromium, Firefox and WebKit. Check print behavior, clean builds, embedded Sass sources and version banners.
- Replace the legacy Node Sass build with Dart Sass and isolate extension output from root CSS commands. Update development dependencies in both lockfiles.
