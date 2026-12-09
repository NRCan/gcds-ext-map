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
import { Component, Prop, Element, Watch } from '@stencil/core';
import { MAP_ELEMENT_SELECTOR } from '../utils/mapml/mapElement.js';

@Component({
  tag: 'map-style',
  shadow: false
})
export class MapStyle {
  @Element() el: HTMLElement;

  @Prop({ reflect: true }) media?: string;

  private _mql: MediaQueryList | undefined;
  private _changeHandler: (() => void) | undefined;
  private _observer: MutationObserver | undefined;
  private styleElement: HTMLStyleElement | undefined;
  private _stylesheetHost: any;

  @Watch('media')
  async mediaChanged(newValue: string, oldValue: string) {
    if (oldValue !== newValue) {
      await this._registerMediaQuery(newValue);
    }
  }

  getMapEl() {
    return (window as any).M?.Util?.getClosest?.(this.el, MAP_ELEMENT_SELECTOR) || this.el.closest(MAP_ELEMENT_SELECTOR);
  }

  private _connect() {
    this.styleElement = document.createElement('style');
    (this.styleElement as any).mapStyle = this.el;
    this.styleElement.textContent = this.el.textContent;
    this._copyAttributes(this.el, this.styleElement);
    // Expose styleElement as a public property on the element
    Object.defineProperty(this.el, 'styleElement', {
      get: () => this.styleElement,
      configurable: true,
      enumerable: true
    });
    
    if (!this._stylesheetHost) return;
    
    // Try to render via layer's renderStyles method
    // Note: If layer is not yet ready, the layer will call renderStyles
    // on all map-style children when it finishes initialization
    if (this._stylesheetHost._layer) {
      this._stylesheetHost._layer.renderStyles?.(this.el);
    } else if (this._stylesheetHost._templatedLayer) {
      this._stylesheetHost._templatedLayer.renderStyles?.(this.el);
    } else if (this._stylesheetHost._extentLayer) {
      this._stylesheetHost._extentLayer.renderStyles?.(this.el);
    }
    
    
    this._observer = new MutationObserver(() => {
      this.styleElement.textContent = this.el.textContent;
    });
    this._observer.observe(this.el, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  private _disconnect() {
    if (this._observer) {
      this._observer.disconnect();
      this._observer = undefined;
    }
    if (this._stylesheetHost && this.styleElement) {
      this.styleElement.remove();
      this.styleElement = undefined;
    }
  }

  private _copyAttributes(source: Element, target: Element) {
    Array.from(source.attributes).forEach((attribute) => {
      if (attribute.nodeName !== 'media' && attribute.nodeName !== 'data-testid') {
        target.setAttribute(attribute.nodeName, attribute.nodeValue!);
      }
    });
  }

  private async _registerMediaQuery(mq?: string) {
    if (!this._changeHandler) {
      this._changeHandler = () => {
        this._disconnect();
        if (this._mql && this._mql.matches) {
          this._connect();
        }
      };
    }
    if (mq) {
      const map = this.getMapEl();
      if (!map) return;
      if (typeof map.whenReady === 'function') await map.whenReady();
      if (this._mql) {
        this._mql.removeEventListener('change', this._changeHandler);
      }
      this._mql = map.matchMedia(mq);
      this._changeHandler();
      this._mql.addEventListener('change', this._changeHandler);
    } else if (this._mql) {
      this._mql.removeEventListener('change', this._changeHandler);
      this._mql = undefined;
      this._disconnect();
      this._connect();
    }
  }

  async connectedCallback() {
    this._stylesheetHost = this.el.getRootNode() instanceof ShadowRoot
      ? (this.el.getRootNode() as any).host
      : this.el.parentElement;
    if (!this._stylesheetHost) return;
    if (this.media) {
      await this._registerMediaQuery(this.media);
    } else {
      this._connect();
    }
  }

  disconnectedCallback() {
    this._disconnect();
  }
}
