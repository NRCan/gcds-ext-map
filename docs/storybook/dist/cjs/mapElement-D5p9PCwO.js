'use strict';

// The tags a map viewer element can have. Besides <gcds-ext-map>, a page may
// define <mapml-viewer> as a subclass of it, as the MapML cross-port test
// suite does to run MapML.js's fixtures unchanged. Children find their map
// with this selector, never with a single tag name.
const MAP_ELEMENT_SELECTOR = 'gcds-ext-map,mapml-viewer';

function isMapElement(el) {
  return !!el?.matches?.(MAP_ELEMENT_SELECTOR);
}

exports.MAP_ELEMENT_SELECTOR = MAP_ELEMENT_SELECTOR;
exports.isMapElement = isMapElement;
