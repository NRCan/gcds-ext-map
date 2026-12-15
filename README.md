# `<gcds-ext-map>`

A Government of Canada Design System (GCDS) extension map component that provides an accessible, standards-based web map viewer using [MapML](https://geo.ca/initiatives/mapml/).

## Installation

```bash
npm install @gcds-extensions/map
```

## Verify your installation

Run:

```bash
npx http-server node_modules/@gcds-extensions/map -p 8080 -c-1
```

Open http://localhost:8080/demo/ — you should see an interactive map.

## MapML authoring skills (optional)

The package ships a set of MapML markup skills for AI coding agents. Install them
into the current project with:

```bash
npx gcds-ext-map-skills
```

Restart your editor afterwards so the agent discovers them. To remove only the
skills this package installed:

```bash
npx gcds-ext-map-skills --remove
```

## Usage

### Basic Example

```html

<!-- If installed locally, per above, use sibling node_modules' dist folder: -->
      <script type="module" src="../dist/gcds-ext-map/gcds-ext-map.esm.js"></script>
      <!-- Optionally, to use the full GCDS component system, also include: -->
      <script type="module" src="../../../@gcds-core/components/dist/gcds/gcds.esm.js"></script>
      <link rel="stylesheet" href="../../../@gcds-core/components/dist/gcds/gcds.css">

<!--
    Else If using a CDN, use the tags below:
      <script type="module" src="https://cdn.design-system.canada.ca/@gcds-extensions/map@latest/dist/gcds-ext-map.esm.js"></script>
      <link rel="stylesheet" href="https://cdn.design-system.canada.ca/@gcds-core/components@latest/dist/gcds/gcds.css">
      <script type="module" src="https://cdn.design-system.canada.ca/@gcds-core/components@latest/dist/gcds/gcds.esm.js"></script>
-->

<!-- important: use CSS to define the width and height of the map (default size is quite small!) -->
<gcds-ext-map projection="CBMTILE" lat="45.4215" lon="-75.6972" zoom="10" style="width: 60%; height: 400px">
  <map-layer checked>
    <map-title>Canada Base Map - Transportation (CBMT)</map-title>
    <map-link rel="license" href="https://open.canada.ca/en/open-government-licence-canada" title="Open Government Licence - Canada"></map-link>
    <map-link rel="suggestions" tref="https://geolocator.api.geo.ca/?q={searchTerms}&lang=en&keys=geonames"></map-link>
    <map-link rel="search" tref="https://geolocator.api.geo.ca/?q={searchTerms}&lang=en&keys=geonames"></map-link>
    <map-extent units="CBMTILE" checked hidden>
      <map-input name="z" type="zoom" value="22" min="0" max="22"></map-input>
      <map-input name="xmin" type="location" units="pcrs" position="top-left" axis="easting" min="-3262924.7" max="3823954.0"></map-input>
      <map-input name="ymin" type="location" units="pcrs" position="bottom-left" axis="northing" min="-1554977.6" max="4046262.8"></map-input>
      <map-input name="xmax" type="location" units="pcrs" position="top-right" axis="easting" min="-3262924.7" max="3823954.0"></map-input>
      <map-input name="ymax" type="location" units="pcrs" position="top-left" axis="northing" min="-1554977.6" max="4046262.8"></map-input>
      <map-input name="w" type="width"></map-input>
      <map-input name="h" type="height"></map-input>
      <map-link rel="image" tref="https://geogratis.gc.ca/maps/CBMT?SERVICE=WMS&VERSION=1.1.1&SRS=EPSG:3978&LAYERS=CBMT&BBOX={xmin},{ymin},{xmax},{ymax}&REQUEST=GetMap&FORMAT=image/png&TRANSPARENT=TRUE&WIDTH={w}&HEIGHT={h}&STYLES="></map-link>
    </map-extent>
  </map-layer>
</gcds-ext-map>
```

See [the map components documentation](https://nrcan.github.io/gcds-ext-map/en/components/map-components/) for further usage examples.

## Architecture

The `<gcds-ext-map>` component replaces the usage of the `<mapml-viewer>` element. See the [MapML documentation](https://maps4html.org/web-map-doc/) for how to use MapML. When using GCDS, you use `<gcds-ext-map>` in place of `<mapml-viewer>` (it supports all the same attributes). All other MapML elements work as described.

`<gcds-ext-map>` and associated MapML children are implemented as Stencil components, like other GCDS components.  `<gcds-ext-map>` is
a self-contained component that renders map content in a shadow root, and does not expose slots for including content besides 
what is rendered on the map.

## Accessibility

The `<gcds-ext-map>` component includes several accessibility features:
- Keyboard navigation
- Screen reader support
- ARIA labels and descriptions
- Focus management

If you notice things that could be improved, please [open an issue](https://github.com/gcds-extensions/map/issues/new).

## Documentation site

The [user documentation](https://nrcan.github.io/gcds-ext-map/en/) is an Eleventy site in the
[`gcds-docs/`](./gcds-docs/) folder of this repository, built against this repository's own build.
To run it locally:

```bash
npm run build                  # build the components into dist/
npm --prefix gcds-docs ci      # once, to install the site's dependencies
npm run docs:start             # serve it with live reload, at http://localhost:8080/en/
```

`npm run docs:build` builds it into `gcds-docs/_site/`, and `npm run deploy` publishes it, with
Storybook, to GitHub Pages. See [gcds-docs/README-GCDS-MAP.md](./gcds-docs/README-GCDS-MAP.md).

## License

The original portions of `@gcds-extensions/map` are licensed under the [MIT License](./LICENSE).

This package is **not** solely MIT-licensed. It is a fork and re-implementation of
[MapML.js](https://github.com/Maps4HTML/MapML.js), which is licensed by its contributors under the
[W3C Software and Document License](http://www.w3.org/Consortium/Legal/2015/copyright-software-and-document)
(`W3C-20150513`). Material derived from MapML.js remains subject to that license, and its notice must be
retained in all copies and derivative works. The built output also redistributes Leaflet (BSD-2-Clause),
proj4 (MIT), Proj4Leaflet (BSD-2-Clause), Leaflet.Locate (MIT), protomaps-leaflet and PMTiles
(BSD-3-Clause), and media-query-parser/-solver (MIT).

The MapML authoring skills are derived from the MapML.js documentation,
[web-map-doc](https://github.com/Maps4HTML/web-map-doc), under the W3C Software and Document
License. Because `npx gcds-ext-map-skills` copies them out of this package and into your
`.github/skills/` folder, where this package's `NOTICE` does not follow them, the installer writes
`GCDS-EXT-MAP-SKILLS-NOTICE.md` alongside them. **Keep that file with the installed skills**; the
`--remove` option deletes it along with the skills it covers.

The required notices and the full text of every applicable license are in [NOTICE](./NOTICE).
**If you redistribute this software, in whole or in part, modified or unmodified, you must retain
the `NOTICE` file.**

SPDX: `MIT AND W3C-20150513`
