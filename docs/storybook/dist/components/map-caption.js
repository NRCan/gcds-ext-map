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
import{t,p as e,H as s}from"./p-fTwID8c6.js";import{i}from"./p-CwkPfEr9.js";const a=e(class extends s{get el(){return this}observer;connectedCallback(){this.textContent=this.render(),i(this.el.parentElement)&&setTimeout((()=>{if(this.el.parentElement.querySelector("map-caption")!==this.el)return;let t=this.el.innerText;this.observer=new MutationObserver((()=>{let e=this.el.innerText;e!==t&&(this.el.parentElement.setAttribute("aria-label",e),t=e)})),this.observer.observe(this.el,{characterData:!0,subtree:!0,attributes:!0,childList:!0}),this.el.parentElement.hasAttribute("aria-label")||this.el.parentElement.setAttribute("aria-label",this.el.innerText)}),0)}disconnectedCallback(){this.observer&&this.observer.disconnect()}render(){return null}static get is(){return"map-caption"}},[0,"map-caption"]);"undefined"!=typeof customElements&&["map-caption"].forEach((e=>{"map-caption"===e&&(customElements.get(t(e))||customElements.define(t(e),a))}));export{a as MapCaption}