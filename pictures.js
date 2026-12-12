/*
  Faya Digital Skills: pictures of kinds of phones and computers, for the Kinds of phones and Kinds of computers
  lessons. Our own drawings (MIT, like the rest), 64 by 64, with a dark outline on a light card, so they stand out
  in both themes. DS_PICTURES.svg(name) gives the SVG's markup; what each shows is in lang/ under "pic.".
*/
(function () {
  "use strict";
  var O = 'stroke="#1b1c1f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  function rect(x, y, w, h, r, fill) { return '<rect ' + O + ' fill="' + fill + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"/>'; }
  function dot(x, y, r, fill) { return '<circle fill="' + fill + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function keypad(x, y, cols, rows, w, h, gx, gy) {
    var out = "";
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) out += '<rect fill="#d5d8de" stroke="#1b1c1f" stroke-width="1" x="' + (x + c * gx) + '" y="' + (y + r * gy) + '" width="' + w + '" height="' + h + '" rx="1"/>';
    return out;
  }
  function apps(x, y, cols, rows, s, g) {
    var colours = ["#ffcc33", "#e2483d", "#2e9e4f", "#ffffff"], out = "", i = 0;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) out += '<rect fill="' + colours[i++ % 4] + '" x="' + (x + c * g) + '" y="' + (y + r * g) + '" width="' + s + '" height="' + s + '" rx="1"/>';
    return out;
  }

  var P = {
    // A smartphone: almost all screen, with apps on it.
    smartphone: rect(19, 4, 26, 56, 4, "#2b2f36") + rect(21, 9, 22, 44, 1, "#4f95ef") + apps(23.5, 12, 3, 4, 4, 6) +
      dot(32, 56.5, 1.6, "#d5d8de"),
    // A feature phone: a small colour screen with icons, a round button, and number keys.
    feature: rect(21, 4, 22, 56, 5, "#c0392b") + rect(24, 8, 16, 14, 1, "#4f95ef") + apps(26, 10.5, 3, 2, 3, 4.5) +
      '<circle ' + O + ' fill="#d5d8de" cx="32" cy="28" r="3.5"/>' + keypad(24.5, 34, 3, 4, 4, 3, 5.5, 5),
    // A basic phone: a tiny grey-green screen with words, and big number keys.
    basic: rect(22, 6, 20, 52, 4, "#3c4043") + rect(25, 10, 14, 10, 1, "#a8c69f") +
      '<path stroke="#1b1c1f" stroke-width="1.2" d="M27 13.5h10M27 16.5h7"/>' + keypad(24.5, 25, 3, 5, 4, 4, 5.5, 6),
    // A tablet: a big screen, wider than a phone.
    tablet: rect(6, 12, 52, 40, 4, "#2b2f36") + rect(10, 16, 44, 32, 1, "#4f95ef") + apps(14, 20, 5, 3, 5, 8),
    // A desktop: a screen, a box beside it (the computer), and a keyboard.
    desktop: rect(4, 10, 36, 26, 2, "#2b2f36") + rect(7, 13, 30, 20, 1, "#4f95ef") +
      '<path ' + O + ' fill="#8e929b" d="M18 36h8l2 7H16z"/>' + rect(44, 10, 16, 38, 2, "#d5d8de") +
      '<path stroke="#1b1c1f" stroke-width="1.5" d="M48 16h8M48 20h8"/>' + dot(52, 40, 2, "#2e9e4f") +
      rect(6, 47, 32, 8, 1.5, "#d5d8de") + keypad(9, 49.5, 7, 1, 2.6, 2.6, 3.8, 3),
    // A laptop: a screen that folds onto the keys, with a touchpad.
    laptop: rect(12, 10, 40, 28, 2, "#2b2f36") + rect(15, 13, 34, 22, 1, "#4f95ef") +
      '<path ' + O + ' fill="#d5d8de" d="M12 38h40l8 14H4z"/>' + keypad(14, 41, 9, 2, 3, 2.2, 4.2, 3.2) +
      rect(27, 47.5, 10, 3, 0.8, "#b9bdc6"),
    // An all-in-one: one big screen with the computer inside, on a stand, with a keyboard.
    allinone: rect(6, 6, 52, 36, 3, "#d5d8de") + rect(9, 9, 46, 27, 1, "#4f95ef") + dot(32, 39, 1.4, "#3c4043") +
      '<path ' + O + ' fill="#8e929b" d="M27 42h10l3 8H24z"/>' + rect(12, 52, 40, 7, 1.5, "#d5d8de") +
      keypad(15, 54, 9, 1, 2.6, 2.6, 3.9, 3),
    // A mini PC like a Raspberry Pi: a small green board with chips, pins, and ports.
    minipc: rect(6, 14, 52, 36, 3, "#2e9e4f") + rect(24, 24, 14, 14, 1, "#3c4043") + rect(42, 24, 8, 10, 1, "#3c4043") +
      '<path stroke="#ffcc33" stroke-width="2.5" stroke-dasharray="2 2" d="M12 18h36"/>' +
      rect(50, 36, 10, 10, 1, "#d5d8de") + rect(50, 22, 10, 10, 1, "#d5d8de") + rect(10, 40, 8, 6, 1, "#d5d8de") +
      dot(12, 30, 2.2, "#d5d8de"),
    // A server: boxes in a rack, with lights, that serve many devices.
    server: rect(12, 4, 40, 56, 2, "#2b2f36") + rect(15, 8, 34, 10, 1, "#8e929b") + rect(15, 21, 34, 10, 1, "#8e929b") +
      rect(15, 34, 34, 10, 1, "#8e929b") + rect(15, 47, 34, 9, 1, "#8e929b") +
      dot(20, 13, 1.6, "#2ecc71") + dot(25, 13, 1.6, "#ffcc33") + dot(20, 26, 1.6, "#2ecc71") + dot(20, 39, 1.6, "#2ecc71") +
      dot(25, 39, 1.6, "#2ecc71") + dot(20, 51.5, 1.6, "#2ecc71") +
      '<path stroke="#1b1c1f" stroke-width="1.2" d="M32 11v4M35 11v4M38 11v4M41 11v4M32 24v4M35 24v4M38 24v4M41 24v4M32 37v4M35 37v4M38 37v4M41 37v4"/>'
  };

  window.DS_PICTURES = {
    names: Object.keys(P),
    svg: function (name) {
      return P[name] ? '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + P[name] + "</svg>" : "";
    }
  };
})();
