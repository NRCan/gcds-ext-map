'use strict';

var index = require('./index-Ce0UgXpt.js');
var locale = require('./locale-_ZeaqKPy.js');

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

var Options = {
  featureIndexOverlayOption: false,
  announceMovement: false,
  announceScale: { metric: true, imperial: false },
  defaultExtCoor: 'pcrs',
  defaultLocCoor: 'gcrs',
  locale: locale.locale,
  localeFr: locale.localeFr
};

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
function mapmlGlobals () {
    (function (window, document, undefined$1) {
        let M = {};
        window.M = M;
        M.mime = 'text/mapml';
        let mapOptions = document.head.querySelector('map-options');
        // key fact is that M.options now refers to the Options object, it's not copied
        M.options = Options;
        // make a DEEP copy of the default locale strings under a new name localeEn
        // to support gcds-ext-map
        M.options.localeEn = JSON.parse(JSON.stringify(Options.locale));
        // if there's a locale field in mapOptions.innerHTML, it will overwrite the
        //field of the same name in M.options
        if (mapOptions) {
            let options = JSON.parse(mapOptions.innerHTML);
            // a message the page's locale lacks keeps its English one
            if (options.locale)
                options.locale = Object.assign({}, M.options.localeEn, options.locale);
            M.options = Object.assign(M.options, options);
        }
        // see https://leafletjs.com/reference-1.5.0.html#crs-l-crs-base
        // "new classes can't inherit from (CRS), and methods can't be added
        // to (CRS.anything) with the include function
        // so we'll use the options property as a way to integrate needed
        // properties and methods...
        M.WGS84 = new index.Proj.CRS('EPSG:4326', '+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs ', {
            origin: [-180, 90],
            bounds: index.leafletSrcExports.bounds([
                [-180, -90],
                [180, 90]
            ]),
            resolutions: [
                0.703125, 0.3515625, 0.17578125, 0.087890625, 0.0439453125,
                0.02197265625, 0.010986328125, 0.0054931640625, 0.00274658203125,
                0.001373291015625, 0.0006866455078125, 0.0003433227539062,
                0.0001716613769531, 0.0000858306884766, 0.0000429153442383,
                0.0000214576721191, 0.0000107288360596, 0.0000053644180298,
                0.0000026822090149, 0.0000013411045074, 0.0000006705522537,
                0.0000003352761269
            ],
            crs: {
                tcrs: {
                    horizontal: {
                        name: 'x',
                        min: 0,
                        max: (zoom) => Math.round(M.WGS84.options.bounds.getSize().x /
                            M.WGS84.options.resolutions[zoom])
                    },
                    vertical: {
                        name: 'y',
                        min: 0,
                        max: (zoom) => Math.round(M.WGS84.options.bounds.getSize().y /
                            M.WGS84.options.resolutions[zoom])
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([
                        M.WGS84.options.crs.tcrs.horizontal.min,
                        M.WGS84.options.crs.tcrs.vertical.min
                    ], [
                        M.WGS84.options.crs.tcrs.horizontal.max(zoom),
                        M.WGS84.options.crs.tcrs.vertical.max(zoom)
                    ])
                },
                pcrs: {
                    horizontal: {
                        name: 'easting',
                        get min() {
                            return M.WGS84.options.bounds.min.x;
                        },
                        get max() {
                            return M.WGS84.options.bounds.max.x;
                        }
                    },
                    vertical: {
                        name: 'northing',
                        get min() {
                            return M.WGS84.options.bounds.min.y;
                        },
                        get max() {
                            return M.WGS84.options.bounds.max.y;
                        }
                    },
                    get bounds() {
                        return M.WGS84.options.bounds;
                    }
                },
                gcrs: {
                    horizontal: {
                        name: 'longitude',
                        // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                        min: -180,
                        max: 180.0
                    },
                    vertical: {
                        name: 'latitude',
                        // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                        min: -90,
                        max: 90.0
                    },
                    get bounds() {
                        return index.leafletSrcExports.latLngBounds([
                            M.WGS84.options.crs.gcrs.vertical.min,
                            M.WGS84.options.crs.gcrs.horizontal.min
                        ], [
                            M.WGS84.options.crs.gcrs.vertical.max,
                            M.WGS84.options.crs.gcrs.horizontal.max
                        ]);
                    }
                },
                map: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: (map) => map.getSize().x
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: (map) => map.getSize().y
                    },
                    bounds: (map) => index.leafletSrcExports.bounds(index.leafletSrcExports.point([0, 0]), map.getSize())
                },
                tile: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: 256
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: 256
                    },
                    get bounds() {
                        return index.leafletSrcExports.bounds([
                            M.WGS84.options.crs.tile.horizontal.min,
                            M.WGS84.options.crs.tile.vertical.min
                        ], [
                            M.WGS84.options.crs.tile.horizontal.max,
                            M.WGS84.options.crs.tile.vertical.max
                        ]);
                    }
                },
                tilematrix: {
                    horizontal: {
                        name: 'column',
                        min: 0,
                        max: (zoom) => Math.round(M.WGS84.options.crs.tcrs.horizontal.max(zoom) /
                            M.WGS84.options.crs.tile.bounds.getSize().x)
                    },
                    vertical: {
                        name: 'row',
                        min: 0,
                        max: (zoom) => Math.round(M.WGS84.options.crs.tcrs.vertical.max(zoom) /
                            M.WGS84.options.crs.tile.bounds.getSize().y)
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([
                        M.WGS84.options.crs.tilematrix.horizontal.min,
                        M.WGS84.options.crs.tilematrix.vertical.min
                    ], [
                        M.WGS84.options.crs.tilematrix.horizontal.max(zoom),
                        M.WGS84.options.crs.tilematrix.vertical.max(zoom)
                    ])
                }
            }
        });
        M.CBMTILE = new index.Proj.CRS('EPSG:3978', '+proj=lcc +lat_1=49 +lat_2=77 +lat_0=49 +lon_0=-95 +x_0=0 +y_0=0 +ellps=GRS80 +datum=NAD83 +units=m +no_defs', {
            origin: [-34655800, 39310000],
            bounds: index.leafletSrcExports.bounds([
                [-34655800, -39e6],
                [10000000, 39310000]
            ]),
            resolutions: [
                38364.660062653464, 22489.62831258996, 13229.193125052918,
                7937.5158750317505, 4630.2175937685215, 2645.8386250105837,
                1587.5031750063501, 926.0435187537042, 529.1677250021168,
                317.50063500127004, 185.20870375074085, 111.12522225044451,
                66.1459656252646, 38.36466006265346, 22.48962831258996,
                13.229193125052918, 7.9375158750317505, 4.6302175937685215,
                2.6458386250105836, 1.5875031750063502, 0.92604351875370428,
                0.52916772500211673, 0.31750063500127002, 0.18520870375074083,
                0.11112522225044451, 0.066145965625264591
            ],
            crs: {
                tcrs: {
                    horizontal: {
                        name: 'x',
                        min: 0,
                        max: (zoom) => Math.round(M.CBMTILE.options.bounds.getSize().x /
                            M.CBMTILE.options.resolutions[zoom])
                    },
                    vertical: {
                        name: 'y',
                        min: 0,
                        max: (zoom) => Math.round(M.CBMTILE.options.bounds.getSize().y /
                            M.CBMTILE.options.resolutions[zoom])
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([
                        M.CBMTILE.options.crs.tcrs.horizontal.min,
                        M.CBMTILE.options.crs.tcrs.vertical.min
                    ], [
                        M.CBMTILE.options.crs.tcrs.horizontal.max(zoom),
                        M.CBMTILE.options.crs.tcrs.vertical.max(zoom)
                    ])
                },
                pcrs: {
                    horizontal: {
                        name: 'easting',
                        get min() {
                            return M.CBMTILE.options.bounds.min.x;
                        },
                        get max() {
                            return M.CBMTILE.options.bounds.max.x;
                        }
                    },
                    vertical: {
                        name: 'northing',
                        get min() {
                            return M.CBMTILE.options.bounds.min.y;
                        },
                        get max() {
                            return M.CBMTILE.options.bounds.max.y;
                        }
                    },
                    get bounds() {
                        return M.CBMTILE.options.bounds;
                    }
                },
                gcrs: {
                    horizontal: {
                        name: 'longitude',
                        // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                        min: -141.01,
                        max: -47.74
                    },
                    vertical: {
                        name: 'latitude',
                        // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                        min: 40.04,
                        max: 86.46
                    },
                    get bounds() {
                        return index.leafletSrcExports.latLngBounds([
                            M.CBMTILE.options.crs.gcrs.vertical.min,
                            M.CBMTILE.options.crs.gcrs.horizontal.min
                        ], [
                            M.CBMTILE.options.crs.gcrs.vertical.max,
                            M.CBMTILE.options.crs.gcrs.horizontal.max
                        ]);
                    }
                },
                map: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: (map) => map.getSize().x
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: (map) => map.getSize().y
                    },
                    bounds: (map) => index.leafletSrcExports.bounds(index.leafletSrcExports.point([0, 0]), map.getSize())
                },
                tile: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: 256
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: 256
                    },
                    get bounds() {
                        return index.leafletSrcExports.bounds([
                            M.CBMTILE.options.crs.tile.horizontal.min,
                            M.CBMTILE.options.crs.tile.vertical.min
                        ], [
                            M.CBMTILE.options.crs.tile.horizontal.max,
                            M.CBMTILE.options.crs.tile.vertical.max
                        ]);
                    }
                },
                tilematrix: {
                    horizontal: {
                        name: 'column',
                        min: 0,
                        max: (zoom) => Math.round(M.CBMTILE.options.crs.tcrs.horizontal.max(zoom) /
                            M.CBMTILE.options.crs.tile.bounds.getSize().x)
                    },
                    vertical: {
                        name: 'row',
                        min: 0,
                        max: (zoom) => Math.round(M.CBMTILE.options.crs.tcrs.vertical.max(zoom) /
                            M.CBMTILE.options.crs.tile.bounds.getSize().y)
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([0, 0], [
                        M.CBMTILE.options.crs.tilematrix.horizontal.max(zoom),
                        M.CBMTILE.options.crs.tilematrix.vertical.max(zoom)
                    ])
                }
            }
        });
        M.APSTILE = new index.Proj.CRS('EPSG:5936', '+proj=stere +lat_0=90 +lat_ts=50 +lon_0=-150 +k=0.994 +x_0=2000000 +y_0=2000000 +datum=WGS84 +units=m +no_defs', {
            origin: [-28567784.109255, 3.2567784109255e7],
            bounds: index.leafletSrcExports.bounds([
                [-28567784.109254867, -28567784.109254755],
                [32567784.109255023, 32567784.10925506]
            ]),
            resolutions: [
                238810.813354, 119405.406677, 59702.7033384999, 29851.3516692501,
                14925.675834625, 7462.83791731252, 3731.41895865639, 1865.70947932806,
                932.854739664032, 466.427369832148, 233.213684916074, 116.606842458037,
                58.3034212288862, 29.1517106145754, 14.5758553072877, 7.28792765351156,
                3.64396382688807, 1.82198191331174, 0.910990956788164, 0.45549547826179
            ],
            crs: {
                tcrs: {
                    horizontal: {
                        name: 'x',
                        min: 0,
                        max: (zoom) => Math.round(M.APSTILE.options.bounds.getSize().x /
                            M.APSTILE.options.resolutions[zoom])
                    },
                    vertical: {
                        name: 'y',
                        min: 0,
                        max: (zoom) => Math.round(M.APSTILE.options.bounds.getSize().y /
                            M.APSTILE.options.resolutions[zoom])
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([
                        M.APSTILE.options.crs.tcrs.horizontal.min,
                        M.APSTILE.options.crs.tcrs.vertical.min
                    ], [
                        M.APSTILE.options.crs.tcrs.horizontal.max(zoom),
                        M.APSTILE.options.crs.tcrs.vertical.max(zoom)
                    ])
                },
                pcrs: {
                    horizontal: {
                        name: 'easting',
                        get min() {
                            return M.APSTILE.options.bounds.min.x;
                        },
                        get max() {
                            return M.APSTILE.options.bounds.max.x;
                        }
                    },
                    vertical: {
                        name: 'northing',
                        get min() {
                            return M.APSTILE.options.bounds.min.y;
                        },
                        get max() {
                            return M.APSTILE.options.bounds.max.y;
                        }
                    },
                    get bounds() {
                        return M.APSTILE.options.bounds;
                    }
                },
                gcrs: {
                    horizontal: {
                        name: 'longitude',
                        // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                        min: -180,
                        max: 180.0
                    },
                    vertical: {
                        name: 'latitude',
                        // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                        min: 60.0,
                        max: 90.0
                    },
                    get bounds() {
                        return index.leafletSrcExports.latLngBounds([
                            M.APSTILE.options.crs.gcrs.vertical.min,
                            M.APSTILE.options.crs.gcrs.horizontal.min
                        ], [
                            M.APSTILE.options.crs.gcrs.vertical.max,
                            M.APSTILE.options.crs.gcrs.horizontal.max
                        ]);
                    }
                },
                map: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: (map) => map.getSize().x
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: (map) => map.getSize().y
                    },
                    bounds: (map) => index.leafletSrcExports.bounds(index.leafletSrcExports.point([0, 0]), map.getSize())
                },
                tile: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: 256
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: 256
                    },
                    get bounds() {
                        return index.leafletSrcExports.bounds([
                            M.APSTILE.options.crs.tile.horizontal.min,
                            M.APSTILE.options.crs.tile.vertical.min
                        ], [
                            M.APSTILE.options.crs.tile.horizontal.max,
                            M.APSTILE.options.crs.tile.vertical.max
                        ]);
                    }
                },
                tilematrix: {
                    horizontal: {
                        name: 'column',
                        min: 0,
                        max: (zoom) => Math.round(M.APSTILE.options.crs.tcrs.horizontal.max(zoom) /
                            M.APSTILE.options.crs.tile.bounds.getSize().x)
                    },
                    vertical: {
                        name: 'row',
                        min: 0,
                        max: (zoom) => Math.round(M.APSTILE.options.crs.tcrs.vertical.max(zoom) /
                            M.APSTILE.options.crs.tile.bounds.getSize().y)
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([0, 0], [
                        M.APSTILE.options.crs.tilematrix.horizontal.max(zoom),
                        M.APSTILE.options.crs.tilematrix.vertical.max(zoom)
                    ])
                }
            }
        });
        M.OSMTILE = index.leafletSrcExports.CRS.EPSG3857;
        index.leafletSrcExports.setOptions(M.OSMTILE, {
            origin: [-20037508.342787, 20037508.342787],
            bounds: index.leafletSrcExports.bounds([
                [-20037508.342787, -20037508.342787],
                [20037508.342787, 20037508.342787]
            ]),
            resolutions: [
                156543.0339, 78271.51695, 39135.758475, 19567.8792375, 9783.93961875,
                4891.969809375, 2445.9849046875, 1222.9924523438, 611.49622617188,
                305.74811308594, 152.87405654297, 76.437028271484, 38.218514135742,
                19.109257067871, 9.5546285339355, 4.7773142669678, 2.3886571334839,
                1.1943285667419, 0.59716428337097, 0.29858214168549, 0.14929107084274,
                0.074645535421371, 0.03732276771068573, 0.018661383855342865,
                0.009330691927671432495
            ],
            crs: {
                tcrs: {
                    horizontal: {
                        name: 'x',
                        min: 0,
                        max: (zoom) => Math.round(M.OSMTILE.options.bounds.getSize().x /
                            M.OSMTILE.options.resolutions[zoom])
                    },
                    vertical: {
                        name: 'y',
                        min: 0,
                        max: (zoom) => Math.round(M.OSMTILE.options.bounds.getSize().y /
                            M.OSMTILE.options.resolutions[zoom])
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([
                        M.OSMTILE.options.crs.tcrs.horizontal.min,
                        M.OSMTILE.options.crs.tcrs.vertical.min
                    ], [
                        M.OSMTILE.options.crs.tcrs.horizontal.max(zoom),
                        M.OSMTILE.options.crs.tcrs.vertical.max(zoom)
                    ])
                },
                pcrs: {
                    horizontal: {
                        name: 'easting',
                        get min() {
                            return M.OSMTILE.options.bounds.min.x;
                        },
                        get max() {
                            return M.OSMTILE.options.bounds.max.x;
                        }
                    },
                    vertical: {
                        name: 'northing',
                        get min() {
                            return M.OSMTILE.options.bounds.min.y;
                        },
                        get max() {
                            return M.OSMTILE.options.bounds.max.y;
                        }
                    },
                    get bounds() {
                        return M.OSMTILE.options.bounds;
                    }
                },
                gcrs: {
                    horizontal: {
                        name: 'longitude',
                        get min() {
                            return M.OSMTILE.unproject(M.OSMTILE.options.bounds.min).lng;
                        },
                        get max() {
                            return M.OSMTILE.unproject(M.OSMTILE.options.bounds.max).lng;
                        }
                    },
                    vertical: {
                        name: 'latitude',
                        get min() {
                            return M.OSMTILE.unproject(M.OSMTILE.options.bounds.min).lat;
                        },
                        get max() {
                            return M.OSMTILE.unproject(M.OSMTILE.options.bounds.max).lat;
                        }
                    },
                    get bounds() {
                        return index.leafletSrcExports.latLngBounds([
                            M.OSMTILE.options.crs.gcrs.vertical.min,
                            M.OSMTILE.options.crs.gcrs.horizontal.min
                        ], [
                            M.OSMTILE.options.crs.gcrs.vertical.max,
                            M.OSMTILE.options.crs.gcrs.horizontal.max
                        ]);
                    }
                },
                map: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: (map) => map.getSize().x
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: (map) => map.getSize().y
                    },
                    bounds: (map) => index.leafletSrcExports.bounds(index.leafletSrcExports.point([0, 0]), map.getSize())
                },
                tile: {
                    horizontal: {
                        name: 'i',
                        min: 0,
                        max: 256
                    },
                    vertical: {
                        name: 'j',
                        min: 0,
                        max: 256
                    },
                    get bounds() {
                        return index.leafletSrcExports.bounds([
                            M.OSMTILE.options.crs.tile.horizontal.min,
                            M.OSMTILE.options.crs.tile.vertical.min
                        ], [
                            M.OSMTILE.options.crs.tile.horizontal.max,
                            M.OSMTILE.options.crs.tile.vertical.max
                        ]);
                    }
                },
                tilematrix: {
                    horizontal: {
                        name: 'column',
                        min: 0,
                        max: (zoom) => Math.round(M.OSMTILE.options.crs.tcrs.horizontal.max(zoom) /
                            M.OSMTILE.options.crs.tile.bounds.getSize().x)
                    },
                    vertical: {
                        name: 'row',
                        min: 0,
                        max: (zoom) => Math.round(M.OSMTILE.options.crs.tcrs.vertical.max(zoom) /
                            M.OSMTILE.options.crs.tile.bounds.getSize().y)
                    },
                    bounds: (zoom) => index.leafletSrcExports.bounds([0, 0], [
                        M.OSMTILE.options.crs.tilematrix.horizontal.max(zoom),
                        M.OSMTILE.options.crs.tilematrix.vertical.max(zoom)
                    ])
                }
            }
        });
        M.geojson2mapml = index.Util.geojson2mapml;
        M.mapml2geojson = index.Util.mapml2geojson;
        // see https://leafletjs.com/examples/extending/extending-3-controls.html#handlers
        index.leafletSrcExports.Map.addInitHook('addHandler', 'query', index.QueryHandler);
        index.leafletSrcExports.Map.addInitHook('addHandler', 'contextMenu', index.ContextMenu);
        index.leafletSrcExports.Map.addInitHook('addHandler', 'announceMovement', index.AnnounceMovement);
        index.leafletSrcExports.Map.addInitHook('addHandler', 'featureIndex', index.FeatureIndex);
        // constants
        M.TILE_SIZE = 256;
        M.FALLBACK_PROJECTION = 'OSMTILE';
        M.FALLBACK_CS = 'TILEMATRIX';
        M.BLANK_TT_TREF = 'mapmltemplatedtileplaceholder';
        // this is for tests, all other modules import and use Util directly
        M.Util = index.Util;
        // Global API for defining custom projections
        M.defineCustomProjection = function (jsonTemplate) {
            let t = JSON.parse(jsonTemplate);
            if (t === undefined$1 ||
                !t.proj4string ||
                !t.projection ||
                !t.resolutions ||
                !t.origin ||
                !t.bounds)
                throw new Error('Incomplete TCRS Definition');
            if (t.projection.indexOf(':') >= 0)
                throw new Error('":" is not permitted in projection name');
            if (M[t.projection.toUpperCase()])
                return t.projection.toUpperCase();
            let tileSize = [256, 512, 1024, 2048, 4096].includes(t.tilesize)
                ? t.tilesize
                : M.TILE_SIZE;
            M[t.projection] = new index.Proj.CRS(t.projection, t.proj4string, {
                origin: t.origin,
                resolutions: t.resolutions,
                bounds: index.leafletSrcExports.bounds(t.bounds),
                crs: {
                    tcrs: {
                        horizontal: {
                            name: 'x',
                            min: 0,
                            max: (zoom) => Math.round(M[t.projection].options.bounds.getSize().x /
                                M[t.projection].options.resolutions[zoom])
                        },
                        vertical: {
                            name: 'y',
                            min: 0,
                            max: (zoom) => Math.round(M[t.projection].options.bounds.getSize().y /
                                M[t.projection].options.resolutions[zoom])
                        },
                        bounds: (zoom) => index.leafletSrcExports.bounds([
                            M[t.projection].options.crs.tcrs.horizontal.min,
                            M[t.projection].options.crs.tcrs.vertical.min
                        ], [
                            M[t.projection].options.crs.tcrs.horizontal.max(zoom),
                            M[t.projection].options.crs.tcrs.vertical.max(zoom)
                        ])
                    },
                    pcrs: {
                        horizontal: {
                            name: 'easting',
                            get min() {
                                return M[t.projection].options.bounds.min.x;
                            },
                            get max() {
                                return M[t.projection].options.bounds.max.x;
                            }
                        },
                        vertical: {
                            name: 'northing',
                            get min() {
                                return M[t.projection].options.bounds.min.y;
                            },
                            get max() {
                                return M[t.projection].options.bounds.max.y;
                            }
                        },
                        get bounds() {
                            return M[t.projection].options.bounds;
                        }
                    },
                    gcrs: {
                        horizontal: {
                            name: 'longitude',
                            // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                            get min() {
                                return M[t.projection].unproject(M.OSMTILE.options.bounds.min)
                                    .lng;
                            },
                            get max() {
                                return M[t.projection].unproject(M.OSMTILE.options.bounds.max)
                                    .lng;
                            }
                        },
                        vertical: {
                            name: 'latitude',
                            // set min/max axis values from EPSG registry area of use, retrieved 2019-07-25
                            get min() {
                                return M[t.projection].unproject(M.OSMTILE.options.bounds.min)
                                    .lat;
                            },
                            get max() {
                                return M[t.projection].unproject(M.OSMTILE.options.bounds.max)
                                    .lat;
                            }
                        },
                        get bounds() {
                            return index.leafletSrcExports.latLngBounds([
                                M[t.projection].options.crs.gcrs.vertical.min,
                                M[t.projection].options.crs.gcrs.horizontal.min
                            ], [
                                M[t.projection].options.crs.gcrs.vertical.max,
                                M[t.projection].options.crs.gcrs.horizontal.max
                            ]);
                        }
                    },
                    map: {
                        horizontal: {
                            name: 'i',
                            min: 0,
                            max: (map) => map.getSize().x
                        },
                        vertical: {
                            name: 'j',
                            min: 0,
                            max: (map) => map.getSize().y
                        },
                        bounds: (map) => index.leafletSrcExports.bounds([0, 0], map.getSize())
                    },
                    tile: {
                        horizontal: {
                            name: 'i',
                            min: 0,
                            max: tileSize
                        },
                        vertical: {
                            name: 'j',
                            min: 0,
                            max: tileSize
                        },
                        get bounds() {
                            return index.leafletSrcExports.bounds([
                                M[t.projection].options.crs.tile.horizontal.min,
                                M[t.projection].options.crs.tile.vertical.min
                            ], [
                                M[t.projection].options.crs.tile.horizontal.max,
                                M[t.projection].options.crs.tile.vertical.max
                            ]);
                        }
                    },
                    tilematrix: {
                        horizontal: {
                            name: 'column',
                            min: 0,
                            max: (zoom) => Math.round(M[t.projection].options.crs.tcrs.horizontal.max(zoom) /
                                M[t.projection].options.crs.tile.bounds.getSize().x)
                        },
                        vertical: {
                            name: 'row',
                            min: 0,
                            max: (zoom) => Math.round(M[t.projection].options.crs.tcrs.vertical.max(zoom) /
                                M[t.projection].options.crs.tile.bounds.getSize().y)
                        },
                        bounds: (zoom) => index.leafletSrcExports.bounds([
                            M[t.projection].options.crs.tilematrix.horizontal.min,
                            M[t.projection].options.crs.tilematrix.vertical.min
                        ], [
                            M[t.projection].options.crs.tilematrix.horizontal.max(zoom),
                            M[t.projection].options.crs.tilematrix.vertical.max(zoom)
                        ])
                    }
                }
            }); //creates crs using L.Proj
            M[t.projection.toUpperCase()] = M[t.projection]; //adds the projection uppercase to global M
            return t.projection;
        };
    })(window, document);
    // <map-a>'s href, target, type and inplace properties read and write its
    // attributes, as MapML.js's map-a.js does: "" when absent, and set at once.
    // Stencil @Props would give undefined and reflect only on the next render,
    // and an element not yet connected (whose component isn't loaded) would
    // have none, so they are defined on the element class itself.
    customElements.whenDefined('map-a').then((MapAElement) => {
        const stringAttribute = (name) => ({
            get() {
                return this.hasAttribute(name) ? this.getAttribute(name) : '';
            },
            set(value) {
                this.setAttribute(name, value);
            },
            configurable: true,
            enumerable: true
        });
        Object.defineProperties(MapAElement.prototype, {
            href: stringAttribute('href'),
            target: stringAttribute('target'),
            type: stringAttribute('type'),
            inplace: {
                get() {
                    return this.hasAttribute('inplace');
                },
                set(value) {
                    if (value)
                        this.setAttribute('inplace', '');
                    else
                        this.removeAttribute('inplace');
                },
                configurable: true,
                enumerable: true
            }
        });
    });
    // <map-meta>'s name and content properties read and write its attributes,
    // as MapML.js's map-meta.js does: null when absent, set at once, name only
    // to projection, extent, cs or zoom, and a cs meta's content only to a
    // coordinate system. Defined on the element class, as <map-a>'s above.
    customElements.whenDefined('map-meta').then((MapMetaElement) => {
        Object.defineProperties(MapMetaElement.prototype, {
            name: {
                get() {
                    return this.getAttribute('name');
                },
                set(val) {
                    if (['projection', 'extent', 'cs', 'zoom'].includes(val)) {
                        this.setAttribute('name', val);
                    }
                },
                configurable: true,
                enumerable: true
            },
            content: {
                get() {
                    return this.getAttribute('content');
                },
                set(val) {
                    if (this.name === 'cs' &&
                        !['tcrs', 'tilematrix', 'pcrs', 'gcrs', 'map', 'tile'].includes(val)) {
                        return;
                    }
                    this.setAttribute('content', val);
                },
                configurable: true,
                enumerable: true
            }
        });
    });
    // <map-layer>'s label property, as MapML.js's layer.js: the layer's name
    // once it has one, else the label attribute; set, it sets the attribute.
    // On the element class, as <map-a>'s above, so that a label set before the
    // layer is connected isn't lost.
    customElements.whenDefined('map-layer').then((MapLayerElement) => {
        Object.defineProperty(MapLayerElement.prototype, 'label', {
            get() {
                if (this._layer)
                    return this._layer.getName();
                return this.hasAttribute('label') ? this.getAttribute('label') : '';
            },
            set(val) {
                if (val) {
                    this.setAttribute('label', val);
                    if (this._layer)
                        this._layer.setName(val);
                }
            },
            configurable: true,
            enumerable: true
        });
    });
    // <map-link>'s type property, as MapML.js's map-link.js: the type
    // attribute, else image/*; set, it sets the attribute to text/mapml, an
    // image/ type or application/pmtiles (MapML.js's test of the last never
    // matches, by a slip in its parentheses). On the element class, as
    // <map-a>'s above, so that an unconnected link has it.
    customElements.whenDefined('map-link').then((MapLinkElement) => {
        Object.defineProperty(MapLinkElement.prototype, 'type', {
            get() {
                return this.getAttribute('type') || 'image/*';
            },
            set(val) {
                if (val === 'text/mapml' ||
                    val.startsWith('image/') ||
                    val === 'application/pmtiles') {
                    this.setAttribute('type', val);
                }
            },
            configurable: true,
            enumerable: true
        });
    });
    // A viewer's defineCustomProjection, as in MapML.js's mapml-viewer.js. It
    // is on the element class so that a viewer has it once its element is
    // defined: its component, which is lazily loaded, only exposes its API once
    // its map is created, and that waits for the viewer's projection, which a
    // page may define with this very method.
    customElements.whenDefined('gcds-ext-map').then((ViewerElement) => {
        Object.defineProperty(ViewerElement.prototype, 'defineCustomProjection', {
            value(jsonTemplate) {
                return window.M.defineCustomProjection(jsonTemplate);
            },
            writable: true,
            configurable: true
        });
    });
}

const appGlobalScript = mapmlGlobals || (() => {});
const globalScripts = appGlobalScript;

exports.globalScripts = globalScripts;
