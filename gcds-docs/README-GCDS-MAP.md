# gcds-ext-map changes to gcds-docs

## PATH_PREFIX

Changes were required to allow this project to be built for serving from a non-root folder
i.e. not at https://example.org/, but at e.g. https://example.org/foo. This required changes to the
following files (compared to main, 2026-02-03):

$ git diff main --name-status (manually excluding additions for gcds-ext-map documentation)
M       .eleventy.js
A       scripts/fix-image-paths.js
A       src/_data/eleventyComputed.js
M       src/_includes/layouts/base.njk
M       src/_includes/layouts/component-documentation.njk
M       src/_includes/layouts/component-preview.njk
M       src/_includes/layouts/installation.njk
M       src/_includes/partials/card-list.njk
M       src/_includes/partials/header.njk
M       src/_includes/partials/needhelp.njk
M       src/_includes/partials/responsive-layout.njk
M       src/_includes/partials/shortcuts-template.njk
M       src/_includes/partials/state.njk
M       src/_includes/partials/template-list.njk
M       src/en/css-shortcuts/gap.md
M       src/en/css-shortcuts/margin.md
M       src/en/css-shortcuts/padding.md
M       src/en/unsubscribe/error.md
M       src/en/unsubscribe/success.md
M       src/fr/raccourcis-css/marge-interieure.md
M       src/fr/raccourcis-css/marge.md
M       src/fr/se-desabonner/erreur.md
M       src/fr/se-desabonner/succes.md
R097    src/scripts/search.js   src/scripts/search.js.njk

By default, `npm run build` creates `_site/` for serving from `/` (root).

Important: do not serve `_site/en` (or `_site/fr`) as the web root. Generated asset links are
root-absolute (for example `/styles/...`, `/scripts/...`, `/components/...`), so serving
`_site/en` directly will cause missing CSS/JS.

Local preview after build:

```bash
# serve _site as the root, then open /en/ or /fr/
npx serve _site
```

If you use VS Code Go Live, configure its root to `_site` (for example
`"liveServer.settings.root": "/_site"`) before opening `/en/` or `/fr/`.

To obtain a build for a subdirectory such as `/foo`, build with:

```bash
PATH_PREFIX=/foo npm run build
```

## Changes for gcds-ext-map

Apart from the changes above, this project is meant eventually to contain gcds-docs -style
documentation for the gcds-ext-map AND related components i.e. `<map-layer>`, `<map-extent>` etc.

It is currently not determined how to add such "subcomponents" in the component tree.  Maybe it's
not possible and will have to be done and hosted as a separate project i.e. with the gcds-ext-map
component source code tbd.

Currently (2026-02-03), the changes in support of the gcds-ext-map documentation are:

git diff main --name-status
A       src/en/components/map/base.md
A       src/en/components/map/code.md
A       src/en/components/map/design.md
A       src/en/components/map/use-case.md
M       src/en/en.json
A       src/fr/composants/map/base.md
A       src/fr/composants/map/cas-dutilisation.md
A       src/fr/composants/map/code.md
A       src/fr/composants/map/design.md
M       src/fr/fr.json
A       src/images/common/components/map-icons/weather-icons-clear-night.png
A       src/images/common/components/map-icons/weather-icons-cloudy-night.png
A       src/images/common/components/map-icons/weather-icons-cloudy-rainy.png
A       src/images/common/components/map-icons/weather-icons-cloudy-snow.png
A       src/images/common/components/map-icons/weather-icons-cloudy.png
A       src/images/common/components/map-icons/weather-icons-sunny-cloud.png
A       src/images/common/components/map-icons/weather-icons-sunny.png
A       src/images/common/components/map-icons/weather-icons-white-clouds.png
A       src/images/common/components/map-icons/weather-icons.png
A       src/images/common/components/preview-map.svg

To Do (2026-02-03)

- use gcds components on gcds-ext-map pages

## Building and deployment

This site lives in the `gcds-docs/` folder of the gcds-ext-map repository. It was the gcds-map
branch of the fork https://github.com/prushforth/gcds-docs, whose history stays there.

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

### Automatic deployment

`npm run deploy`, on the main branch of the repository, builds the components, Storybook and this
site, and assembles them into the `docs/` folder of the `gh-pages` branch, which it squashes into
a single commit before offering to force-push it to the upstream remote. GitHub Pages publishes
that folder at `https://<org>.github.io/<repo>/`, so the script builds the site with
`PATH_PREFIX=/<repo>`, the name of the upstream remote's repository; set `PATH_PREFIX` to override
it.

### Building with a path prefix

By default, `npm run build` produces a `_site/` folder for serving from `/`.

For local testing, serve `_site/` and navigate to `/en/` or `/fr/` (do not serve `_site/en`
as the root).

To build for a subdirectory (e.g. GitHub Pages at `https://<org>.github.io/gcds-ext-map/`):

```bash
PATH_PREFIX=/gcds-ext-map npm run build
```

This prefixes all internal URLs, asset paths, and image references with `/gcds-ext-map`.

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




