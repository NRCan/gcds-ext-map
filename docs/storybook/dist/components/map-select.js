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
import{t as e,p as t,H as n}from"./p-fTwID8c6.js";const s=t(class extends n{constructor(e){super(),!1!==e&&this.__registerHost()}get el(){return this}name;selectDetails;htmlSelect;connectedCallback(){this._createLayerControlForSelect(),this.el.selectdetails=this.selectDetails,this.el.htmlselect=this.htmlSelect}disconnectedCallback(){}nameChanged(e,t){}_createLayerControlForSelect(){this.htmlSelect=this.transcribe();const e=document.createElement("details");e.className="mapml-layer-item-details mapml-control-layers";const t=document.createElement("summary"),n=document.createElement("label");n.innerText=this.name||"",this.el.hasAttribute("id")&&n.setAttribute("for",this.el.getAttribute("id")),t.appendChild(n),e.appendChild(t),e.appendChild(this.htmlSelect),this.selectDetails=e,this.htmlSelect.addEventListener("change",(()=>{this.el.parentElement?._extentLayer?.redraw?.()}))}transcribe(){const e=document.createElement("select"),t=this.el.getAttributeNames();for(let n=0;n<t.length;n++)e.setAttribute(t[n],this.el.getAttribute(t[n]));const n=this.el.querySelectorAll("map-option");for(let t=0;t<n.length;t++){const s=document.createElement("option"),a=n[t].getAttributeNames();for(let e=0;e<a.length;e++)s.setAttribute(a[e],n[t].getAttribute(a[e]));s.textContent=n[t].textContent,e.appendChild(s)}return e}async whenReady(){return new Promise(((e,t)=>{let n,s;this.selectDetails?e():(n=setInterval((function(a){a.selectDetails?(clearInterval(n),clearTimeout(s),e()):a.el.isConnected||(clearInterval(n),clearTimeout(s),t("map-select was disconnected while waiting to be ready"))}),300,this),s=setTimeout((function(){clearInterval(n),clearTimeout(s),t("Timeout reached waiting for map-select to be ready")}),1e4))}))}render(){return null}static get watchers(){return{name:[{nameChanged:0}]}}},[512,"map-select",{name:[513],whenReady:[64]},void 0,{name:[{nameChanged:0}]}]);function a(){"undefined"!=typeof customElements&&["map-select"].forEach((t=>{"map-select"===t&&(customElements.get(e(t))||customElements.define(e(t),s))}))}a();const c=s,i=a;export{c as MapSelect,i as defineCustomElement}