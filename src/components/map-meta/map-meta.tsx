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

import { Component, Element } from '@stencil/core';

// name and content are defined on the element class in mapml-globals.js.
@Component({ 
  tag: 'map-meta',
  shadow: false
})
export class MapMeta {
  @Element() el: HTMLElement;

  connectedCallback() {}
  disconnectedCallback() {}

  render() {
    return null;
  }
}
