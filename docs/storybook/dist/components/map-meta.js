/*!
 * @gcds-extensions/map -- the <gcds-ext-map> component suite.
 * Copyright (c) 2026 Natural Resources Canada.
 * @license MIT AND W3C-20150513
 *
 * Includes material copied from or derived from MapML.js
 * (https://github.com/Maps4HTML/MapML.js), copyright 2015-2024 Canada Centre
 * for Mapping and Earth Observation, Natural Resources Canada, and the
 * MapML.js contributors, licensed under the W3C Software and Document License
 * (http://www.w3.org/Consortium/Legal/2015/copyright-software-and-document),
 * and modified by Natural Resources Canada.
 *
 * Bundles Leaflet (BSD-2-Clause), proj4 (MIT), Proj4Leaflet (BSD-2-Clause),
 * Leaflet.Locate (MIT), protomaps-leaflet and PMTiles (BSD-3-Clause), and
 * media-query-parser/-solver (MIT).
 *
 * Full notices, which must be retained on redistribution:
 * https://github.com/gcds-extensions/map/blob/main/NOTICE
 */
import{t as e,p as t,H as s}from"./p-fTwID8c6.js";const a=t(class extends s{get el(){return this}connectedCallback(){this.textContent=this.render()}disconnectedCallback(){}render(){return null}static get is(){return"map-meta"}},[0,"map-meta"]);"undefined"!=typeof customElements&&["map-meta"].forEach((t=>{"map-meta"===t&&(customElements.get(e(t))||customElements.define(e(t),a))}));export{a as MapMeta}