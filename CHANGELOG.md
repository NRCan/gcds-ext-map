# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Feature index control and overlay, turned on by the `featureindex` attribute or `featureIndex`
  property, toggled from `controlslist` and the context menu, and announced by a
  `mapml:featureindexchanged` event.
- A layer's legend in its layer control settings.
- Ctrl+R, Alt+Left and Alt+Right reload the map and go back and forward.
- `frameborder="0"` removes the map's border.
- The cross-port test contract's `data-testid` and context menu `data-id` attributes.

### Changed

- Pinned `mapml-extension` to a fixed commit of Maps4HTML/mapml-extension.
- `<gcds-ext-map>`'s `lat`, `lon` and `zoom` read and write their attributes, with no default of `0`.
- `<gcds-ext-map>`'s `projection` property changes the map once the projection is defined, and
  sets the attribute.
- `defineCustomProjection()` is on the element class and returns its result;
  `whenProjectionDefined()` resolves to `void`.
- `whenLayersReady()` gives the map its layers' zoom range.
- `announceMovement` is off by default.
- `<map-layer>`'s `opacity`, `hidden` and `label`, and `<map-extent>`'s `opacity` and `hidden`,
  read and write their attributes at once, with no defaults; a layer's `hidden` reaches its
  extents.
- `<map-layer>`'s `media` sets its attribute at once.
- `<map-a>`'s `href`, `target`, `type` and `inplace`, and `<map-meta>`'s `name` and `content`, are
  attribute-backed properties on the element class; `<map-meta>` no longer validates `cs` values.
- `<map-link>`'s `type` is its `type` attribute, else `image/*`.
- A zoom `<map-input>`'s `min` and `max` fall back as in MapML.js.
- `<map-tile>`'s `extent` is on the element.
- The map's controls take the viewer's locale, with English for any message it lacks.
- A layer's zoom range is the union of its extents'.
- A projection change keeps the scale.

### Fixed

- Features are drawn in DOM order however their elements load, and after a move.
- Each templated feature run gets its own container.
- A layer's media query redraws its inline content; a stylesheet link with a matching media query
  is rendered once.
- A layer's zoom `<map-meta>` recalculates its extents.
- A `<map-meta>` extent is read in its element's projection; gcrs corners are projected as given,
  and WGS84 extents' gcrs is the part on the earth.
- MVT tile `tref`s name the map zoom's 256px tiles.
- A relative `<map-tile src>` resolves against its document; a removed static `<map-tile>`'s layer
  leaves its layer group.
- GeoJSON conversion uses each feature's `cs` and handles coordinates that wrap across lines.
- A pasted JSON link served with a charset is pasted as GeoJSON.
- Query results' properties are kept inert, a failed query adds nothing, removing a layer closes
  its query popup, and a disconnected result leaves the query layer on the map.
- Popups survive a features response; a linked feature's index key closes the open popup; a
  popup's Focus Controls focuses the controls' first focus stop.
- `<map-a>` linked sub-parts behave as links, keyboard-followed links are marked visited, and a
  link's preview survives the pointer entering the map and the link at once.
- The crosshair shows when the map gains focus and doesn't take the clicks of the controls under
  it.
- A tap on the layer control doesn't click its settings.
- The context menu's fullscreen item says Exit fullscreen while the map is fullscreen.
- Longitude/latitude location inputs are filled with degrees; a failed `locate()` dispatches
  `locationerror`.
- Keyboard stops near the map's centre are in the order they're drawn; the feature index overlay
  uses a stop's own bounds and path.
- A viewer removed from the page and added back builds its map again.
- A remote layer removed while it loaded drops its content.
- An extent's bounds wait for every template link; a template link without variables doesn't stop
  its extent becoming ready; a link waits for a projection change only when there is one.
- `<map-caption>` waits to be ready before watching for its removal.

## [1.0.0-preview.7] - 2026-09-16

### Added

- Static map control.
- MapML markup guidance and a GCDS map page template in the npm package.
- `npx gcds-ext-map-skills` CLI to install and remove the bundled markup skills.

### Changed

- Renamed the main component to `<gcds-ext-map>` and updated deployment paths.
- Applied GCDS design tokens and standardized control icons.
- Improved map sizing and locale synchronization.

### Fixed

- Added accessible names for the map region and attribution toggle.
- Set the map's application role earlier during initialization.
- Handled child-component readiness timeouts.
- Hardened pasted map content.

## [1.0.0-preview.2] - 2026-07-21

- Preview release of the GC Design System Map Extension.

[Unreleased]: https://github.com/nrcan/gcds-ext-map/compare/v1.0.0-preview.7...HEAD
[1.0.0-preview.7]: https://github.com/nrcan/gcds-ext-map/compare/v1.0.0-preview.2...v1.0.0-preview.7
[1.0.0-preview.2]: https://github.com/nrcan/gcds-ext-map/releases/tag/v1.0.0-preview.2