/*
 * This file includes material copied from or derived from MapML.js
 * <https://github.com/Maps4HTML/MapML.js>.
 * Copyright 2015-2024 Canada Centre for Mapping and Earth Observation,
 * Natural Resources Canada, and the MapML.js contributors.
 * Licensed under the W3C Software and Document License
 * <http://www.w3.org/Consortium/Legal/2015/copyright-software-and-document>.
 * SPDX-License-Identifier: W3C-20150513
 *
 * Modified by Natural Resources Canada for @gcds-extensions/map.
 * See the NOTICE file in the root of this distribution for the full notice,
 * which must be retained in all copies and derivative works.
 */
import { Handler } from 'leaflet';
import { Util } from '../Util.js';
// Stops nearer the map's centre first; stops as near, in the order they're
// drawn (features are drawn in DOM order). MapML.js indexes features in DOM
// order, as its elements render synchronously, and keeps ties in the order
// indexed; gcds-ext-map's lazily loaded elements are indexed in the order
// they happen to render.
function byDistance(a, b) {
  if (a.dist !== b.dist) return a.dist - b.dist;
  const position = a.path.compareDocumentPosition(b.path);
  if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
  if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
  return 0;
}

export var FeatureIndex = Handler.extend({
  initialize: function (map) {
    Handler.prototype.initialize.call(this, map);
    this.inBoundFeatures = [];
    this.outBoundFeatures = [];
    this.currentIndex = 0;
    this._mapPCRSBounds = Util.pixelToPCRSBounds(
      map.getPixelBounds(),
      map.getZoom(),
      map.options.projection
    );
  },

  addHooks: function () {
    this._map.on('mapkeyboardfocused', this._updateMapBounds, this);
    this._map.on('mapkeyboardfocused', this._sortIndex, this);
  },

  removeHooks: function () {
    this._map.off('mapkeyboardfocused', this._updateMapBounds);
    this._map.off('mapkeyboardfocused', this._sortIndex);
  },

  /**
   * Adds a svg element to the index of tabbable features, it also keeps track of the layer it's associated + center
   * @param layer - the layer object the feature is associated with
   * @param lc - the layer center
   * @param path - the svg element that needs to be focused, can be a path or g
   * @param bnds - the PCRS bounds of a stop whose layer has none of its own
   *   (an area); the feature index overlay tests them against its reticle
   */
  addToIndex: function (layer, lc, path, bnds) {
    let mc = this._mapPCRSBounds.getCenter();
    let dist = Math.sqrt(Math.pow(lc.x - mc.x, 2) + Math.pow(lc.y - mc.y, 2));
    let index = this._mapPCRSBounds.contains(lc)
      ? this.inBoundFeatures
      : this.outBoundFeatures;

    let elem = { path: path, layer: layer, center: lc, dist: dist };
    if (bnds) elem.bounds = bnds;
    path.setAttribute('tabindex', -1);

    index.push(elem);

    // TODO: this insertion loop has potential to be improved slightly
    for (
      let i = index.length - 1;
      i > 0 && byDistance(index[i], index[i - 1]) < 0;
      i--
    ) {
      let tmp = index[i];
      index[i] = index[i - 1];
      index[i - 1] = tmp;
    }

    if (this._mapPCRSBounds.contains(lc)) this.inBoundFeatures = index;
    else this.outBoundFeatures = index;
  },

  /**
   * Removes features that are no longer on the map, also moves features to the respective array depending
   * on whether the feature is in the maps viewport or not
   */
  cleanIndex: function () {
    this.currentIndex = 0;
    this.inBoundFeatures = this.inBoundFeatures.filter((elem) => {
      let inbound = this._mapPCRSBounds.contains(elem.center);
      elem.path.setAttribute('tabindex', -1);
      if (elem.layer._map && !inbound) {
        this.outBoundFeatures.push(elem);
      }
      return elem.layer._map && inbound;
    });
    this.outBoundFeatures = this.outBoundFeatures.filter((elem) => {
      let inbound = this._mapPCRSBounds.contains(elem.center);
      elem.path.setAttribute('tabindex', -1);
      if (elem.layer._map && inbound) {
        this.inBoundFeatures.push(elem);
      }
      return elem.layer._map && !inbound;
    });
  },

  /**
   * Sorts the index of features in the map's viewport based on distance from center
   * @private
   */
  _sortIndex: function () {
    this.cleanIndex();
    if (this.inBoundFeatures.length === 0) return;

    let mc = this._mapPCRSBounds.getCenter();

    this.inBoundFeatures.sort(function (a, b) {
      let ac = a.center;
      let bc = b.center;
      a.dist = Math.sqrt(Math.pow(ac.x - mc.x, 2) + Math.pow(ac.y - mc.y, 2));
      b.dist = Math.sqrt(Math.pow(bc.x - mc.x, 2) + Math.pow(bc.y - mc.y, 2));
      return byDistance(a, b);
    });
    this.inBoundFeatures[0].path.setAttribute('tabindex', 0);
  },

  /**
   * Event handler for 'mapfocused' event to update the map's bounds in terms of PCRS
   * @param e - the event object
   * @private
   */
  _updateMapBounds: function (e) {
    // TODO: map's PCRS bounds is used in other parts of the viewer, can be moved out to the map object directly
    this._mapPCRSBounds = Util.pixelToPCRSBounds(
      this._map.getPixelBounds(),
      this._map.getZoom(),
      this._map.options.projection
    );
  }
});
