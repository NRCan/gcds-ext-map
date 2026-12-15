# GC Design System Map Extension documentation site

The user documentation for `<gcds-ext-map>`, `<map-layer>` and the other components of
[@gcds-extensions/map](../README.md), in English and French, published with the repository's
Storybook at https://nrcan.github.io/gcds-ext-map/en/ (https://gcds-extensions.github.io/map/en/
once the repository moves to the gcds-extensions organization).

It is an [Eleventy](https://www.11ty.dev/) site derived from the GC Design System documentation
site, [cds-snc/gcds-docs](https://github.com/cds-snc/gcds-docs), and uses the GC Design System
components, `@gcds-core/components`, for its page chrome.

## Building and running

The map components are not installed from npm: the site copies them from the repository's own
`dist/gcds-ext-map/`, so build them first (the site's build stops if they aren't built). From the
repository root:

```bash
npm run build                  # build the components into dist/
npm --prefix gcds-docs ci      # once, to install the site's dependencies
npm run docs:start             # eleventy --serve, with live reload, at http://localhost:8080/en/
npm run docs:build             # or build it into gcds-docs/_site/
npm run docs:check-stencil     # check gcds-ext-map and @gcds-core/components share a Stencil version
```

Rebuilding the components while `docs:start` is running doesn't update the site's copy of them:
restart it.

## Deployment

`npm run deploy`, on the main branch of the repository, builds the components, Storybook and this
site, and assembles them into the `docs/` folder of the `gh-pages` branch, which it squashes into
a single commit before offering to force-push it to the upstream remote. GitHub Pages publishes
that folder at `https://<org>.github.io/<repo>/`, so the script builds the site with
`PATH_PREFIX=/<repo>`, the name of the upstream remote's repository; set `PATH_PREFIX` to override
it.

## Building with a path prefix

By default, `npm run build` produces a `_site/` folder for serving from `/`.

For local testing, serve `_site/` and navigate to `/en/` or `/fr/` (do not serve `_site/en`
as the root).

To build for a subdirectory (e.g. GitHub Pages at `https://<org>.github.io/gcds-ext-map/`):

```bash
PATH_PREFIX=/gcds-ext-map npm run build
```

This prefixes all internal URLs, asset paths, and image references with `/gcds-ext-map`.

## Where the content is

- `src/en/pages/index.md`, `src/fr/pages/index.md`: the home pages, which list the map components.
- `src/en/components/map/`, `src/fr/composants/map/`: the `<gcds-ext-map>` documentation, with the
  `<map-layer>` documentation in `layer/` and `couche/`. Each component has a use-case, design and
  code page (and `<map-layer>` a data page, with the MapMLify application), under a header shared
  by the tabs in `base.md`, with the folder's data in `map.json` / `layer.json`. The navigation is
  built from their `eleventyNavigation` front matter, under `mapComponentsEN` / `mapComponentsFR`.
- `src/en/how-to-install/`, `src/fr/comment-installer/`, `src/en/contact/`, `src/fr/contactez/`:
  installation and contact pages.
- `src/en/en.json`, `src/fr/fr.json`: the site's strings and links, as `links.*` etc.
- `src/scripts/mapmlify/`, `src/styles/mapmlify.css`: the MapMLify application.

## History

This site was the gcds-map branch of the fork https://github.com/prushforth/gcds-docs, where the
map documentation was written to be merged into the GC Design System documentation; its history
stays in that fork. Since the map is documented here instead, the GC Design System's own pages
(its other components, CSS shortcuts, page templates, styles, and so on) and the files that only
served them were removed when it moved into this repository.

Besides the map documentation, it differs from gcds-docs in being buildable for a path other than
the root (`PATH_PREFIX`): `.eleventy.js`, `src/_data/eleventyComputed.js` and the layouts and partials
prefix their URLs with Eleventy's `url` filter, `src/scripts/search.js.njk` is a template so that
the search index's URL is prefixed, and `scripts/fix-image-paths.js` prefixes image paths in the
built pages.

## MapMLify Responsive Layout

The `<mapmlify-layer>` custom element has a responsive layout managed by CSS Grid
and a container query. The relevant styles are in `src/styles/mapmlify.css`.

### DOM structure (rendered by `mapmlify-layer.js #render()`)

Each `<mapmlify-layer>` (`.layer-item`) contains these direct children in DOM order:

1. `.layer-controls` — checkbox, layer name, projection selector, code-showcase
   buttons (Show Code / Copy Code), and raster props if applicable
2. `.layer-viewer-container` — holds the `<gcds-ext-map>` preview
3. `.source-code-display` — `<pre><code>` block toggled by Show Code button
4. `.layer-abstract` — `<gcds-details>` with the layer abstract
5. `.layer-options` — `<gcds-details>` with bounds, query, style, format, dimension controls

### Layout strategy

- `.layers-list` has `container-type: inline-size` so child `.layer-item` elements
  respond to the actual container width, not the viewport.
- `.layer-item` uses `display: grid` (not flexbox) to prevent items from
  overlapping — grid cells never visually overlay each other.

**Narrow layout** (container < 650px): Single column (`grid-template-columns: 1fr`).
CSS `order` values control the visual stacking:

| order | element                | notes                              |
|-------|------------------------|------------------------------------|
| 1     | `.layer-controls`      | always first                       |
| 2     | `.source-code-display` | immediately below Show Code button |
| 3     | `.layer-viewer-container` | map preview                     |
| 4     | `.layer-abstract`      | gcds-details                       |
| 5     | `.layer-options`       | gcds-details                       |

**Wide layout** (`@container (min-width: 650px)`): Two columns
(`grid-template-columns: 300px 1fr`). Controls and viewer sit side-by-side in
row 1. Source code, abstract, and options each span both columns
(`grid-column: 1 / -1`) in subsequent rows. All `order` values are unset so
natural DOM order applies.

### Key constraints and gotchas

- **`gcds-ext-map` uses `contain: layout size`** in its shadow DOM `:host` styles.
  This creates a stacking context. Earlier flexbox `flex-wrap` layouts caused the
  map to visually overlay siblings when wrapping — grid avoids this entirely.
- **`gcds-ext-map` default host size is 300×150px** (via `:host { width: 300px; height: 150px }`).
  The layer-viewer-container styles (`width: 100%; height: 300px`) on the nested
  `gcds-ext-map` override this.
- **`.source-code-display`** must have `max-width: 100%; min-width: 0` to prevent
  `<pre>` content from blowing out the container width. The old `width: 0;
  min-width: 100%` flex trick breaks in grid/column layouts.
- **No `max-height` on `.layers-list`** — a fixed max-height clips stacked content
  when items are in single-column layout.
- **Status**: The current responsive design is functional but not perfect. Known
  areas for improvement include the visual order of the gcds-details widgets
  relative to the code showcase on narrow screens.
