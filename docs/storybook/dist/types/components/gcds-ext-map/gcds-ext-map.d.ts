import { DOMTokenList } from '../utils/mapml/DOMTokenList.js';
import '../utils/mapml/control/AttributionButton.js';
import '../utils/mapml/handlers/ContextMenu.js';
import '../utils/mapml/handlers/AnnounceMovement.js';
import '../utils/mapml/handlers/keyboard.js';
import '../utils/mapml/handlers/FeatureIndex.js';
export declare class GcdsExtMap {
    el: HTMLElement;
    get lat(): number;
    set lat(val: number);
    get lon(): number;
    set lon(val: number);
    get zoom(): number;
    set zoom(val: number);
    projection?: string;
    controls: boolean;
    static?: boolean;
    _controlslist?: string;
    _featureindex?: string;
    locale?: any;
    _controlsList: DOMTokenList;
    _source: string;
    _history: any[];
    _historyIndex: number;
    _traversalCall: number | false;
    private _map;
    private _container;
    private mapCaptionObserver;
    private _featureIndexOverlay;
    private _featureIndexActive;
    private _relayMapFocus;
    private _zoomControl;
    private _layerControl;
    private _reloadButton;
    private _fullScreenControl;
    private _geolocationButton;
    private _scaleBar;
    private _searchButton;
    private _staticButton;
    private _featureIndexControl;
    private _sizeStyleSheet;
    private _hideElementsStyle;
    private _isInitialized;
    private _debug;
    private _restoringProjection;
    private _crosshair;
    private _boundDropHandler;
    private _boundDragoverHandler;
    private _boundKeydownHandler;
    private _boundFullscreenChangeHandler;
    controlsChanged(newValue: boolean): void;
    controlsListChanged(newValue: string): void;
    featureIndexAttributeChanged(newValue: string | null): void;
    get featureIndex(): boolean;
    set featureIndex(value: boolean);
    get controlsList(): DOMTokenList;
    set controlsList(value: string | null);
    projectionChanged(newValue: string, oldValue: string): Promise<void>;
    get extent(): any;
    getWidth(): number;
    getHeight(): number;
    staticChanged(): void;
    componentWillLoad(): void;
    connectedCallback(): Promise<void>;
    _setLocale(): void;
    _initShadowRoot(): void;
    _createMap(): void;
    disconnectedCallback(): void;
    _createControls(): void;
    _setFeatureIndex(on: boolean): void;
    _toggleControls(): void;
    _hideControls(): void;
    _showControls(): void;
    _deleteControls(): void;
    _setControlsVisibility(control: any, hide: any): void;
    _toggleStatic(): void;
    _removeEvents(): void;
    _setUpEvents(): void;
    _dropHandler(event: DragEvent): void;
    _dragoverHandler(event: DragEvent): void;
    /**
     * Toggle debug overlay on the map
     */
    toggleDebug(): void;
    locate(options?: any): void;
    _changeWidth(width: number | string): void;
    _changeHeight(height: number | string): void;
    _updateMapCenter(): void;
    _resetHistory(): void;
    _addToHistory(): void;
    private _updateNavigationControls;
    /**
     * Navigate back in map history
     */
    back(): void;
    /**
     * Allows user to move forward in history
     */
    forward(): void;
    /**
     * Allows the user to reload/reset the map's location to its initial location
     * and reset the history to the initial state
     */
    reload(): void;
    /**
     * Internal method to toggle fullscreen (used by MapML context menu)
     */
    private _toggleFullScreen;
    /**
     * Open the map source in a new window
     */
    viewSource(): void;
    /**
     * Zoom the map to a specific location and zoom level
     * @param lat - Latitude coordinate
     * @param lon - Longitude coordinate
     * @param zoom - Zoom level (optional, defaults to current zoom)
     */
    zoomToExtent(west: number, south: number, east: number, north: number): void;
    zoomTo(lat: number, lon: number, zoom?: number): void;
    whenProjectionDefined(projection: string): Promise<void>;
    defineCustomProjection(jsonTemplate: any): any;
    /**
     * Promise-based method to wait until map is ready
     * Returns a promise that resolves when the map is fully initialized
     */
    whenReady(): Promise<void>;
    /**
     * Promise-based method to wait until all layers are ready
     * Returns a promise that resolves when all child layers are fully initialized
     */
    whenLayersReady(): Promise<PromiseSettledResult<void>[]>;
    _setMapMinAndMaxZoom(): void;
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
    geojson2mapml(json: any, options?: any): HTMLElement;
    render(): any;
}
