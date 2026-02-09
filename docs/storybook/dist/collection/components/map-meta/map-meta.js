// name and content are defined on the element class in mapml-globals.js.
export class MapMeta {
    el;
    connectedCallback() { }
    disconnectedCallback() { }
    render() {
        return null;
    }
    static get is() { return "map-meta"; }
    static get elementRef() { return "el"; }
}
