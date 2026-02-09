import { map, LatLng, latLngBounds, control } from "leaflet";
import { Util } from "../utils/mapml/Util.js";
import { DOMTokenList } from "../utils/mapml/DOMTokenList.js";
import { locale, localeFr } from "../../generated/locale.js";
import { matchMedia } from "../utils/mapml/elementSupport/viewers/matchMedia.js";
// TODO: Import Stencil component versions when created
// import { HTMLLayerElement } from '../map-layer/map-layer.js';
// import { LayerDashElement } from '../layer-/layer-.js';
// import { HTMLMapCaptionElement } from '../map-caption/map-caption.js';
// import { HTMLFeatureElement } from '../map-feature/map-feature.js';
// import { HTMLExtentElement } from '../map-extent/map-extent.js';
// import { HTMLInputElement } from '../map-input/map-input.js';
// import { HTMLSelectElement } from '../map-select/map-select.js';
// import { HTMLLinkElement } from '../map-link/map-link.js';
// import { HTMLStyleElement } from '../map-style/map-style.js';
// import { HTMLWebMapElement } from '../web-map/web-map.js';
// import { HTMLMapAreaElement } from '../map-area/map-area.js';
import { layerControl } from "../utils/mapml/control/LayerControl.js";
// due to Stencil bundling shenanigans, the import here doesn't happen 
// (maybe because it's not actually called anywhere - the attribution control
// was auto-added and the
// attribution control doesn't get auto-added 
// Auto-added via Map.addInitHook
// import { attributionButton } from '../../utils/mapml/control/AttributionButton.js';
import { reloadButton } from "../utils/mapml/control/ReloadButton.js";
import { scaleBar } from "../utils/mapml/control/ScaleBar.js";
import { geolocationButton } from "../utils/mapml/control/GeolocationButton.js";
import { fullscreenButton } from "../utils/mapml/control/FullscreenButton.js";
import { searchButton } from "../utils/mapml/control/SearchButton.js";
import { staticButton } from "../utils/mapml/control/StaticButton.js";
import { debugOverlay } from "../utils/mapml/layers/DebugOverlay.js";
import { crosshair } from "../utils/mapml/layers/Crosshair.js";
import { featureIndexOverlay, featureIndexPreference } from "../utils/mapml/layers/FeatureIndexOverlay.js";
import { featureIndexControl } from "../utils/mapml/control/FeatureIndexControl.js";
// Imported for their side effects: they register Leaflet Map init hooks
// (attribution, context menu, movement announcements, keyboard, feature
// index), which must be in place before a map is created. Static imports,
// so that a map can be created without waiting for the network.
import "../utils/mapml/control/AttributionButton.js";
import "../utils/mapml/handlers/ContextMenu.js";
import "../utils/mapml/handlers/AnnounceMovement.js";
import "../utils/mapml/handlers/keyboard.js";
import "../utils/mapml/handlers/FeatureIndex.js";
export class GcdsExtMap {
    el;
    // Mirror the observedAttributes as Stencil props
    // lat, lon and zoom are numbers read from their attributes, which setting
    // them writes at once, as MapML.js's mapml-viewer.js (accessor props, as
    // map-layer's opacity). Neither moves the map: zoomTo() does.
    get lat() {
        return +(this.el.hasAttribute('lat') ? this.el.getAttribute('lat') : 0);
    }
    set lat(val) {
        if (val && this.el.getAttribute('lat') !== String(val)) {
            this.el.setAttribute('lat', String(val));
        }
    }
    get lon() {
        return +(this.el.hasAttribute('lon') ? this.el.getAttribute('lon') : 0);
    }
    set lon(val) {
        if (val && this.el.getAttribute('lon') !== String(val)) {
            this.el.setAttribute('lon', String(val));
        }
    }
    get zoom() {
        return +(this.el.hasAttribute('zoom') ? this.el.getAttribute('zoom') : 0);
    }
    set zoom(val) {
        const parsed = parseInt(String(val), 10);
        if (!isNaN(parsed) &&
            parsed >= 0 &&
            parsed <= 25 &&
            this.el.getAttribute('zoom') !== String(parsed)) {
            this.el.setAttribute('zoom', String(parsed));
        }
    }
    projection = 'OSMTILE';
    // Note: width/height are NOT Stencil props - they're managed via custom properties and MutationObserver
    // @Prop() width?: string;
    // @Prop() height?: string;
    controls = false;
    static = false;
    _controlslist;
    // The featureindex attribute; the element's featureIndex property is
    // bridged onto it in connectedCallback (it doesn't add the attribute).
    _featureindex;
    locale;
    _controlsList;
    _source;
    _history = [];
    _historyIndex = -1;
    _traversalCall = false;
    // Private properties that mirror the original (will be set in componentDidLoad)
    _map;
    // private locale: any; // TODO: Use when implementing locale support
    _container;
    mapCaptionObserver;
    _featureIndexOverlay;
    _featureIndexActive;
    _relayMapFocus;
    _zoomControl;
    _layerControl;
    _reloadButton;
    _fullScreenControl;
    _geolocationButton;
    _scaleBar;
    _searchButton;
    _staticButton;
    _featureIndexControl;
    _sizeStyleSheet;
    _hideElementsStyle;
    _isInitialized = false;
    _debug;
    _restoringProjection = false;
    // @ts-ignore 
    _crosshair;
    _boundDropHandler;
    _boundDragoverHandler;
    _boundKeydownHandler;
    _boundFullscreenChangeHandler;
    // see comments below regarding attributeChangedCallback vs. getter/setter
    // usage.  Effectively, the user of the element must use the property, not
    // the getAttribute/setAttribute/removeAttribute DOM API, because the latter
    // calls don't result in the getter/setter being called (so you have to use
    // the getter/setter directly)
    controlsChanged(newValue) {
        // Mirror original controls setter logic
        if (this._map) {
            if (newValue) {
                this._showControls();
            }
            else {
                this._hideControls();
            }
        }
    }
    controlsListChanged(newValue) {
        if (this._controlsList) {
            this._controlsList.value = newValue;
            // Re-toggle controls to apply the new controlslist filtering
            if (this._map) {
                this._toggleControls();
            }
        }
    }
    featureIndexAttributeChanged(newValue) {
        if (this._map && featureIndexPreference() === undefined) {
            this._setFeatureIndex(newValue !== null && newValue !== undefined);
        }
    }
    // Whether the feature index overlay is on. The featureindex attribute turns
    // it on; setting this property doesn't add the attribute, but setting it to
    // false removes it. A user's M.options.featureIndexOverlayOption wins over
    // both.
    get featureIndex() {
        return Boolean(this._featureIndexActive);
    }
    set featureIndex(value) {
        if (featureIndexPreference() !== undefined)
            return;
        const on = Boolean(value);
        this._setFeatureIndex(on);
        if (!on && this.el.hasAttribute('featureindex')) {
            this.el.removeAttribute('featureindex');
        }
    }
    get controlsList() {
        return this._controlsList;
    }
    set controlsList(value) {
        if (this._controlsList && (typeof value === 'string' || value === null)) {
            if (value) {
                this.el.setAttribute('controlslist', value);
            }
            else {
                this.el.removeAttribute('controlslist');
            }
            // DOMTokenList automatically reflects the attribute change
            // Re-toggle controls based on new attribute value
            if (this._map) {
                this._toggleControls();
            }
        }
    }
    // Note: width/height watchers removed - handled via MutationObserver instead
    // since they're not Stencil @Prop() anymore
    // Note: lat, lon, and zoom are NOT watched because in mapml-viewer, changing these
    // attributes does not change the map position/zoom. These attributes are only 
    // updated by map events to reflect the current state for external observers.
    async projectionChanged(newValue, oldValue) {
        if (this._restoringProjection)
            return;
        // As MapML.js's projection setter: the projection only changes, and is
        // reflected to the attribute, once it is defined; until then the
        // property keeps its value, and a name that is never defined throws.
        if (newValue && !window.M[newValue]) {
            this._restoringProjection = true;
            this.projection = oldValue;
            this._restoringProjection = false;
            try {
                await this.whenProjectionDefined(newValue);
            }
            catch {
                throw new Error('Undefined projection: ' + newValue);
            }
            this.projection = newValue;
            return;
        }
        if (newValue && this.el.getAttribute('projection') !== newValue) {
            this.el.setAttribute('projection', newValue);
        }
        if (newValue && this._map && this._map.options.projection !== newValue) {
            const reconnectLayers = () => {
                // save map location, and the zoom in the new CRS that keeps the scale
                let lat = this.lat;
                let lon = this.lon;
                let zoom = Util.nearestScaleZoom(this._map.options.crs, this.zoom, window.M[newValue]);
                // saving the lat, lon and zoom is necessary because Leaflet seems
                // to try to compensate for the change in the scales for each zoom
                // level in the crs by changing the zoom level of the map when
                // you set the map crs. So, we save the current view for use below
                // when all the layers' reconnections have settled.
                // leaflet doesn't like this: https://github.com/Leaflet/Leaflet/issues/2553
                this._map.options.crs = window.M[newValue];
                this._map.options.projection = newValue;
                let layersReady = [];
                this._map.announceMovement?.disable();
                // Get all map-layer and layer- elements and reconnect them
                const layers = this.el.querySelectorAll('map-layer,layer-');
                for (let layer of Array.from(layers)) {
                    layer.removeAttribute('disabled');
                    let reAttach = this.el.removeChild(layer);
                    this.el.appendChild(reAttach);
                    if (reAttach.whenReady) {
                        layersReady.push(reAttach.whenReady());
                    }
                }
                return Promise.allSettled(layersReady).then(() => {
                    // use the saved map location to ensure it is correct after
                    // changing the map CRS. Specifically affects projection
                    // upgrades, e.g. https://maps4html.org/experiments/custom-projections/BNG/
                    // see leaflet bug: https://github.com/Leaflet/Leaflet/issues/2553
                    // Skip restoration if there's only one layer - link traversal case where layer.zoomTo() should control zoom
                    const layers = this.el.layers;
                    if (layers.length === 1) {
                        const layer = layers[0];
                        if (layer.extent) {
                            this._map.setMinZoom(layer.extent.zoom.minZoom);
                            this._map.setMaxZoom(layer.extent.zoom.maxZoom);
                        }
                    }
                    this.zoomTo(lat, lon, zoom);
                    if (window.M.options.announceMovement)
                        this._map.announceMovement?.enable();
                    // required to delay until map-extent.disabled is correctly set
                    // which happens as a result of map-layer._validateDisabled()
                    // which happens so much we have to delay until the calls are
                    // completed
                    setTimeout(() => {
                        this.el.dispatchEvent(new CustomEvent('map-projectionchange'));
                    }, 0);
                });
            };
            const connect = reconnectLayers.bind(this);
            try {
                await this.whenProjectionDefined(newValue);
                await connect();
                if (this._map && this._map.options.projection !== oldValue) {
                    // this doesn't completely work either
                    this._resetHistory();
                }
                if (this._debug) {
                    // Toggle debug twice to refresh it with new projection
                    for (let i = 0; i < 2; i++)
                        this.toggleDebug();
                }
            }
            catch {
                throw new Error('Undefined projection: ' + newValue);
            }
        }
    }
    // Note: zoom is NOT watched because in mapml-viewer, changing the zoom attribute
    // does not change the map zoom. The zoom attribute is only updated by map events
    // to reflect the current state for external observers.
    // Note: instead of layers getter here, gcds-ext-map.layers property is exposed via Object.defineProperty in componentDidLoad
    get extent() {
        let map = this._map, pcrsBounds = Util.pixelToPCRSBounds(map.getPixelBounds(), map.getZoom(), map.options.projection);
        let formattedExtent = Util._convertAndFormatPCRS(pcrsBounds, map.options.crs, this.projection);
        // get min/max zoom from layers at this moment
        let minZoom = Infinity, maxZoom = -Infinity;
        const layers = this.el.layers;
        for (let i = 0; i < layers.length; i++) {
            if (layers[i].extent) {
                if (layers[i].extent.zoom.minZoom < minZoom)
                    minZoom = layers[i].extent.zoom.minZoom;
                if (layers[i].extent.zoom.maxZoom > maxZoom)
                    maxZoom = layers[i].extent.zoom.maxZoom;
            }
        }
        formattedExtent.zoom = {
            minZoom: minZoom !== Infinity ? minZoom : map.getMinZoom(),
            maxZoom: maxZoom !== -Infinity ? maxZoom : map.getMaxZoom()
        };
        return formattedExtent;
    }
    // Width and height getters return computed CSS values (not attribute values)
    // This allows CSS to dominate over HTML attributes, matching mapml-viewer behavior
    getWidth() {
        return +window.getComputedStyle(this.el).width.replace('px', '');
    }
    getHeight() {
        return +window.getComputedStyle(this.el).height.replace('px', '');
    }
    staticChanged() {
        if (this._map) {
            this._toggleStatic();
        }
    }
    // Note: Stencil handles constructor automatically, but we can use componentWillLoad for initialization
    componentWillLoad() {
        // Mirror the original constructor logic
        this._source = this.el.outerHTML;
        // create an array to track the history of the map and the current index
        this._history = [];
        this._historyIndex = -1;
        this._traversalCall = false;
    }
    // Mirror the connectedCallback logic in componentDidLoad
    async connectedCallback() {
        try {
            // Set the host role up front so a map-caption-reflected aria-label is
            // always valid, even for maps whose layout/creation is deferred or never
            // completes (e.g. hidden in a tab). https://github.com/Maps4HTML/MapML.js/issues/274
            this.el.setAttribute('role', 'application');
            // Sync initial history state to element for MapML controls
            this.el._history = this._history;
            this.el._historyIndex = this._historyIndex;
            // Publish width/height getters/setters to match mapml-viewer API
            // These return computed style (CSS wins over attributes)
            Object.defineProperty(this.el, 'width', {
                get: () => {
                    return +window.getComputedStyle(this.el).width.replace('px', '');
                },
                set: (val) => {
                    // Set attribute only, don't override CSS with inline styles
                    this.el.setAttribute('width', val);
                },
                enumerable: true,
                configurable: true
            });
            Object.defineProperty(this.el, 'height', {
                get: () => {
                    return +window.getComputedStyle(this.el).height.replace('px', '');
                },
                set: (val) => {
                    // Set attribute only, don't override CSS with inline styles  
                    this.el.setAttribute('height', val);
                },
                enumerable: true,
                configurable: true
            });
            // As MapML.js, whose projection property reads the attribute: the map
            // starts in the attribute's projection, and a property set before the
            // viewer loaded changes it (keeping the scale) once the map exists.
            const requestedProjection = this.projection;
            const initialProjection = this.el.getAttribute('projection') || 'OSMTILE';
            if (requestedProjection !== initialProjection) {
                this._restoringProjection = true;
                this.projection = initialProjection;
                this._restoringProjection = false;
            }
            await this.whenProjectionDefined(this.projection);
            this._setLocale();
            this._initShadowRoot();
            this._controlsList = new DOMTokenList(this.el.getAttribute('controlslist'), this.el, 'controlslist', [
                'noreload',
                'nofullscreen',
                'nozoom',
                'nolayer',
                'noscale',
                'geolocation',
                'search',
                'static',
                'featureindex'
            ]);
            // Defer map creation until element is laid out with valid dimensions
            // WebKit can return percentage values from getComputedStyle before layout
            const initMapWhenLayoutComplete = () => {
                var s = window.getComputedStyle(this.el), wpx = s.width, hpx = s.height;
                // Wait until we have valid pixel dimensions
                if (!wpx.endsWith('px') || !hpx.endsWith('px')) {
                    requestAnimationFrame(initMapWhenLayoutComplete);
                    return;
                }
                var w = this.el.hasAttribute('width')
                    ? this.el.getAttribute('width')
                    : parseInt(wpx.replace('px', '')), h = this.el.hasAttribute('height')
                    ? this.el.getAttribute('height')
                    : parseInt(hpx.replace('px', ''));
                this._changeWidth(w);
                this._changeHeight(h);
                this._createMap();
                // Mark as initialized so watchers can now run
                this._isInitialized = true;
                if (requestedProjection !== this.projection) {
                    this.projection = requestedProjection;
                }
                // Watch for attribute changes to width/height after initialization
                // This handles setAttribute() calls which don't trigger custom property setters
                const attributeObserver = new MutationObserver((mutations) => {
                    mutations.forEach((mutation) => {
                        if (mutation.type === 'attributes' && mutation.attributeName) {
                            const newValue = this.el.getAttribute(mutation.attributeName);
                            if (mutation.attributeName === 'width' && newValue) {
                                this._changeWidth(newValue);
                            }
                            else if (mutation.attributeName === 'height' && newValue) {
                                this._changeHeight(newValue);
                            }
                        }
                    });
                });
                attributeObserver.observe(this.el, {
                    attributes: true,
                    attributeFilter: ['width', 'height']
                });
                // Store observer for cleanup
                this.el._attributeObserver = attributeObserver;
                this._toggleStatic();
                /*
              1. only deletes aria-label when the last (only remaining) map caption is removed
              2. only deletes aria-label if the aria-label was defined by the map caption element itself
              */
                let mapcaption = this.el.querySelector('map-caption');
                if (mapcaption !== null) {
                    // <map-caption> is lazily loaded, and sets the aria-label a tick
                    // after it connects: wait for it to be ready, so that a map created
                    // sooner doesn't look before it has.
                    customElements
                        .whenDefined('map-caption')
                        .then(() => mapcaption.componentOnReady?.())
                        .then(() => setTimeout(() => {
                        let ariaupdate = this.el.getAttribute('aria-label');
                        if (ariaupdate === mapcaption.innerHTML) {
                            this.mapCaptionObserver = new MutationObserver((_m) => {
                                let mapcaptionupdate = this.el.querySelector('map-caption');
                                if (mapcaptionupdate !== mapcaption) {
                                    this.el.removeAttribute('aria-label');
                                }
                            });
                            this.mapCaptionObserver.observe(this.el, {
                                childList: true
                            });
                        }
                    }, 0));
                }
            };
            initMapWhenLayoutComplete();
        }
        catch (e) {
            console.log(e);
            throw new Error('Error: ' + e);
        }
    }
    _setLocale() {
        // Priority order (matching mapml-viewer behavior):
        // 1. :lang(fr) attribute in ancestry (Canadian French context)
        // 2. :lang(en) attribute in ancestry (Canadian English context)
        // 3. <map-options> locale in document head (browser/custom locale)
        if (this.el.closest(':lang(fr)') === this.el) {
            this.locale = localeFr;
        }
        else if (this.el.closest(':lang(en)') === this.el) {
            this.locale = locale;
        }
        else {
            // Check if there's a <map-options> element in the document head
            // that was placed there by the browser extension or test harness
            const mapOptions = document.head.querySelector('map-options');
            if (mapOptions && mapOptions.textContent) {
                try {
                    const options = JSON.parse(mapOptions.textContent);
                    if (options.locale) {
                        // a message the page's locale lacks keeps its English one
                        this.locale = Object.assign({}, locale, options.locale);
                        return;
                    }
                }
                catch (e) {
                    console.warn('Failed to parse map-options:', e);
                }
            }
            // Default to English locale if no other locale specified
            this.locale = locale;
        }
    }
    _initShadowRoot() {
        let shadowRoot = this.el.shadowRoot;
        if (shadowRoot.querySelector('[role="region"]'))
            return;
        // Width/height attributes are applied via a dedicated constructable stylesheet
        // appended LAST to adoptedStyleSheets. Stencil applies gcds-ext-map.css (which
        // carries the :host default 300x150 size) via adoptedStyleSheets, and adopted
        // sheets cascade AFTER (win over) tree <style> elements, so a <style> cannot
        // override the default size. Appending our own adopted sheet last lets it win
        // over the default while still yielding to author light-DOM CSS. _changeWidth /
        // _changeHeight mutate this sheet's :host rule.
        this._sizeStyleSheet = new CSSStyleSheet();
        this._sizeStyleSheet.replaceSync(':host {}');
        shadowRoot.adoptedStyleSheets = [
            ...shadowRoot.adoptedStyleSheets,
            this._sizeStyleSheet
        ];
        this._container = document.createElement('div');
        let output = "<output role='status' aria-live='polite' aria-atomic='true' class='mapml-screen-reader-output'></output>";
        this._container.insertAdjacentHTML('beforeend', output);
        // Make the Leaflet container element programmatically identifiable
        // (https://github.com/Leaflet/Leaflet/issues/7193).
        // Use the map-caption text when present so multiple maps on a page have
        // unique landmark names (fixes axe landmark-unique).
        const mapCaption = this.el.querySelector('map-caption');
        const regionLabel = mapCaption && mapCaption.textContent.trim()
            ? mapCaption.textContent.trim()
            : this.locale.dfMap;
        this._container.setAttribute('role', 'region');
        this._container.setAttribute('aria-label', regionLabel);
        shadowRoot.appendChild(this._container);
        // Expose _container on DOM element for test access and MapML compatibility
        this.el._container = this._container;
        // Hide all (light DOM) children of the map element (equivalent to hideElementsCSS)
        let hideElementsCSS = document.createElement('style');
        hideElementsCSS.innerHTML = `${this.el.localName} > * { display: none!important; }`;
        this.el.appendChild(hideElementsCSS);
        this._hideElementsStyle = hideElementsCSS;
    }
    _createMap() {
        if (!this._map) {
            this._map = map(this._container, {
                center: new LatLng(this.lat, this.lon),
                minZoom: 0,
                maxZoom: window.M[this.projection].options.resolutions.length - 1,
                projection: this.projection,
                query: true,
                contextMenu: true,
                announceMovement: window.M.options.announceMovement,
                featureIndex: true,
                mapEl: this.el,
                crs: window.M[this.projection],
                zoom: this.zoom,
                zoomControl: false
            });
            // Make map accessible for debugging
            this.el._map = this._map;
            window._debugMap = this._map;
            // Expose component history properties on element for MapML control compatibility
            this.el._history = this._history;
            this.el._historyIndex = this._historyIndex;
            // Expose controlsList API on element for MapML control compatibility
            // Follow standard HTML DOMTokenList behavior (like video.controlsList)
            Object.defineProperty(this.el, 'controlsList', {
                get: () => this._controlsList,
                set: (value) => {
                    // Standard behavior: property assignment updates DOMTokenList value
                    // but does NOT update HTML attribute (unlike component setter)
                    if (this._controlsList && (typeof value === 'string' || value === null)) {
                        this._controlsList.value = value || '';
                        // Trigger control visibility updates without changing HTML attribute
                        if (this._map) {
                            this._toggleControls();
                        }
                    }
                },
                configurable: true,
                enumerable: true
            });
            // Expose layers getter on element for MapML control compatibility
            Object.defineProperty(this.el, 'featureIndex', {
                get: () => this.featureIndex,
                set: (value) => {
                    this.featureIndex = value;
                },
                configurable: true,
                enumerable: true
            });
            Object.defineProperty(this.el, 'layers', {
                get: () => this.el.getElementsByTagName('map-layer'),
                configurable: true,
                enumerable: true
            });
            // Expose locale property on element for MapML control compatibility
            Object.defineProperty(this.el, 'locale', {
                get: () => this.locale,
                configurable: true,
                enumerable: true
            });
            // Expose extent property on element for MapML compatibility
            Object.defineProperty(this.el, 'extent', {
                get: () => this.extent,
                configurable: true,
                enumerable: true
            });
            // Expose width/height getters that return computed CSS values (not attributes)
            // This allows CSS to dominate over HTML attributes, matching mapml-viewer behavior
            Object.defineProperty(this.el, 'width', {
                get: () => this.getWidth(),
                set: (val) => {
                    // Setter changes the attribute AND applies the change immediately
                    this.el.setAttribute('width', val);
                    if (this._isInitialized) {
                        this._changeWidth(val);
                    }
                },
                configurable: true,
                enumerable: true
            });
            Object.defineProperty(this.el, 'height', {
                get: () => this.getHeight(),
                set: (val) => {
                    // Setter changes the attribute AND applies the change immediately
                    this.el.setAttribute('height', val);
                    if (this._isInitialized) {
                        this._changeHeight(val);
                    }
                },
                configurable: true,
                enumerable: true
            });
            // Expose public synchronous methods on element for MapML compatibility
            Object.defineProperty(this.el, 'zoomTo', {
                value: (lat, lon, zoom) => this.zoomTo(lat, lon, zoom),
                writable: true,
                configurable: true
            });
            Object.defineProperty(this.el, 'zoomToExtent', {
                value: (west, south, east, north) => this.zoomToExtent(west, south, east, north),
                writable: true,
                configurable: true
            });
            Object.defineProperty(this.el, 'back', {
                value: () => this.back(),
                writable: true,
                configurable: true
            });
            Object.defineProperty(this.el, 'forward', {
                value: () => this.forward(),
                writable: true,
                configurable: true
            });
            Object.defineProperty(this.el, 'reload', {
                value: () => this.reload(),
                writable: true,
                configurable: true
            });
            Object.defineProperty(this.el, 'toggleDebug', {
                value: () => this.toggleDebug(),
                writable: true,
                configurable: true
            });
            Object.defineProperty(this.el, 'viewSource', {
                value: () => this.viewSource(),
                writable: true,
                configurable: true
            });
            // Expose matchMedia method with proper 'this' binding
            // This ensures 'this' always refers to the custom element when called
            Object.defineProperty(this.el, 'matchMedia', {
                value: (...args) => matchMedia.apply(this.el, args),
                writable: true,
                configurable: true
            });
            // Expose geojson2mapml method
            Object.defineProperty(this.el, 'geojson2mapml', {
                value: (json, options) => this.geojson2mapml(json, options),
                writable: true,
                configurable: true
            });
            // defineCustomProjection is on the element class (mapml-globals.js).
            // Expose internal methods needed by MapML controls and context menu items
            this.el._toggleFullScreen = () => this._toggleFullScreen();
            this.el._toggleControls = () => this._toggleControls();
            this._addToHistory();
            const preference = featureIndexPreference();
            this._featureIndexActive =
                preference === 'on' ||
                    (preference === undefined && this.el.hasAttribute('featureindex'));
            this._createControls();
            this._toggleControls();
            this._crosshair = crosshair().addTo(this._map);
            this._featureIndexOverlay = featureIndexOverlay().addTo(this._map);
            if (this._featureIndexActive)
                this._featureIndexOverlay.enable();
            this._setUpEvents();
        }
    }
    disconnectedCallback() {
        this._removeEvents();
        // Clean up attribute observer
        if (this.el._attributeObserver) {
            this.el._attributeObserver.disconnect();
            delete this.el._attributeObserver;
        }
        // As MapML.js, which empties its shadow root: take out what
        // _initShadowRoot put in, so that connecting again builds a new map in a
        // new container (Leaflet won't create a map in the old one).
        this._container?.remove();
        this._container = undefined;
        this.el._container = undefined;
        const shadowRoot = this.el.shadowRoot;
        if (shadowRoot && this._sizeStyleSheet) {
            shadowRoot.adoptedStyleSheets = shadowRoot.adoptedStyleSheets.filter((sheet) => sheet !== this._sizeStyleSheet);
            this._sizeStyleSheet = undefined;
        }
        this._hideElementsStyle?.remove();
        this._hideElementsStyle = undefined;
        delete this._map;
        delete this._featureIndexOverlay;
        this._deleteControls();
    }
    // Helper methods that mirror the original
    // Creates All map controls and adds them to the map, when created.
    _createControls() {
        let mapSize = this._map.getSize().y, totalSize = 0;
        this._layerControl = layerControl(null, {
            collapsed: true,
            mapEl: this.el
        }).addTo(this._map);
        this._map.on('movestart', this._layerControl.collapse, this._layerControl);
        // Expose on element for MapML compatibility
        this.el._layerControl = this._layerControl;
        let scaleValue = window.M.options.announceScale;
        if (scaleValue === 'metric') {
            scaleValue = { metric: true, imperial: false };
        }
        if (scaleValue === 'imperial') {
            scaleValue = { metric: false, imperial: true };
        }
        if (!this._scaleBar) {
            this._scaleBar = scaleBar(scaleValue).addTo(this._map);
            // Expose on element for MapML compatibility
            this.el._scaleBar = this._scaleBar;
        }
        // Only add controls if there is enough top left vertical space
        if (!this._zoomControl && totalSize + 93 <= mapSize) {
            totalSize += 93;
            this._zoomControl = control
                .zoom({
                zoomInTitle: this.locale.btnZoomIn,
                zoomOutTitle: this.locale.btnZoomOut
            })
                .addTo(this._map);
            this._zoomControl._container.dataset.testid = 'zoom-control';
            this._zoomControl._zoomInButton.dataset.testid = 'zoom-in-button';
            this._zoomControl._zoomOutButton.dataset.testid = 'zoom-out-button';
            // Expose on element for MapML compatibility
            this.el._zoomControl = this._zoomControl;
        }
        if (!this._searchButton) {
            // Note: search is opt-in (default hidden) so it occupies no
            // vertical space until enabled by controlslist="search"; do not
            // charge it against the mapSize budget here.
            this._searchButton = searchButton({ mapEl: this.el }).addTo(this._map);
            // Expose on element for MapML compatibility
            this.el._searchButton = this._searchButton;
        }
        if (!this._reloadButton && totalSize + 49 <= mapSize) {
            totalSize += 49;
            this._reloadButton = reloadButton().addTo(this._map);
            // Expose on element for MapML compatibility
            this.el._reloadButton = this._reloadButton;
        }
        if (!this._fullScreenControl && totalSize + 49 <= mapSize) {
            totalSize += 49;
            this._fullScreenControl = fullscreenButton().addTo(this._map);
            // Expose on element for MapML compatibility
            this.el._fullScreenControl = this._fullScreenControl;
        }
        if (!this._geolocationButton) {
            this._geolocationButton = geolocationButton().addTo(this._map);
            // Expose on element for MapML compatibility
            this.el._geolocationButton = this._geolocationButton;
        }
        if (!this._staticButton) {
            this._staticButton = staticButton().addTo(this._map);
            // Expose on element for MapML compatibility
            this.el._staticButton = this._staticButton;
        }
        if (!this._featureIndexControl) {
            this._featureIndexControl = featureIndexControl().addTo(this._map);
            // Expose on element for MapML compatibility
            this.el._featureIndexControl = this._featureIndexControl;
        }
        // Expose locate method on element for MapML compatibility
        this.el.locate = this.locate.bind(this);
    }
    // Switch the feature index overlay on or off, and tell its control.
    _setFeatureIndex(on) {
        if (on === this.featureIndex)
            return;
        this._featureIndexActive = on;
        if (this._featureIndexOverlay) {
            if (on)
                this._featureIndexOverlay.enable();
            else
                this._featureIndexOverlay.disable();
        }
        this.el.dispatchEvent(new CustomEvent('mapml:featureindexchanged'));
    }
    // Sets controls by hiding/unhiding them based on the map attribute
    _toggleControls() {
        if (this.controls === false) {
            this._hideControls();
            this._map.contextMenu.toggleContextMenuItem('Controls', 'disabled');
        }
        else {
            this._showControls();
            this._map.contextMenu.toggleContextMenuItem('Controls', 'enabled');
        }
    }
    _hideControls() {
        this._setControlsVisibility('search', true);
        this._setControlsVisibility('fullscreen', true);
        this._setControlsVisibility('layercontrol', true);
        this._setControlsVisibility('reload', true);
        this._setControlsVisibility('zoom', true);
        this._setControlsVisibility('geolocation', true);
        this._setControlsVisibility('scale', true);
        this._setControlsVisibility('static', true);
        this._setControlsVisibility('featureindex', true);
    }
    _showControls() {
        this._setControlsVisibility('search', true);
        this._setControlsVisibility('fullscreen', false);
        this._setControlsVisibility('layercontrol', false);
        this._setControlsVisibility('reload', false);
        this._setControlsVisibility('zoom', false);
        this._setControlsVisibility('geolocation', true);
        this._setControlsVisibility('scale', false);
        this._setControlsVisibility('static', true);
        this._setControlsVisibility('featureindex', true);
        // prune the controls shown if necessary
        // this logic could be embedded in _showControls
        // but would require being able to iterate the domain of supported tokens
        // for the controlslist
        if (this._controlsList) {
            this._controlsList.forEach((value) => {
                switch (value.toLowerCase()) {
                    case 'nofullscreen':
                        this._setControlsVisibility('fullscreen', true);
                        break;
                    case 'nolayer':
                        this._setControlsVisibility('layercontrol', true);
                        break;
                    case 'noreload':
                        this._setControlsVisibility('reload', true);
                        break;
                    case 'nozoom':
                        this._setControlsVisibility('zoom', true);
                        break;
                    case 'geolocation':
                        this._setControlsVisibility('geolocation', false);
                        break;
                    case 'search':
                        this._setControlsVisibility('search', false);
                        break;
                    case 'noscale':
                        this._setControlsVisibility('scale', true);
                        break;
                    case 'static':
                        this._setControlsVisibility('static', false);
                        break;
                    case 'featureindex':
                        this._setControlsVisibility('featureindex', false);
                        break;
                }
            });
        }
        // Hide layer control if no layers (will be uncommented when layer control is implemented)
        if (this._layerControl && this._layerControl._layers.length === 0) {
            this._layerControl._container.setAttribute('hidden', '');
        }
    }
    // delete the map controls that are private properties of this custom element
    _deleteControls() {
        delete this._searchButton;
        delete this._layerControl;
        delete this._zoomControl;
        delete this._reloadButton;
        delete this._fullScreenControl;
        delete this._geolocationButton;
        delete this._scaleBar;
        delete this._staticButton;
        delete this._featureIndexControl;
    }
    // Sets the control's visibility AND all its childrens visibility,
    // for the control element based on the Boolean hide parameter
    _setControlsVisibility(control, hide) {
        let container;
        switch (control) {
            case 'search':
                if (this._searchButton) {
                    container = this._searchButton._container;
                }
                break;
            case 'zoom':
                if (this._zoomControl) {
                    container = this._zoomControl._container;
                }
                break;
            case 'reload':
                if (this._reloadButton) {
                    container = this._reloadButton._container;
                }
                break;
            case 'fullscreen':
                if (this._fullScreenControl) {
                    container = this._fullScreenControl._container;
                }
                break;
            case 'layercontrol':
                if (this._layerControl) {
                    container = this._layerControl._container;
                }
                break;
            case 'geolocation':
                if (this._geolocationButton) {
                    container = this._geolocationButton._container;
                }
                break;
            case 'scale':
                if (this._scaleBar) {
                    container = this._scaleBar._container;
                }
                break;
            case 'static':
                if (this._staticButton) {
                    container = this._staticButton._container;
                }
                break;
            case 'featureindex':
                if (this._featureIndexControl) {
                    container = this._featureIndexControl._container;
                }
                break;
        }
        if (container) {
            if (hide) {
                // setting the visibility for all the children of the element
                [...container.children].forEach((childEl) => {
                    childEl.setAttribute('hidden', '');
                });
                container.setAttribute('hidden', '');
            }
            else {
                // setting the visibility for all the children of the element
                [...container.children].forEach((childEl) => {
                    childEl.removeAttribute('hidden');
                });
                container.removeAttribute('hidden');
            }
        }
    }
    _toggleStatic() {
        // Mirror the original mapml-viewer _toggleStatic behavior
        if (this._map) {
            // Leaflet's keyboard handler is what fires the map's focus and blur
            // events, so while it is off, fire them here: a static map can't be
            // moved, but what happens on focus (the feature index) still should.
            this._relayMapFocus =
                this._relayMapFocus ?? ((e) => this._map?.fire(e.type));
            const container = this._map.getContainer();
            for (const type of ['focus', 'blur']) {
                if (this.static)
                    container.addEventListener(type, this._relayMapFocus);
                else
                    container.removeEventListener(type, this._relayMapFocus);
            }
            if (this.static) {
                this._map.dragging.disable();
                this._map.touchZoom.disable();
                this._map.doubleClickZoom.disable();
                this._map.scrollWheelZoom.disable();
                this._map.boxZoom.disable();
                this._map.keyboard.disable();
                this._zoomControl.disable();
            }
            else {
                this._map.dragging.enable();
                this._map.touchZoom.enable();
                this._map.doubleClickZoom.enable();
                this._map.scrollWheelZoom.enable();
                this._map.boxZoom.enable();
                this._map.keyboard.enable();
                this._zoomControl.enable();
            }
        }
    }
    _removeEvents() {
        if (this._map) {
            this._map.off();
        }
        if (this._boundDropHandler) {
            this.el.removeEventListener('drop', this._boundDropHandler, false);
        }
        if (this._boundDragoverHandler) {
            this.el.removeEventListener('dragover', this._boundDragoverHandler, false);
        }
        // (a viewer connected again sets them up again)
        if (this._boundKeydownHandler) {
            this.el.removeEventListener('keydown', this._boundKeydownHandler);
        }
        if (this._boundFullscreenChangeHandler) {
            this.el.removeEventListener('fullscreenchange', this._boundFullscreenChangeHandler);
        }
    }
    _setUpEvents() {
        // Store bound handlers for cleanup
        this._boundDropHandler = this._dropHandler.bind(this);
        this._boundDragoverHandler = this._dragoverHandler.bind(this);
        // Set up drag and drop handlers for layers, geojson, and mapml URLs
        this.el.addEventListener('drop', this._boundDropHandler, false);
        this.el.addEventListener('dragover', this._boundDragoverHandler, false);
        // Set up map event handlers to sync with component props
        this._map.on('moveend', function () {
            this._updateMapCenter();
            this._addToHistory();
            this.el.dispatchEvent(new CustomEvent('map-moveend', { detail: { target: this } }));
        }, this);
        this._map.on('zoom', function () {
            this.el.dispatchEvent(new CustomEvent('map-zoom', { detail: { target: this } }));
        }, this);
        this._map.on('zoomend', function () {
            this._updateMapCenter();
            this.el.dispatchEvent(new CustomEvent('zoomend', { detail: { target: this } }));
        }, this);
        // Forward geolocation events from Leaflet to custom events
        this._map.on('locationfound', function (e) {
            this.el.dispatchEvent(new CustomEvent('maplocationfound', {
                detail: { latlng: e.latlng, accuracy: e.accuracy }
            }));
        }, this);
        this._map.on('locationerror', function (e) {
            this.el.dispatchEvent(new CustomEvent('locationerror', { detail: { error: e.message } }));
        }, this);
        // Set up zoom bounds management based on layer extents:
        // whenLayersReady() gives the map its layers' zoom range
        const setMapMinAndMaxZoom = ((e) => {
            if (e && e.layer._layerEl)
                this.whenLayersReady();
        }).bind(this);
        this.whenLayersReady().then(() => {
            this._map.on('layeradd layerremove', setMapMinAndMaxZoom, this);
        });
        // As MapML.js: the context menu's fullscreen item says what it will do.
        this._boundFullscreenChangeHandler = () => {
            this._map?.contextMenu?.setViewFullScreenInnerHTML(this.el.matches(':fullscreen') ? 'exit' : 'view');
        };
        this.el.addEventListener('fullscreenchange', this._boundFullscreenChangeHandler);
        // Handle Ctrl+V paste for layers, links and geojson
        this._boundKeydownHandler = (e) => {
            // As MapML.js: while the map itself has focus, Ctrl+R reloads the map
            // (not the page), and Alt+Right / Alt+Left go forward and back.
            if (this.el.getRootNode().activeElement === this.el) {
                if (e.ctrlKey && e.keyCode === 82) {
                    e.preventDefault();
                    this.reload();
                }
                else if (e.altKey && e.keyCode === 39) {
                    e.preventDefault();
                    this.forward();
                }
                else if (e.altKey && e.keyCode === 37) {
                    e.preventDefault();
                    this.back();
                }
            }
            if (e.keyCode === 86 && e.ctrlKey) {
                navigator.clipboard.readText().then((layer) => {
                    Util._pasteLayer(this.el, layer);
                });
            }
            else if (e.keyCode === 32 &&
                this.el.shadowRoot.activeElement?.nodeName !== 'INPUT') {
                // Prevent default spacebar event on map
                e.preventDefault();
                this._map.fire('keypress', { originalEvent: e });
            }
        };
        this.el.addEventListener('keydown', this._boundKeydownHandler);
    }
    _dropHandler(event) {
        event.preventDefault();
        let text = event.dataTransfer.getData('text');
        Util._pasteLayer(this.el, text);
    }
    _dragoverHandler(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
    }
    /**
     * Toggle debug overlay on the map
     */
    toggleDebug() {
        if (this._debug) {
            this._debug.remove();
            this._debug = undefined;
        }
        else {
            this._debug = debugOverlay().addTo(this._map);
        }
    }
    locate(options) {
        //options: https://leafletjs.com/reference.html#locate-options
        if (this._geolocationButton) {
            this._geolocationButton.stop();
        }
        if (options) {
            if (options.zoomTo) {
                options.setView = options.zoomTo;
                delete options.zoomTo;
            }
            this._map.locate(options);
        }
        else {
            this._map.locate({ setView: true, maxZoom: 16 });
        }
    }
    _changeWidth(width) {
        // Modify the :host rule in our dedicated adopted stylesheet so it overrides
        // the component's default size while still allowing author light-DOM CSS to win.
        if (this._sizeStyleSheet) {
            this._sizeStyleSheet.cssRules[0].style.width = width + 'px';
        }
        // Also record it on the container inline style (visually overridden by
        // .leaflet-container width:100%, but read back by tests/consumers).
        if (this._container) {
            this._container.style.width = width + 'px';
        }
        if (this._map) {
            this._map.invalidateSize(false);
        }
    }
    _changeHeight(height) {
        // Modify the :host rule in our dedicated adopted stylesheet so it overrides
        // the component's default size while still allowing author light-DOM CSS to win.
        if (this._sizeStyleSheet) {
            this._sizeStyleSheet.cssRules[0].style.height = height + 'px';
        }
        // Also record it on the container inline style (visually overridden by
        // .leaflet-container height:100%, but read back by tests/consumers).
        if (this._container) {
            this._container.style.height = height + 'px';
        }
        if (this._map) {
            this._map.invalidateSize(false);
        }
    }
    _updateMapCenter() {
        // The attributes follow the map once it moves (lat, lon and zoom read
        // them).
        if (this._map) {
            const center = this._map.getCenter();
            this.el.setAttribute('lat', String(center.lat));
            this.el.setAttribute('lon', String(center.lng));
            this.el.setAttribute('zoom', String(this._map.getZoom()));
        }
    }
    _resetHistory() {
        this._history = [];
        this._historyIndex = -1;
        this._traversalCall = false;
        // weird but ok (original comment)
        this._addToHistory();
    }
    _addToHistory() {
        // this._traversalCall tracks how many consecutive moveends to ignore from history
        // Check if we should ignore this moveend event due to programmatic navigation
        if (this._traversalCall && this._traversalCall > 0) {
            this._traversalCall--;
            return; // Don't add to history during back/forward/reload operations
        }
        let mapLocation = this._map.getPixelBounds().getCenter();
        let location = {
            zoom: this._map.getZoom(),
            x: mapLocation.x,
            y: mapLocation.y
        };
        this._historyIndex++;
        this._history.splice(this._historyIndex, 0, location);
        // Remove future history when adding new location while in middle of history
        if (this._historyIndex + 1 !== this._history.length) {
            this._history.length = this._historyIndex + 1;
        }
        // Update context menu button states based on history position
        this._updateNavigationControls();
        // Sync updated history properties to element for MapML controls
        this.el._history = this._history;
        this.el._historyIndex = this._historyIndex;
    }
    _updateNavigationControls() {
        // Centralize navigation control state management
        const canGoBack = this._historyIndex > 0;
        const canGoForward = this._historyIndex < this._history.length - 1;
        const canReload = this._historyIndex > 0;
        // Update context menu items
        this._map.contextMenu.toggleContextMenuItem('Back', canGoBack ? 'enabled' : 'disabled');
        this._map.contextMenu.toggleContextMenuItem('Forward', canGoForward ? 'enabled' : 'disabled');
        this._map.contextMenu.toggleContextMenuItem('Reload', canReload ? 'enabled' : 'disabled');
        // Update reload button
        if (canReload) {
            this._reloadButton?.enable();
        }
        else {
            this._reloadButton?.disable();
        }
    }
    /**
     * Navigate back in map history
     */
    back() {
        if (this._historyIndex <= 0)
            return;
        let curr = this._history[this._historyIndex];
        this._historyIndex--;
        let prev = this._history[this._historyIndex];
        // Set traversal call count based on operations needed
        if (prev.zoom !== curr.zoom) {
            this._traversalCall = 2; // panBy + setZoom
            let currScale = this._map.options.crs.scale(curr.zoom);
            let prevScale = this._map.options.crs.scale(prev.zoom);
            let scale = currScale / prevScale;
            this._map.panBy([prev.x * scale - curr.x, prev.y * scale - curr.y], { animate: false });
            this._map.setZoom(prev.zoom);
        }
        else {
            this._traversalCall = 1; // panBy only
            this._map.panBy([prev.x - curr.x, prev.y - curr.y]);
        }
        // Update controls immediately (don't wait for moveend)
        this._updateNavigationControls();
        // Sync to element
        this.el._historyIndex = this._historyIndex;
    }
    /**
     * Allows user to move forward in history
     */
    forward() {
        let history = this._history;
        let curr = history[this._historyIndex];
        if (this._historyIndex < history.length - 1) {
            this._map.contextMenu.toggleContextMenuItem('Back', 'enabled');
            this._historyIndex++;
            let next = history[this._historyIndex];
            // Disable forward contextmenu item when at the end of history
            if (this._historyIndex === history.length - 1) {
                this._map.contextMenu.toggleContextMenuItem('Forward', 'disabled');
            }
            if (next.zoom !== curr.zoom) {
                this._traversalCall = 2;
                let currScale = this._map.options.crs.scale(curr.zoom);
                let nextScale = this._map.options.crs.scale(next.zoom);
                let scale = currScale / nextScale;
                this._map.panBy([next.x * scale - curr.x, next.y * scale - curr.y], { animate: false });
                this._map.setZoom(next.zoom);
            }
            else {
                this._traversalCall = 1;
                this._map.panBy([next.x - curr.x, next.y - curr.y]);
            }
            // Update controls immediately (don't wait for moveend)
            this._updateNavigationControls();
            // Sync to element
            this.el._historyIndex = this._historyIndex;
        }
    }
    /**
     * Allows the user to reload/reset the map's location to its initial location
     * and reset the history to the initial state
     */
    reload() {
        if (this._history.length === 0)
            return;
        let initialLocation = this._history[0]; // Get initial location
        let curr = {
            zoom: this._map.getZoom(),
            x: this._map.getPixelBounds().getCenter().x,
            y: this._map.getPixelBounds().getCenter().y
        };
        // Reset history completely - this is the key change
        this._history = [initialLocation]; // Keep only the initial location
        this._historyIndex = 0; // Set to the only remaining entry
        // Set traversal call count based on operations needed
        if (initialLocation.zoom !== curr.zoom) {
            this._traversalCall = 2; // panBy + setZoom
            let currScale = this._map.options.crs.scale(curr.zoom);
            let initScale = this._map.options.crs.scale(initialLocation.zoom);
            let scale = currScale / initScale;
            this._map.panBy([initialLocation.x * scale - curr.x, initialLocation.y * scale - curr.y], { animate: false });
            this._map.setZoom(initialLocation.zoom);
        }
        else {
            this._traversalCall = 1; // panBy only
            this._map.panBy([initialLocation.x - curr.x, initialLocation.y - curr.y]);
        }
        // Update controls immediately - now with reset history state
        this._updateNavigationControls();
        // Sync reset history to element
        this.el._history = this._history;
        this.el._historyIndex = this._historyIndex;
        this._map.getContainer().focus();
    }
    /**
     * Internal method to toggle fullscreen (used by MapML context menu)
     */
    _toggleFullScreen() {
        this._map.toggleFullscreen();
    }
    /**
     * Open the map source in a new window
     */
    viewSource() {
        let blob = new Blob([this._source], { type: 'text/plain' }), url = URL.createObjectURL(blob);
        window.open(url);
        URL.revokeObjectURL(url);
    }
    /**
     * Zoom the map to a specific location and zoom level
     * @param lat - Latitude coordinate
     * @param lon - Longitude coordinate
     * @param zoom - Zoom level (optional, defaults to current zoom)
     */
    zoomToExtent(west, south, east, north) {
        if (!this._map) {
            console.warn('Map is not initialized. Cannot zoom to extent.');
            return;
        }
        this._map.fitBounds(latLngBounds([+south, +west], [+north, +east]));
        this._updateMapCenter();
    }
    zoomTo(lat, lon, zoom) {
        // Ensure map is initialized before attempting to zoom
        if (!this._map) {
            console.warn('Map is not initialized. Cannot zoom to location.');
            return;
        }
        // Convert zoom to number if provided, otherwise use current zoom
        const targetZoom = (zoom !== undefined && Number.isInteger(+zoom)) ? +zoom : this.zoom;
        // Create LatLng object for the target location
        const location = new LatLng(+lat, +lon);
        // Set the map view to the new location and zoom
        this._map.setView(location, targetZoom);
        // Update the component properties to reflect the new state
        // This matches the behavior in the original mapml-viewer.js
        // this.zoom = targetZoom;
        // this.lat = location.lat;
        // this.lon = location.lng;
        // The moveend event will fire automatically and:
        // 1. Call _updateMapCenter() to sync lat/lon/zoom props
        // 2. Call _addToHistory() to update the history stack
        // 3. Update context menu button states
    }
    async whenProjectionDefined(projection) {
        // As MapML.js: wait (up to 5 seconds) for a projection that a script may
        // define after the viewer has been parsed.
        return new Promise((resolve, reject) => {
            let interval, failureTimer;
            if (window.M[projection]) {
                resolve();
            }
            else {
                interval = setInterval(testForProjection, 200, projection);
                failureTimer = setTimeout(projectionNotDefined, 5000);
            }
            function testForProjection(p) {
                if (window.M[p]) {
                    clearInterval(interval);
                    clearTimeout(failureTimer);
                    resolve();
                }
            }
            function projectionNotDefined() {
                clearInterval(interval);
                clearTimeout(failureTimer);
                reject('Timeout reached waiting for projection to be defined');
            }
        });
    }
    defineCustomProjection(jsonTemplate) {
        return window.M.defineCustomProjection(jsonTemplate);
    }
    /**
     * Promise-based method to wait until map is ready
     * Returns a promise that resolves when the map is fully initialized
     */
    async whenReady() {
        return new Promise((resolve, reject) => {
            let interval, failureTimer;
            if (this.el._map) {
                resolve();
            }
            else {
                let viewer = this.el;
                interval = setInterval(testForMap, 200, viewer);
                failureTimer = setTimeout(mapNotDefined, 5000);
            }
            function testForMap(viewer) {
                if (viewer._map) {
                    clearInterval(interval);
                    clearTimeout(failureTimer);
                    resolve();
                }
            }
            function mapNotDefined() {
                clearInterval(interval);
                clearTimeout(failureTimer);
                reject('Timeout reached waiting for map to be ready');
            }
        });
    }
    /**
     * Promise-based method to wait until all layers are ready
     * Returns a promise that resolves when all child layers are fully initialized
     */
    async whenLayersReady() {
        let layersReady = [];
        // Get all map-layer child elements
        const layers = this.el.querySelectorAll('map-layer');
        for (let i = 0; i < layers.length; i++) {
            const layer = layers[i];
            if (layer.whenReady) {
                layersReady.push(layer.whenReady());
            }
        }
        // The map's zoom range is its layers': set it before whoever waits for
        // them goes on. Each whenReady() settles on its own, so a page's wait
        // could otherwise end before the map has the range, and a zoomToExtent()
        // or zoomTo() then went past the layers' zooms.
        const results = await Promise.allSettled(layersReady);
        this._setMapMinAndMaxZoom();
        return results;
    }
    _setMapMinAndMaxZoom() {
        if (!this._map)
            return;
        this._map.setMaxZoom(this.extent.zoom.maxZoom);
        this._map.setMinZoom(this.extent.zoom.minZoom);
    }
    /**
     * Convert GeoJSON to MapML and append as a layer
     * @param json - GeoJSON object (FeatureCollection, Feature, or Geometry)
     * @param options - Conversion options:
     *   - label: Layer label (defaults to json.name, json.title, or locale default)
     *   - projection: Target projection (defaults to map's projection)
     *   - caption: Feature caption property name or function
     *   - properties: Custom properties handling (function, string, or HTMLElement)
     *   - geometryFunction: Custom geometry processing function
     * @returns The created map-layer element
     */
    geojson2mapml(json, options = {}) {
        // Use current map projection if not specified
        if (options.projection === undefined) {
            options.projection = this.projection;
        }
        // Call Util.geojson2mapml to create the layer element
        let geojsonLayer = Util.geojson2mapml(json, options);
        // Append the layer to the map
        this.el.appendChild(geojsonLayer);
        return geojsonLayer;
    }
    render() {
        return null;
    }
    static get is() { return "gcds-ext-map"; }
    static get encapsulation() { return "shadow"; }
    static get originalStyleUrls() {
        return {
            "$": ["gcds-ext-map.css"]
        };
    }
    static get styleUrls() {
        return {
            "$": ["gcds-ext-map.css"]
        };
    }
    static get properties() {
        return {
            "lat": {
                "type": "number",
                "mutable": true,
                "complexType": {
                    "original": "number",
                    "resolved": "number",
                    "references": {}
                },
                "required": false,
                "optional": false,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": true,
                "setter": true,
                "reflect": false,
                "attribute": "lat"
            },
            "lon": {
                "type": "number",
                "mutable": true,
                "complexType": {
                    "original": "number",
                    "resolved": "number",
                    "references": {}
                },
                "required": false,
                "optional": false,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": true,
                "setter": true,
                "reflect": false,
                "attribute": "lon"
            },
            "zoom": {
                "type": "number",
                "mutable": true,
                "complexType": {
                    "original": "number",
                    "resolved": "number",
                    "references": {}
                },
                "required": false,
                "optional": false,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": true,
                "setter": true,
                "reflect": false,
                "attribute": "zoom"
            },
            "projection": {
                "type": "string",
                "mutable": true,
                "complexType": {
                    "original": "string",
                    "resolved": "string",
                    "references": {}
                },
                "required": false,
                "optional": true,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": false,
                "setter": false,
                "reflect": false,
                "attribute": "projection",
                "defaultValue": "'OSMTILE'"
            },
            "controls": {
                "type": "boolean",
                "mutable": false,
                "complexType": {
                    "original": "boolean",
                    "resolved": "boolean",
                    "references": {}
                },
                "required": false,
                "optional": false,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": false,
                "setter": false,
                "reflect": true,
                "attribute": "controls",
                "defaultValue": "false"
            },
            "static": {
                "type": "boolean",
                "mutable": false,
                "complexType": {
                    "original": "boolean",
                    "resolved": "boolean",
                    "references": {}
                },
                "required": false,
                "optional": true,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": false,
                "setter": false,
                "reflect": true,
                "attribute": "static",
                "defaultValue": "false"
            },
            "_controlslist": {
                "type": "string",
                "mutable": false,
                "complexType": {
                    "original": "string",
                    "resolved": "string",
                    "references": {}
                },
                "required": false,
                "optional": true,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": false,
                "setter": false,
                "reflect": true,
                "attribute": "controlslist"
            },
            "_featureindex": {
                "type": "string",
                "mutable": false,
                "complexType": {
                    "original": "string",
                    "resolved": "string",
                    "references": {}
                },
                "required": false,
                "optional": true,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": false,
                "setter": false,
                "reflect": false,
                "attribute": "featureindex"
            },
            "locale": {
                "type": "any",
                "mutable": true,
                "complexType": {
                    "original": "any",
                    "resolved": "any",
                    "references": {}
                },
                "required": false,
                "optional": true,
                "docs": {
                    "tags": [],
                    "text": ""
                },
                "getter": false,
                "setter": false,
                "reflect": false,
                "attribute": "locale"
            }
        };
    }
    static get methods() {
        return {
            "whenProjectionDefined": {
                "complexType": {
                    "signature": "(projection: string) => Promise<void>",
                    "parameters": [{
                            "name": "projection",
                            "type": "string",
                            "docs": ""
                        }],
                    "references": {
                        "Promise": {
                            "location": "global",
                            "id": "global::Promise"
                        }
                    },
                    "return": "Promise<void>"
                },
                "docs": {
                    "text": "",
                    "tags": []
                }
            },
            "whenReady": {
                "complexType": {
                    "signature": "() => Promise<void>",
                    "parameters": [],
                    "references": {
                        "Promise": {
                            "location": "global",
                            "id": "global::Promise"
                        }
                    },
                    "return": "Promise<void>"
                },
                "docs": {
                    "text": "Promise-based method to wait until map is ready\nReturns a promise that resolves when the map is fully initialized",
                    "tags": []
                }
            },
            "whenLayersReady": {
                "complexType": {
                    "signature": "() => Promise<PromiseSettledResult<void>[]>",
                    "parameters": [],
                    "references": {
                        "Promise": {
                            "location": "global",
                            "id": "global::Promise"
                        },
                        "PromiseSettledResult": {
                            "location": "global",
                            "id": "global::PromiseSettledResult"
                        }
                    },
                    "return": "Promise<PromiseSettledResult<void>[]>"
                },
                "docs": {
                    "text": "Promise-based method to wait until all layers are ready\nReturns a promise that resolves when all child layers are fully initialized",
                    "tags": []
                }
            }
        };
    }
    static get elementRef() { return "el"; }
    static get watchers() {
        return [{
                "propName": "controls",
                "methodName": "controlsChanged"
            }, {
                "propName": "_controlslist",
                "methodName": "controlsListChanged"
            }, {
                "propName": "_featureindex",
                "methodName": "featureIndexAttributeChanged"
            }, {
                "propName": "projection",
                "methodName": "projectionChanged"
            }, {
                "propName": "static",
                "methodName": "staticChanged"
            }];
    }
}
