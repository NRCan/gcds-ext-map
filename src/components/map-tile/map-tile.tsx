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
import { Component, Prop, Element, Method, Watch } from '@stencil/core';
import { bounds as Lbounds, point as Lpoint } from 'leaflet';
import { Util } from '../utils/mapml/Util.js';
import { MAP_ELEMENT_SELECTOR } from '../utils/mapml/mapElement.js';
import { mapTileLayer } from '../utils/mapml/layers/MapTileLayer.js';
import {
  calculatePosition,
  repositionContent
} from '../utils/mapml/elementSupport/layers/calculatePosition.js';

@Component({
  tag: 'map-tile',
  shadow: false
})
export class MapTile {
  @Element() el: HTMLElement;

  // "Set once" properties - these are set once at connection and never change
  @Prop({ reflect: true }) row?: number;
  @Prop({ reflect: true }) col?: number;
  @Prop({ reflect: true }) zoom?: number;
  @Prop({ reflect: true }) src?: string;

  _parentEl: any;
  _tileLayer: any;
  _renderedInto: any;
  _extent: any;
  
  // Store initial values to prevent changes after connection
  private _initialRow: number;
  private _initialCol: number;
  private _initialZoom: number;
  private _hasConnected = false;

  @Watch('src')
  srcChanged(newValue: string, oldValue: string) {
    if (oldValue !== newValue) {
      if (this._extent) this._calculateExtent();
      if (this._tileLayer) {
        this._tileLayer.removeMapTile(this.el);
        this._tileLayer.addMapTile(this.el);
      }
    }
  }

  connectedCallback() {
    // Capture initial values before anything else - these won't change
    // Read from attributes first, then fall back to props
    this._initialRow = this.el.hasAttribute('row') ? +this.el.getAttribute('row') : (this.row ?? 0);
    this._initialCol = this.el.hasAttribute('col') ? +this.el.getAttribute('col') : (this.col ?? 0);
    
    // For zoom, check: explicit attribute -> prop -> map-meta value -> map zoom -> 0
    let zoomValue = 0;
    if (this.el.hasAttribute('zoom')) {
      zoomValue = +this.el.getAttribute('zoom');
    } else if (this.zoom !== undefined) {
      zoomValue = this.zoom;
    } else {
      // Try to get zoom from map-meta element
      const metaZoom = this._getMetaZoomValue();
      if (metaZoom !== null) {
        zoomValue = metaZoom;
      } else {
        zoomValue = this.getMapEl()?.zoom || 0;
      }
    }
    this._initialZoom = zoomValue;
    this._hasConnected = true;
    
    // Override getAttribute/setAttribute on the element to prevent row/col/zoom changes
    const originalGetAttribute = this.el.getAttribute.bind(this.el);
    const originalSetAttribute = this.el.setAttribute.bind(this.el);
    
    this.el.getAttribute = (name: string) => {
      if (this._hasConnected) {
        switch (name) {
          case 'row':
            return String(this._initialRow);
          case 'col':
            return String(this._initialCol);
          case 'zoom':
            return String(this._initialZoom);
        }
      }
      return originalGetAttribute(name);
    };
    
    this.el.setAttribute = (name: string, value: string) => {
      if (this._hasConnected) {
        switch (name) {
          case 'row':
          case 'col':
          case 'zoom':
            return; // Ignore changes to these after connection
        }
      }
      originalSetAttribute(name, value);
    };

    // Override property accessors on the element to return initial values
    Object.defineProperties(this.el, {
      row: {
        get: () => this._initialRow,
        configurable: true
      },
      col: {
        get: () => this._initialCol,
        configurable: true
      },
      zoom: {
        get: () => this._initialZoom,
        configurable: true
      }
    });
    
    // Find parent element (handle shadow DOM)
    const parentNode = this.el.parentNode as HTMLElement;
    this._parentEl =
      parentNode.nodeName === 'MAP-LAYER' ||
      parentNode.nodeName === 'LAYER-' ||
      parentNode.nodeName === 'MAP-LINK'
        ? parentNode
        : (parentNode as any).host;

    // Preload image
    const imgObj = new Image();
    imgObj.src = this._resolvedSrc() || '';

    (this.el as any).getBase = this.getBase.bind(this);
    (this.el as any)._resolvedSrc = this._resolvedSrc.bind(this);
    (this.el as any)._createOrGetTileLayer =
      this._createOrGetTileLayer.bind(this);
    // calculatePosition.js repositionContent() moves a tile between runs
    Object.defineProperty(this.el, '_tileLayer', {
      get: () => this._tileLayer,
      set: (layer) => {
        this._tileLayer = layer;
      },
      configurable: true,
      enumerable: true
    });
    Object.defineProperty(this.el, '_renderedInto', {
      get: () => this._renderedInto,
      set: (layer) => {
        this._renderedInto = layer;
      },
      configurable: true,
      enumerable: true
    });
    // As MapML.js's map-tile.js extent getter: the tile's cell at its zoom.
    Object.defineProperty(this.el, 'extent', {
      get: () => this.extent,
      configurable: true,
      enumerable: true
    });
    this._createOrGetTileLayer();
  }
  disconnectedCallback() {
    delete this._renderedInto;
    if (this._tileLayer) {
      this._tileLayer.removeMapTile(this.el);
      if (this._tileLayer._mapTiles && this._tileLayer._mapTiles.length === 0) {
        // _createOrGetTileLayer added this MapTileLayer to a LayerGroup, so it
        // has to be removed from that group. Layer.remove() only detaches it
        // from the map - and does nothing at all while the group itself is off
        // the map (e.g. the layer is unchecked), because the layer has no
        // _map. Either way the group keeps its reference, and LayerGroup.onAdd
        // re-adds every layer it holds, so each dead MapTileLayer reappears -
        // container, stale tiles and all - the next time the layer is checked.
        const parentLayerGroup = this._parentEl._templatedLayer?.removeLayer
          ? this._parentEl._templatedLayer
          : this._parentEl._layer;
        if (parentLayerGroup?.removeLayer) {
          parentLayerGroup.removeLayer(this._tileLayer);
        } else {
          this._tileLayer.remove();
        }
        this._tileLayer = null;
        delete this._tileLayer;

        const entry = this?._parentEl?._layerRegistry?.get(this.position);
        if (entry) {
          entry.count--;
          if (entry.count === 0) {
              this._parentEl._layerRegistry.delete(this.position);
          }
        }
      }
    }
    repositionContent(this._parentEl);
  }

  // "Set once" property pattern for row, col, zoom
  // After connection, always return the initial values
  get rowValue() {
    return this._hasConnected ? this._initialRow : +this.row;
  }
  get colValue() {
    return this._hasConnected ? this._initialCol : +this.col;
  }
  get zoomValue() {
    return this._hasConnected ? this._initialZoom : +this.zoom;
  }

  get extent() {
    if (!this._extent) this._calculateExtent();
    return this._extent;
  }

  get position() {
    return calculatePosition(this.el);
  }

  isFirst() {
    return !this._parentEl._layerRegistry.has(this.position);
  }

  getPrevious() {
    if (this.isFirst()) return null;
    return this.el.previousElementSibling;
  }

  @Method()
  async zoomTo() {
    const extent = this.extent;
    const map = this.getMapEl()?._map;
    if (!extent || !map) return;
    const xmin = extent.topLeft.pcrs.horizontal,
      xmax = extent.bottomRight.pcrs.horizontal,
      ymin = extent.bottomRight.pcrs.vertical,
      ymax = extent.topLeft.pcrs.vertical,
      bounds = Lbounds(Lpoint(xmin, ymin), Lpoint(xmax, ymax)),
      center = map.options.crs.unproject(bounds.getCenter(true)),
      maxZoom = extent.zoom.maxZoom,
      minZoom = extent.zoom.minZoom;
    map.setView(center, Util.getMaxZoom(bounds, map, minZoom, maxZoom), { animate: false });
  }

  getMapEl() {
    return Util.getClosest(this.el, MAP_ELEMENT_SELECTOR);
  }

  getLayerEl() {
    return Util.getClosest(this.el, 'map-layer,layer-');
  }

  // The URL of the document this tile is in, which a relative src is resolved
  // against: the <map-link> response it was copied from (_responseURL, set
  // when it was), a <map-layer src> document, or the page.
  getBase() {
    const responseURL = (this.el as any)._responseURL;
    if (responseURL) return responseURL;
    const host = (this.el.getRootNode() as ShadowRoot).host as any;
    return host?.src ? new URL(host.src, host.baseURI).href : this.el.baseURI;
  }
  _resolvedSrc() {
    return this.src && new URL(this.src, this.getBase()).href;
  }

  private _getMetaZoomValue(): number | null {
    // Look for <map-meta name="zoom" content="...value=N..."> in parent layer
    const layerEl = this.getLayerEl();
    if (!layerEl) return null;
    
    const metaZoom = layerEl.querySelector('map-meta[name="zoom"][content]');
    if (!metaZoom) return null;
    
    const content = metaZoom.getAttribute('content');
    if (!content) return null;
    
    // Parse content like "min=1,max=4,value=2"
    const valueMatch = content.match(/value=(\d+)/);
    if (valueMatch && valueMatch[1]) {
      return parseInt(valueMatch[1], 10);
    }
    
    return null;
  }

  getMeta(metaName: string) {
    const name = metaName.toLowerCase();
    if (name !== 'cs' && name !== 'zoom' && name !== 'projection') return;
    const sdMeta = this._parentEl?.shadowRoot?.querySelector(`map-meta[name=${name}][content]`);
    if (this._parentEl?.nodeName === 'MAP-LINK') {
      return sdMeta || this._parentEl.parentElement?.getMeta(metaName);
    } else {
      return this._parentEl?.src
        ? this._parentEl.shadowRoot?.querySelector(`map-meta[name=${name}][content]`)
        : this._parentEl.querySelector(`map-meta[name=${name}][content]`);
    }
  }

  private async _createOrGetTileLayer() {
    if (!this._parentEl?.whenReady) return;
    await this._parentEl.whenReady();
    const parentElement = this._parentEl;
    const parentLayer = parentElement._templatedLayer?.addLayer
      ? parentElement._templatedLayer
      : parentElement._layer;
    // already rendered into it: the parent layer asks again whenever it is
    // (re)built (see map-layer.tsx _onAdd)
    if (parentLayer && this._renderedInto === parentLayer) return;
    this._renderedInto = parentLayer;
    if (this.isFirst()) {

      this._tileLayer = mapTileLayer({
        projection: this.getMapEl()?.projection,
        opacity: 1,
        pane:
          parentElement._templatedLayer?.getContainer?.() ||
          parentElement._layer?.getContainer?.(),
        zIndex: this.position
      });
      this._tileLayer.addMapTile(this.el);
      if (parentElement._templatedLayer?.addLayer) {
        parentElement._templatedLayer.addLayer(this._tileLayer);
      } else {
        parentElement._layer?.addLayer?.(this._tileLayer);
      }
      // Add this position to the parent's _layerRegistry with layer reference and count = 1
      parentElement._layerRegistry.set(this.position, { layer: this._tileLayer, count: 1 });
    } else {
      // get the previously registered TileLayer for this position
      const entry = parentElement._layerRegistry.get(this.position);

      this._tileLayer = entry?.layer;
      if (entry) {
        entry.count++;
      }
      if (this._tileLayer) {
        this._tileLayer.addMapTile(this.el);
      }
    }
    repositionContent(parentElement);
  }

  private _calculateExtent() {
    const mapEl = this.getMapEl();
    if (!mapEl || !mapEl._map) return;
    const map = mapEl._map;
    const projection = map.options.projection;
    const tileSize = (window as any).M[projection].options.crs.tile.bounds.max.x;
    const pixelX = this.colValue * tileSize;
    const pixelY = this.rowValue * tileSize;
    const pixelBounds = Lbounds(
      Lpoint(pixelX, pixelY),
      Lpoint(pixelX + tileSize, pixelY + tileSize)
    );
    const pcrsBounds = Util.pixelToPCRSBounds(pixelBounds, this.zoomValue, projection);
    this._extent = Util._convertAndFormatPCRS(pcrsBounds, map.options.crs, projection);
    this._extent.zoom = {
      minZoom: this.zoomValue,
      maxZoom: this.zoomValue,
      minNativeZoom: this.zoomValue,
      maxNativeZoom: this.zoomValue
    };
  }

  render() {
    // This component does not render any visible DOM
    return null;
  }
}
