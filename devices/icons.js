/*
  Edugame Devices: the icons, as small SVG drawings (our own, MIT like the rest).
  EdugameDevices.icon(name) gives the SVG's markup; every icon is 24 by 24, drawn in currentColor.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var F = 'fill="currentColor"';
  var ICONS = {
    back: '<path ' + S + ' d="M16 5 7 12l9 7z"/>',
    home: '<circle ' + S + ' cx="12" cy="12" r="7"/>',
    recent: '<rect ' + S + ' x="6" y="6" width="12" height="12" rx="2"/>',
    arrow_back: '<path ' + S + ' d="M19 12H5m6-6-6 6 6 6"/>',
    close: '<path ' + S + ' d="m6 6 12 12M18 6 6 18"/>',
    up: '<path ' + S + ' d="m6 15 6-6 6 6"/>',
    lock: '<rect ' + S + ' x="5" y="11" width="14" height="9" rx="2"/><path ' + S + ' d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    warning: '<path ' + S + ' d="M12 4 2.5 20h19z"/><path ' + S + ' d="M12 10v4"/><circle ' + F + ' cx="12" cy="17" r="1.2"/>',
    send: '<path ' + F + ' d="M3 20 21 12 3 4v6l12 2-12 2z"/>',
    "delete": '<path ' + S + ' d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    backspace: '<path ' + S + ' d="M21 6H9l-6 6 6 6h12z"/><path ' + S + ' d="m12 9 6 6m0-6-6 6"/>',
    chevron: '<path ' + S + ' d="m9 6 6 6-6 6"/>',
    wifi: '<path ' + S + ' d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle ' + F + ' cx="12" cy="19.2" r="1.6"/>',
    wifi_off: '<path ' + S + ' d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0M3 3l18 18"/>',
    signal: '<path ' + F + ' d="M3 20h3v-4H3zm5 0h3v-8H8zm5 0h3V8h-3zm5 0h3V3h-3z"/>',
    signal_off: '<path ' + F + ' opacity=".35" d="M3 20h3v-4H3zm5 0h3v-8H8zm5 0h3V8h-3zm5 0h3V3h-3z"/>',
    data: '<path ' + S + ' d="M8 20V5m0 0L4 9m4-4 4 4M16 4v15m0 0-4-4m4 4 4-4"/>',
    airplane: '<path ' + F + ' d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>',
    torch: '<path ' + S + ' d="M7 3h10v4l-3 4v10h-4V11L7 7z"/><path ' + S + ' d="M12 14v2"/>',
    moon: '<path ' + S + ' d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    battery: '<rect ' + S + ' x="3" y="7" width="16" height="10" rx="2"/><path ' + F + ' d="M20 10h2v4h-2z"/>',
    // Apps
    phone: '<path ' + F + ' d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z"/>',
    messages: '<path ' + F + ' d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2z" opacity=".95"/>',
    browser: '<circle ' + S + ' cx="12" cy="12" r="9"/><path ' + S + ' d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    settings: '<circle ' + S + ' cx="12" cy="12" r="3"/><path ' + S + ' d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    camera: '<path ' + S + ' d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle ' + S + ' cx="12" cy="13" r="3.5"/>',
    gallery: '<rect ' + S + ' x="3" y="4" width="18" height="16" rx="2"/><path ' + S + ' d="m3 17 5-5 4 4 3-3 6 6"/><circle ' + F + ' cx="16" cy="9" r="1.6"/>',
    clock: '<circle ' + S + ' cx="12" cy="12" r="9"/><path ' + S + ' d="M12 7v5l3 2"/>',
    store: '<path ' + S + ' d="M5 8h14l-1 12H6z"/><path ' + S + ' d="M9 8a3 3 0 0 1 6 0"/>',
    wallet: '<rect ' + S + ' x="3" y="6" width="18" height="13" rx="2"/><path ' + S + ' d="M16 12h5v4h-5a2 2 0 0 1 0-4zM6 6l9-3 1 3"/>',
    sprout: '<path ' + S + ' d="M12 21v-9M12 12C12 7 8 5 4 5c0 4 3 7 8 7zm0 0c0-4 3-7 8-7 0 4-3 7-8 7"/>',
    smile: '<circle ' + S + ' cx="12" cy="12" r="9"/><path ' + S + ' d="M8 14a5 5 0 0 0 8 0"/><circle ' + F + ' cx="9" cy="10" r="1.2"/><circle ' + F + ' cx="15" cy="10" r="1.2"/>',
    calculator: '<rect ' + S + ' x="5" y="3" width="14" height="18" rx="2"/><path ' + S + ' d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>'
  };
  D.icon = function (name) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.smile) + "</svg>";
  };
  D.hasIcon = function (name) { return Object.prototype.hasOwnProperty.call(ICONS, name); };
})();
