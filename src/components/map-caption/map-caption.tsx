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
import { isMapElement } from '../utils/mapml/mapElement.js';

/* 
implemented for both mapml-viewer and web-map; however web-map does not focus on map element in the browser resulting in NVDA 
not being able to read out map-caption and stating that it's an interactive map region
*/
@Component({
  tag: 'map-caption',
  shadow: false
})
export class MapCaption {
  @Element() el: HTMLElement;

  observer: MutationObserver;

  connectedCallback() {
    if (
      isMapElement(this.el.parentElement)
    ) {
      // Wait a tick for Stencil to finish rendering/hydrating the element's content
      setTimeout(() => {
        // Only the first map-caption child should manage the aria-label
        const firstMapCaption = this.el.parentElement.querySelector('map-caption');
        const isFirstCaption = firstMapCaption === (this.el as any);
        
        if (!isFirstCaption) {
          // Not the first caption, don't set up observer or aria-label
          return;
        }
        
        // calls MutationObserver; needed to observe changes to content between <map-caption> tags and update to aria-label
        let mapcaption = this.el.innerText;

        this.observer = new MutationObserver(() => {
          let mapcaptionupdate = this.el.innerText;

          if (mapcaptionupdate !== mapcaption) {
            this.el.parentElement.setAttribute('aria-label', mapcaptionupdate);
            mapcaption = mapcaptionupdate;
          }
        });

        this.observer.observe(this.el, {
          characterData: true,
          subtree: true,
          attributes: true,
          childList: true
        });

        // don't change aria-label if one already exists from user  (checks when element is first created)
        if (!this.el.parentElement.hasAttribute('aria-label')) {
          const ariaLabel = this.el.innerText;
          this.el.parentElement.setAttribute('aria-label', ariaLabel);
        }
      }, 0);
    }
  }

  disconnectedCallback() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  render() {
    return null;
  }
}
