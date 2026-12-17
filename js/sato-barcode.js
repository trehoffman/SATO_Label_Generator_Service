/*
 * Barcode and 2D code encoders for the SATO label printer emulator.
 *
 * Every encoder returns a "symbol" in printer dots:
 *   { width: number, height: number, svg: string }
 * where svg is markup drawn with its top-left corner at (0, 0).
 *
 * 1D symbologies whose bar width ratio is configurable on SATO printers
 * (CODABAR, CODE39, ITF, Industrial 2of5, Matrix 2of5) and CODE93, POSTNET,
 * QR Code and Data Matrix (ECC200) are encoded here. EAN/UPC, CODE128, MSI
 * and the UPC add-ons are encoded with JsBarcode and drawn here at exact dot
 * widths. Symbologies that are not encoded (PDF417, MicroPDF417, MaxiCode,
 * Micro QR, GS1 composite, USPS Intelligent Mail, Japan Post customer code)
 * are drawn as a labelled placeholder of approximately the right size.
 */
var SatoBarcode = (function () {
    'use strict';

    // ------------------------------------------------------------------ helpers

    function num(n) {
        return String(Math.round(n * 100) / 100);
    }

    function escapeXml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '\uFFFD');
    }

    function rectPath(x, y, w, h) {
        return 'M' + num(x) + ' ' + num(y) + 'h' + num(w) + 'v' + num(h) + 'h' + num(-w) + 'z';
    }

    // bars: [{x, w, y?, h}]
    function barsToPath(bars) {
        var d = '';
        for (var i = 0; i < bars.length; i++) {
            var b = bars[i];
            d += rectPath(b.x, b.y || 0, b.w, b.h);
        }
        return '<path d="' + d + '" fill="#000"/>';
    }

    // matrix: array of rows of booleans (true = dark)
    function matrixToPath(matrix, cellW, cellH) {
        var d = '';
        for (var y = 0; y < matrix.length; y++) {
            var row = matrix[y];
            var x = 0;
            while (x < row.length) {
                if (!row[x]) { x++; continue; }
                var start = x;
                while (x < row.length && row[x]) x++;
                d += rectPath(start * cellW, y * cellH, (x - start) * cellW, cellH);
            }
        }
        return '<path d="' + d + '" fill="#000"/>';
    }

    // Binary module string ("1" = bar) to bar rectangles.
    function binaryToBars(bin, module, height, guardRanges, guardExtra) {
        var bars = [];
        var i = 0;
        while (i < bin.length) {
            if (bin[i] !== '1') { i++; continue; }
            var start = i;
            while (i < bin.length && bin[i] === '1') i++;
            var h = height;
            if (guardRanges) {
                for (var g = 0; g < guardRanges.length; g++) {
                    if (start >= guardRanges[g][0] && start < guardRanges[g][1]) {
                        h = height + guardExtra;
                    }
                }
            }
            bars.push({ x: start * module, w: (i - start) * module, h: h });
        }
        return bars;
    }

    function textSvg(x, y, text, size, anchor, family) {
        return '<text x="' + num(x) + '" y="' + num(y) + '" font-size="' + num(size) + '"'
            + ' font-family="' + (family || '\'OCR B\', \'OCR-B\', \'Consolas\', monospace') + '"'
            + ' text-anchor="' + (anchor || 'middle') + '" xml:space="preserve">' + escapeXml(text) + '</text>';
    }

    function placeholder(label, detail, width, height) {
        width = Math.max(20, Math.round(width));
        height = Math.max(20, Math.round(height));
        var fs = Math.max(10, Math.min(28, Math.round(Math.min(width / 9, height / 3))));
        var svg = '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="#e8e8e8" stroke="#666" stroke-width="2" stroke-dasharray="6 4"/>'
            + '<path d="M0 0L' + width + ' ' + height + 'M' + width + ' 0L0 ' + height + '" stroke="#bbb" stroke-width="1"/>'
            + '<text x="' + width / 2 + '" y="' + (height / 2) + '" font-size="' + fs + '" font-family="Arial, sans-serif" text-anchor="middle" fill="#333">' + escapeXml(label) + '</text>';
        if (detail) {
            var short = String(detail);
            if (short.length > 24) short = short.substr(0, 23) + '\u2026';
            svg += '<text x="' + width / 2 + '" y="' + (height / 2 + fs * 1.2) + '" font-size="' + Math.round(fs * 0.7) + '" font-family="Arial, sans-serif" text-anchor="middle" fill="#555">' + escapeXml(short) + '</text>';
        }
        return { width: width, height: height, svg: svg, placeholder: true };
    }

    // GS1 / UPC / EAN modulus 10 check digit for a string of digits.
    function mod10(digits) {
        var sum = 0;
        for (var i = digits.length - 1, w = 3; i >= 0; i--, w = (w === 3 ? 1 : 3)) {
            sum += parseInt(digits[i], 10) * w;
        }
        return String((10 - (sum % 10)) % 10);
    }

    // --------------------------------------------- width-ratio 1D symbologies

    // n = narrow, w = wide; elements alternate bar, space starting with a bar.
    var CODE39 = {
        '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
        '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
        'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw', 'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn',
        'F': 'nnwnwwnnn', 'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
        'K': 'wnnnnnnww', 'L': 'nnwnnnnww', 'M': 'wnwnnnnwn', 'N': 'nnnnwnnww', 'O': 'wnnnwnnwn',
        'P': 'nnwnwnnwn', 'Q': 'nnnnnnwww', 'R': 'wnnnnnwwn', 'S': 'nnwnnnwwn', 'T': 'nnnnwnwwn',
        'U': 'wwnnnnnnw', 'V': 'nwwnnnnnw', 'W': 'wwwnnnnnn', 'X': 'nwnnwnnnw', 'Y': 'wwnnwnnnn',
        'Z': 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '$': 'nwnwnwnnn',
        '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn', '*': 'nwnnwnwnn'
    };

    var CODABAR = {
        '0': 'nnnnnww', '1': 'nnnnwwn', '2': 'nnnwnnw', '3': 'wwnnnnn', '4': 'nnwnnwn',
        '5': 'wnnnnwn', '6': 'nwnnnnw', '7': 'nwnnwnn', '8': 'nwwnnnn', '9': 'wnnwnnn',
        '-': 'nnnwwnn', '$': 'nnwwnnn', ':': 'wnnnwnw', '/': 'wnwnnnw', '.': 'wnwnwnn',
        '+': 'nnwnwnw', 'A': 'nnwwnwn', 'B': 'nwnwnnw', 'C': 'nnnwnww', 'D': 'nnnwwwn'
    };
    // SATO accepts extra start/stop characters; the manual lists what they scan as.
    var CODABAR_ALIASES = { 'E': 'D', 'N': 'B', 'T': 'A', 'a': 'A', 'b': 'B', 'c': 'C', 'd': 'D', 'e': 'D', 'n': 'B', 't': 'A' };

    var TWO_OF_FIVE = {
        '0': 'nnwwn', '1': 'wnnnw', '2': 'nwnnw', '3': 'wwnnn', '4': 'nnwnw',
        '5': 'wnwnn', '6': 'nwwnn', '7': 'nnnww', '8': 'wnnwn', '9': 'nwnwn'
    };

    function pushPattern(elements, pattern, startWithBar) {
        var bar = startWithBar;
        for (var i = 0; i < pattern.length; i++) {
            elements.push({ bar: bar, wide: pattern[i] === 'w' });
            bar = !bar;
        }
    }

    // Returns [{bar, wide, gap}] for the width-ratio symbologies.
    function ratioElements(type, data) {
        var el = [];
        var i, c, p;
        switch (type) {
            case 'codabar':
                for (i = 0; i < data.length; i++) {
                    c = CODABAR_ALIASES[data[i]] || data[i];
                    p = CODABAR[c];
                    if (!p) throw new Error('CODABAR cannot encode "' + data[i] + '"');
                    if (i > 0) el.push({ bar: false, gap: true });
                    pushPattern(el, p, true);
                }
                return el;
            case 'code39':
                for (i = 0; i < data.length; i++) {
                    p = CODE39[data[i]];
                    if (!p) throw new Error('CODE39 cannot encode "' + data[i] + '"');
                    if (i > 0) el.push({ bar: false, gap: true });
                    pushPattern(el, p, true);
                }
                return el;
            case 'itf':
                if (!/^\d*$/.test(data)) throw new Error('ITF data must be numeric');
                if (data.length % 2) data = '0' + data;
                pushPattern(el, 'nnnn', true);
                for (i = 0; i < data.length; i += 2) {
                    var a = TWO_OF_FIVE[data[i]], b = TWO_OF_FIVE[data[i + 1]];
                    for (var k = 0; k < 5; k++) {
                        el.push({ bar: true, wide: a[k] === 'w' });
                        el.push({ bar: false, wide: b[k] === 'w' });
                    }
                }
                pushPattern(el, 'wnn', true);
                return el;
            case 'industrial25':
                if (!/^\d*$/.test(data)) throw new Error('Industrial 2of5 data must be numeric');
                pushPattern(el, 'wnwnnn', true);
                for (i = 0; i < data.length; i++) {
                    p = TWO_OF_FIVE[data[i]];
                    for (var j = 0; j < 5; j++) {
                        el.push({ bar: true, wide: p[j] === 'w' });
                        el.push(j === 4 ? { bar: false, gap: true } : { bar: false, wide: false });
                    }
                }
                pushPattern(el, 'wnnnw', true);
                return el;
            case 'matrix25':
                if (!/^\d*$/.test(data)) throw new Error('Matrix 2of5 data must be numeric');
                pushPattern(el, 'wnnnnn', true);
                for (i = 0; i < data.length; i++) {
                    pushPattern(el, TWO_OF_FIVE[data[i]], true);
                    el.push({ bar: false, gap: true });
                }
                pushPattern(el, 'wnnnn', true);
                return el;
        }
        throw new Error('Unknown symbology ' + type);
    }

    // widths: { nb, wb, ns, ws, gap } in dots
    function ratioBarcode(type, data, widths, height) {
        var elements = ratioElements(type, data);
        var x = 0, bars = [];
        for (var i = 0; i < elements.length; i++) {
            var e = elements[i];
            var w = e.gap ? widths.gap : (e.bar ? (e.wide ? widths.wb : widths.nb) : (e.wide ? widths.ws : widths.ns));
            if (e.bar) bars.push({ x: x, w: w, h: height });
            x += w;
        }
        return { width: x, height: height, svg: barsToPath(bars) };
    }

    // ------------------------------------------------------------------ CODE93

    var CODE93_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
    var CODE93_PATTERNS = [
        '100010100', '101001000', '101000100', '101000010', '100101000', '100100100', '100100010', '101010000',
        '100010010', '100001010', '110101000', '110100100', '110100010', '110010100', '110010010', '110001010',
        '101101000', '101100100', '101100010', '100110100', '100011010', '101011000', '101001100', '101000110',
        '100101100', '100010110', '110110100', '110110010', '110101100', '110100110', '110010110', '110011010',
        '101101100', '101100110', '100110110', '100111010', '100101110', '111010100', '111010010', '111001010',
        '101101110', '101110110', '110101110',
        // shift characters ($) (%) (/) (+) = values 43..46
        '100100110', '111011010', '111010110', '100110010'
    ];
    var CODE93_START = '101011110';

    // Full ASCII mapping: returns array of code93 values for one ASCII char.
    function code93Values(ch) {
        var c = ch.charCodeAt(0);
        var idx = CODE93_CHARS.indexOf(ch);
        if (idx >= 0) return [idx];
        var A = function (letter) { return CODE93_CHARS.indexOf(letter); };
        var DOLLAR = 43, PERCENT = 44, SLASH = 45, PLUS = 46;
        if (c === 0) return [PERCENT, A('U')];
        if (c >= 1 && c <= 26) return [DOLLAR, A(String.fromCharCode(64 + c))];
        if (c >= 27 && c <= 31) return [PERCENT, A(String.fromCharCode(65 + c - 27))];
        if (c >= 97 && c <= 122) return [PLUS, A(String.fromCharCode(c - 32))];
        var slashMap = { '!': 'A', '"': 'B', '#': 'C', '&': 'F', '\'': 'G', '(': 'H', ')': 'I', '*': 'J', ',': 'L', ':': 'Z' };
        if (slashMap[ch]) return [SLASH, A(slashMap[ch])];
        var percentMap = { ';': 'F', '<': 'G', '=': 'H', '>': 'I', '?': 'J', '[': 'K', '\\': 'L', ']': 'M', '^': 'N', '_': 'O', '{': 'P', '|': 'Q', '}': 'R', '~': 'S', '\x7F': 'T', '@': 'V', '`': 'W' };
        if (percentMap[ch]) return [PERCENT, A(percentMap[ch])];
        throw new Error('CODE93 cannot encode character code ' + c);
    }

    function code93(data, module, height) {
        var values = [];
        for (var i = 0; i < data.length; i++) values = values.concat(code93Values(data[i]));
        function check(vals, maxWeight) {
            var sum = 0;
            for (var j = vals.length - 1, w = 1; j >= 0; j--) {
                sum += vals[j] * w;
                w = (w === maxWeight) ? 1 : w + 1;
            }
            return sum % 47;
        }
        var c = check(values, 20);
        values.push(c);
        var k = check(values, 15);
        values.push(k);
        var bin = CODE93_START;
        for (i = 0; i < values.length; i++) bin += CODE93_PATTERNS[values[i]];
        bin += CODE93_START + '1';
        var bars = binaryToBars(bin, module, height);
        return { width: bin.length * module, height: height, svg: barsToPath(bars) };
    }

    // ----------------------------------------------------------------- POSTNET

    var POSTNET = ['11000', '00011', '00101', '00110', '01001', '01010', '01100', '10001', '10010', '10100'];

    function postnet(data, dotsPerMm) {
        if (!/^(\d{5}|\d{6}|\d{9}|\d{11})$/.test(data)) {
            throw new Error('POSTNET data must be 5, 6, 9 or 11 digits');
        }
        var sum = 0;
        for (var i = 0; i < data.length; i++) sum += parseInt(data[i], 10);
        var digits = data + String((10 - sum % 10) % 10);
        var inch = dotsPerMm * 25.4;
        var pitch = inch / 22, barW = Math.max(1, Math.round(inch * 0.02));
        var tall = Math.round(inch * 0.125), short = Math.round(inch * 0.05);
        var pattern = '1';
        for (i = 0; i < digits.length; i++) pattern += POSTNET[parseInt(digits[i], 10)];
        pattern += '1';
        var bars = [];
        for (i = 0; i < pattern.length; i++) {
            var h = pattern[i] === '1' ? tall : short;
            bars.push({ x: Math.round(i * pitch), y: tall - h, w: barW, h: h });
        }
        return { width: Math.round((pattern.length - 1) * pitch) + barW, height: tall, svg: barsToPath(bars) };
    }

    // ------------------------------------------------------ JsBarcode wrappers

    function jsBinary(format, text) {
        if (typeof JsBarcode === 'undefined') throw new Error('JsBarcode is not loaded');
        var target = {};
        var ok = true;
        JsBarcode(target, text, { format: format, flat: true, valid: function (v) { ok = v; } });
        if (!ok || !target.encodings) throw new Error(format + ' cannot encode "' + text + '"');
        var bin = '';
        for (var i = 0; i < target.encodings.length; i++) bin += target.encodings[i].data;
        return bin;
    }

    // EAN-13, EAN-8, UPC-A and UPC-E with optional guard bars and HRI.
    // opts: { guards: bool, outerDigitsLong: bool, hri: bool|{family,size}, hriText: string }
    function eanUpc(kind, data, module, height, opts) {
        opts = opts || {};
        var digits = String(data).replace(/\s/g, '');
        if (!/^\d+$/.test(digits)) throw new Error(kind + ' data must be numeric');
        var format, full;
        switch (kind) {
            case 'EAN13':
                if (digits.length === 11) digits = '0' + digits;
                if (digits.length < 12 || digits.length > 13) throw new Error('JAN/EAN13 needs 12 or 13 digits');
                full = digits.substr(0, 12) + mod10(digits.substr(0, 12));
                format = 'EAN13';
                break;
            case 'EAN8':
                if (digits.length < 7 || digits.length > 8) throw new Error('JAN/EAN8 needs 7 or 8 digits');
                full = digits.substr(0, 7) + mod10(digits.substr(0, 7));
                format = 'EAN8';
                break;
            case 'UPCA':
                if (digits.length < 11 || digits.length > 12) throw new Error('UPC-A needs 11 or 12 digits');
                full = digits.substr(0, 11) + mod10(digits.substr(0, 11));
                format = 'UPC';
                break;
            case 'UPCE':
                if (digits.length !== 6 && digits.length !== 8) throw new Error('UPC-E needs 6 digits');
                full = digits;
                format = 'UPCE';
                break;
        }
        var bin = jsBinary(format, full);
        var guards = null;
        if (opts.guards) {
            var n = bin.length;
            if (kind === 'EAN8') guards = [[0, 3], [31, 36], [64, 67]];
            else if (kind === 'UPCE') guards = [[0, 3], [n - 6, n]];
            else guards = [[0, 3], [45, 50], [92, 95]];
            if (kind === 'UPCA' && opts.outerDigitsLong) guards = guards.concat([[3, 10], [85, 92]]);
        }
        var guardExtra = opts.guards ? Math.round(module * 5) : 0;
        var bars = binaryToBars(bin, module, height, guards, guardExtra);
        var width = bin.length * module;
        var svg = barsToPath(bars);
        var totalHeight = height + guardExtra;
        if (opts.hri) {
            var text = (opts.hriText || full).replace(/\s/g, '');
            var family = opts.hri.family;
            var size = opts.hri.size || module * 9;
            var y = height + size * 0.85;
            var parts = [];
            if (kind === 'EAN13') {
                parts.push([-module * 2, text.substr(0, 1), 'end']);
                parts.push([module * 24, text.substr(1, 6)]);
                parts.push([module * 71, text.substr(7, 6)]);
            } else if (kind === 'EAN8') {
                parts.push([module * 17, text.substr(0, 4)]);
                parts.push([module * 50, text.substr(4, 4)]);
            } else if (kind === 'UPCA') {
                parts.push([-module * 2, text.substr(0, 1), 'end', size * 0.8]);
                parts.push([module * 27.5, text.substr(1, 5)]);
                parts.push([module * 67.5, text.substr(6, 5)]);
                parts.push([width + module * 2, text.substr(11, 1), 'start', size * 0.8]);
            } else {
                parts.push([-module * 2, text.substr(0, 1), 'end', size * 0.8]);
                parts.push([width / 2, text.substr(1, 6)]);
                parts.push([width + module * 2, text.substr(7, 1), 'start', size * 0.8]);
            }
            for (var i = 0; i < parts.length; i++) {
                svg += textSvg(parts[i][0], y, parts[i][1], parts[i][3] || size, parts[i][2], family);
            }
            totalHeight = Math.max(totalHeight, y + size * 0.25);
        }
        return { width: width, height: totalHeight, barHeight: height, svg: svg, text: full };
    }

    // SATO CODE128 data uses ">" escapes for start codes, code set changes and
    // function characters. Convert it to ASCII text plus FNC1 (\xCF) so that
    // JsBarcode can pick the code sets.
    function satoCode128ToText(data) {
        var set = 'B';
        var out = '';
        var shift = false;
        for (var i = 0; i < data.length; i++) {
            var ch = data[i];
            var current = shift ? (set === 'A' ? 'B' : 'A') : set;
            shift = false;
            if (ch === '>' && i + 1 < data.length) {
                var next = data[++i];
                var value = next.charCodeAt(0) + 32;
                if (next === 'J') { out += '>'; continue; }
                if (value < 96) {
                    // >SP .. >? : values 64..95
                    out += current === 'A' ? String.fromCharCode(value - 64) : String.fromCharCode(value + 32);
                    continue;
                }
                switch (next) {
                    case '@': case 'A': continue; // FNC3, FNC2 (not representable)
                    case 'B': shift = true; continue;
                    case 'C': set = 'C'; continue;
                    case 'D': if (current !== 'B') set = 'B'; continue; // FNC4 when already in B
                    case 'E': if (current !== 'A') set = 'A'; continue; // FNC4 when already in A
                    case 'F': out += '\xCF'; continue; // FNC1
                    case 'G': set = 'A'; continue;
                    case 'H': set = 'B'; continue;
                    case 'I': set = 'C'; continue;
                }
                continue;
            }
            out += ch;
        }
        return out;
    }

    function code128(data, module, height) {
        var text = satoCode128ToText(data);
        if (!text.length) throw new Error('CODE128 has no data');
        var bin = jsBinary('CODE128', text);
        return { width: bin.length * module, height: height, svg: barsToPath(binaryToBars(bin, module, height)) };
    }

    function gs1128Carton(data, module, height, hriPosition, family) {
        if (!/^\d{17}$/.test(data)) throw new Error('GS1-128 (BI) needs exactly 17 digits');
        var full = data + mod10(data);
        var bin = jsBinary('CODE128', '\xCF00' + full);
        var width = bin.length * module;
        var hri = '(00)' + full;
        var size = Math.max(12, module * 9);
        var barTop = 0, svgText = '', total = height;
        if (hriPosition === 1) {
            barTop = size + 10;
            svgText = textSvg(width / 2, size * 0.85, hri, size, 'middle', family);
            total = height + barTop;
        } else if (hriPosition === 2) {
            svgText = textSvg(width / 2, height + 10 + size * 0.85, hri, size, 'middle', family);
            total = height + 10 + size;
        }
        var bars = binaryToBars(bin, module, height);
        for (var i = 0; i < bars.length; i++) bars[i].y = barTop;
        return { width: width, height: total, svg: barsToPath(bars) + svgText };
    }

    function simpleBinary(format, data, module, height) {
        var bin = jsBinary(format, data);
        return { width: bin.length * module, height: height, svg: barsToPath(binaryToBars(bin, module, height)) };
    }

    // ---------------------------------------------- Reed-Solomon over GF(256)

    function gfMul(x, y, poly) {
        var z = 0;
        for (var i = 7; i >= 0; i--) {
            z = (z << 1) ^ ((z >>> 7) * poly);
            z ^= ((y >>> i) & 1) * x;
        }
        return z & 0xFF;
    }

    function rsDivisor(degree, poly, firstRoot) {
        var result = [];
        for (var i = 0; i < degree - 1; i++) result.push(0);
        result.push(1);
        var root = firstRoot;
        for (i = 0; i < degree; i++) {
            for (var j = 0; j < result.length; j++) {
                result[j] = gfMul(result[j], root, poly);
                if (j + 1 < result.length) result[j] ^= result[j + 1];
            }
            root = gfMul(root, 2, poly);
        }
        return result;
    }

    function rsRemainder(data, divisor, poly) {
        var result = divisor.map(function () { return 0; });
        for (var i = 0; i < data.length; i++) {
            var factor = data[i] ^ result.shift();
            result.push(0);
            for (var j = 0; j < divisor.length; j++) result[j] ^= gfMul(divisor[j], factor, poly);
        }
        return result;
    }

    // ----------------------------------------------------------------- QR Code

    var QR_ECC_PER_BLOCK = [
        [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
        [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
    ];
    var QR_NUM_BLOCKS = [
        [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
        [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
        [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
        [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
    ];
    var QR_FORMAT_ECL = [1, 0, 3, 2]; // L, M, Q, H
    var QR_ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

    function qrRawModules(ver) {
        var result = (16 * ver + 128) * ver + 64;
        if (ver >= 2) {
            var numAlign = Math.floor(ver / 7) + 2;
            result -= (25 * numAlign - 10) * numAlign - 55;
            if (ver >= 7) result -= 36;
        }
        return result;
    }

    function qrDataCodewords(ver, ecl) {
        return Math.floor(qrRawModules(ver) / 8) - QR_ECC_PER_BLOCK[ecl][ver] * QR_NUM_BLOCKS[ecl][ver];
    }

    function toBytes(text) {
        var bytes = [], i;
        var wide = false;
        for (i = 0; i < text.length; i++) if (text.charCodeAt(i) > 255) wide = true;
        if (!wide) {
            for (i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i));
            return bytes;
        }
        var utf8 = unescape(encodeURIComponent(text));
        for (i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
        return bytes;
    }

    // segment: { mode: 'numeric'|'alnum'|'byte', text }
    function qrSegment(mode, text) {
        if (mode === 'numeric' && !/^\d*$/.test(text)) mode = 'byte';
        if (mode === 'alnum') {
            for (var i = 0; i < text.length; i++) if (QR_ALNUM.indexOf(text[i]) < 0) { mode = 'byte'; break; }
        }
        if (mode === 'auto') {
            if (/^\d+$/.test(text)) mode = 'numeric';
            else {
                mode = 'alnum';
                for (var j = 0; j < text.length; j++) if (QR_ALNUM.indexOf(text[j]) < 0) { mode = 'byte'; break; }
            }
        }
        var bits = [];
        var push = function (val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >>> b) & 1); };
        var count;
        if (mode === 'numeric') {
            for (var k = 0; k < text.length; k += 3) {
                var chunk = text.substr(k, 3);
                push(parseInt(chunk, 10), chunk.length * 3 + 1);
            }
            count = text.length;
        } else if (mode === 'alnum') {
            for (var m = 0; m < text.length; m += 2) {
                if (m + 1 < text.length) push(QR_ALNUM.indexOf(text[m]) * 45 + QR_ALNUM.indexOf(text[m + 1]), 11);
                else push(QR_ALNUM.indexOf(text[m]), 6);
            }
            count = text.length;
        } else {
            var bytes = toBytes(text);
            for (var n = 0; n < bytes.length; n++) push(bytes[n], 8);
            count = bytes.length;
        }
        return { mode: mode, count: count, bits: bits };
    }

    function qrCountBits(mode, ver) {
        var idx = ver <= 9 ? 0 : (ver <= 26 ? 1 : 2);
        if (mode === 'numeric') return [10, 12, 14][idx];
        if (mode === 'alnum') return [9, 11, 13][idx];
        return [8, 16, 16][idx];
    }

    var QR_MODE_BITS = { numeric: 1, alnum: 2, byte: 4 };

    function qrEncode(segments, eclLetter, forcedVersion) {
        var ecl = 'LMQH'.indexOf(eclLetter);
        if (ecl < 0) ecl = 1;
        var minV = 1, maxV = 40;
        if (forcedVersion >= 1 && forcedVersion <= 40) { minV = forcedVersion; maxV = forcedVersion; }
        var ver, usedBits;
        for (ver = minV; ver <= maxV; ver++) {
            usedBits = 0;
            for (var s = 0; s < segments.length; s++) {
                var cb = qrCountBits(segments[s].mode, ver);
                if (segments[s].count >= (1 << cb)) { usedBits = Infinity; break; }
                usedBits += 4 + cb + segments[s].bits.length;
            }
            if (usedBits <= qrDataCodewords(ver, ecl) * 8) break;
        }
        if (ver > maxV) throw new Error('QR data does not fit' + (forcedVersion ? ' version ' + forcedVersion : ''));

        var bits = [];
        var push = function (val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >>> b) & 1); };
        segments.forEach(function (seg) {
            push(QR_MODE_BITS[seg.mode], 4);
            push(seg.count, qrCountBits(seg.mode, ver));
            bits = bits.concat(seg.bits);
        });
        var capacity = qrDataCodewords(ver, ecl) * 8;
        push(0, Math.min(4, capacity - bits.length));
        push(0, (8 - bits.length % 8) % 8);
        for (var pad = 0xEC; bits.length < capacity; pad ^= 0xEC ^ 0x11) push(pad, 8);
        var data = [];
        for (var i = 0; i < bits.length; i += 8) {
            var byte = 0;
            for (var j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
            data.push(byte);
        }

        // Error correction and interleaving
        var numBlocks = QR_NUM_BLOCKS[ecl][ver];
        var eccLen = QR_ECC_PER_BLOCK[ecl][ver];
        var rawCodewords = Math.floor(qrRawModules(ver) / 8);
        var numShort = numBlocks - rawCodewords % numBlocks;
        var shortLen = Math.floor(rawCodewords / numBlocks);
        var divisor = rsDivisor(eccLen, 0x11D, 1);
        var blocks = [];
        for (var b = 0, k = 0; b < numBlocks; b++) {
            var dat = data.slice(k, k + shortLen - eccLen + (b < numShort ? 0 : 1));
            k += dat.length;
            var ecc = rsRemainder(dat, divisor, 0x11D);
            if (b < numShort) dat.push(0);
            blocks.push(dat.concat(ecc));
        }
        var codewords = [];
        for (i = 0; i < blocks[0].length; i++) {
            for (j = 0; j < blocks.length; j++) {
                if (i !== shortLen - eccLen || j >= numShort) codewords.push(blocks[j][i]);
            }
        }

        // Draw
        var size = ver * 4 + 17;
        var modules = [], isFunc = [];
        for (i = 0; i < size; i++) {
            modules.push(new Array(size).fill(false));
            isFunc.push(new Array(size).fill(false));
        }
        function setF(x, y, dark) { modules[y][x] = dark; isFunc[y][x] = true; }
        for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
        function finder(cx, cy) {
            for (var dy = -4; dy <= 4; dy++) {
                for (var dx = -4; dx <= 4; dx++) {
                    var dist = Math.max(Math.abs(dx), Math.abs(dy));
                    var xx = cx + dx, yy = cy + dy;
                    if (xx >= 0 && xx < size && yy >= 0 && yy < size) setF(xx, yy, dist !== 2 && dist !== 4);
                }
            }
        }
        finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
        var align = [];
        if (ver > 1) {
            var numAlign = Math.floor(ver / 7) + 2;
            var step = (ver === 32) ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
            align = [6];
            for (var pos = size - 7; align.length < numAlign; pos -= step) align.splice(1, 0, pos);
        }
        for (i = 0; i < align.length; i++) {
            for (j = 0; j < align.length; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) continue;
                for (var ay = -2; ay <= 2; ay++) {
                    for (var ax = -2; ax <= 2; ax++) setF(align[i] + ax, align[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
                }
            }
        }
        function formatBits(mask) {
            var d = (QR_FORMAT_ECL[ecl] << 3) | mask;
            var rem = d;
            for (var r = 0; r < 10; r++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
            var fb = ((d << 10) | rem) ^ 0x5412;
            var bit = function (n) { return ((fb >>> n) & 1) !== 0; };
            for (var q = 0; q <= 5; q++) setF(8, q, bit(q));
            setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
            for (q = 9; q < 15; q++) setF(14 - q, 8, bit(q));
            for (q = 0; q < 8; q++) setF(size - 1 - q, 8, bit(q));
            for (q = 8; q < 15; q++) setF(8, size - 15 + q, bit(q));
            setF(8, size - 8, true);
        }
        formatBits(0);
        if (ver >= 7) {
            var rem = ver;
            for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
            var vb = (ver << 12) | rem;
            for (i = 0; i < 18; i++) {
                var vbit = ((vb >>> i) & 1) !== 0;
                var a = size - 11 + i % 3, bb = Math.floor(i / 3);
                setF(a, bb, vbit); setF(bb, a, vbit);
            }
        }
        var bitIndex = 0;
        for (var right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (var vert = 0; vert < size; vert++) {
                for (j = 0; j < 2; j++) {
                    var x = right - j;
                    var upward = ((right + 1) & 2) === 0;
                    var y = upward ? size - 1 - vert : vert;
                    if (!isFunc[y][x] && bitIndex < codewords.length * 8) {
                        modules[y][x] = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
                        bitIndex++;
                    }
                }
            }
        }
        function applyMask(mask) {
            for (var yy = 0; yy < size; yy++) {
                for (var xx = 0; xx < size; xx++) {
                    var inv;
                    switch (mask) {
                        case 0: inv = (xx + yy) % 2 === 0; break;
                        case 1: inv = yy % 2 === 0; break;
                        case 2: inv = xx % 3 === 0; break;
                        case 3: inv = (xx + yy) % 3 === 0; break;
                        case 4: inv = (Math.floor(xx / 3) + Math.floor(yy / 2)) % 2 === 0; break;
                        case 5: inv = xx * yy % 2 + xx * yy % 3 === 0; break;
                        case 6: inv = (xx * yy % 2 + xx * yy % 3) % 2 === 0; break;
                        default: inv = ((xx + yy) % 2 + xx * yy % 3) % 2 === 0; break;
                    }
                    if (!isFunc[yy][xx] && inv) modules[yy][xx] = !modules[yy][xx];
                }
            }
        }
        function penalty() {
            var score = 0, yy, xx, run, total = 0;
            var lines = [];
            for (yy = 0; yy < size; yy++) {
                lines.push(modules[yy]);
                var col = [];
                for (xx = 0; xx < size; xx++) col.push(modules[xx][yy]);
                lines.push(col);
            }
            var pat1 = [true, false, true, true, true, false, true, false, false, false, false];
            var pat2 = [false, false, false, false, true, false, true, true, true, false, true];
            lines.forEach(function (line) {
                run = 1;
                for (var p = 1; p <= line.length; p++) {
                    if (p < line.length && line[p] === line[p - 1]) run++;
                    else { if (run >= 5) score += 3 + run - 5; run = 1; }
                }
                for (p = 0; p + 11 <= line.length; p++) {
                    var m1 = true, m2 = true;
                    for (var t = 0; t < 11; t++) {
                        if (line[p + t] !== pat1[t]) m1 = false;
                        if (line[p + t] !== pat2[t]) m2 = false;
                    }
                    if (m1) score += 40;
                    if (m2) score += 40;
                }
            });
            for (yy = 0; yy < size - 1; yy++) {
                for (xx = 0; xx < size - 1; xx++) {
                    var c = modules[yy][xx];
                    if (c === modules[yy][xx + 1] && c === modules[yy + 1][xx] && c === modules[yy + 1][xx + 1]) score += 3;
                }
            }
            for (yy = 0; yy < size; yy++) for (xx = 0; xx < size; xx++) if (modules[yy][xx]) total++;
            var all = size * size;
            score += (Math.ceil(Math.abs(total * 20 - all * 10) / all) - 1) * 10;
            return score;
        }
        var best = 0, bestScore = Infinity;
        for (var mask = 0; mask < 8; mask++) {
            applyMask(mask);
            formatBits(mask);
            var sc = penalty();
            if (sc < bestScore) { bestScore = sc; best = mask; }
            applyMask(mask);
        }
        applyMask(best);
        formatBits(best);
        return { size: size, version: ver, modules: modules, codewords: codewords, mask: best };
    }

    function qrCode(segments, ecl, cell, version) {
        var qr = qrEncode(segments, ecl, version);
        return {
            width: qr.size * cell, height: qr.size * cell, version: qr.version,
            svg: matrixToPath(qr.modules, cell, cell)
        };
    }

    // ------------------------------------------------------ Data Matrix ECC200

    // [rows, cols, regionDataRows, regionDataCols, dataCodewords, eccCodewords, blocks]
    var DM_SIZES = [
        [10, 10, 8, 8, 3, 5, 1], [12, 12, 10, 10, 5, 7, 1], [14, 14, 12, 12, 8, 10, 1], [16, 16, 14, 14, 12, 12, 1],
        [18, 18, 16, 16, 18, 14, 1], [20, 20, 18, 18, 22, 18, 1], [22, 22, 20, 20, 30, 20, 1], [24, 24, 22, 22, 36, 24, 1],
        [26, 26, 24, 24, 44, 28, 1], [32, 32, 14, 14, 62, 36, 1], [36, 36, 16, 16, 86, 42, 1], [40, 40, 18, 18, 114, 48, 1],
        [44, 44, 20, 20, 144, 56, 1], [48, 48, 22, 22, 174, 68, 1], [52, 52, 24, 24, 204, 84, 2], [64, 64, 14, 14, 280, 112, 2],
        [72, 72, 16, 16, 368, 144, 4], [80, 80, 18, 18, 456, 192, 4], [88, 88, 20, 20, 576, 224, 4], [96, 96, 22, 22, 696, 272, 4],
        [104, 104, 24, 24, 816, 336, 6], [120, 120, 18, 18, 1050, 408, 6], [132, 132, 20, 20, 1304, 496, 8], [144, 144, 22, 22, 1558, 620, 10],
        [8, 18, 6, 16, 5, 7, 1], [8, 32, 6, 14, 10, 11, 1], [12, 26, 10, 24, 16, 14, 1], [12, 36, 10, 16, 22, 18, 1],
        [16, 36, 14, 16, 32, 24, 1], [16, 48, 14, 22, 49, 28, 1]
    ];

    var DM_FNC1 = -1;

    // bytes: array of byte values, DM_FNC1 for FNC1
    function dmEncodeAscii(bytes) {
        var cw = [];
        var isDigit = function (b) { return b >= 48 && b <= 57; };
        for (var i = 0; i < bytes.length; i++) {
            var c = bytes[i];
            if (c === DM_FNC1) cw.push(232);
            else if (isDigit(c) && i + 1 < bytes.length && isDigit(bytes[i + 1])) {
                cw.push(130 + (c - 48) * 10 + (bytes[i + 1] - 48));
                i++;
            } else if (c > 127) {
                cw.push(235);
                cw.push(c - 127);
            } else cw.push(c + 1);
        }
        return cw;
    }

    function dmPlacement(nrow, ncol) {
        var array = new Array(nrow * ncol).fill(0);
        function module(row, col, chr, bit) {
            if (row < 0) { row += nrow; col += 4 - ((nrow + 4) % 8); }
            if (col < 0) { col += ncol; row += 4 - ((ncol + 4) % 8); }
            array[row * ncol + col] = 10 * chr + bit;
        }
        function utah(row, col, chr) {
            module(row - 2, col - 2, chr, 1); module(row - 2, col - 1, chr, 2);
            module(row - 1, col - 2, chr, 3); module(row - 1, col - 1, chr, 4);
            module(row - 1, col, chr, 5); module(row, col - 2, chr, 6);
            module(row, col - 1, chr, 7); module(row, col, chr, 8);
        }
        function corner1(chr) {
            module(nrow - 1, 0, chr, 1); module(nrow - 1, 1, chr, 2); module(nrow - 1, 2, chr, 3);
            module(0, ncol - 2, chr, 4); module(0, ncol - 1, chr, 5); module(1, ncol - 1, chr, 6);
            module(2, ncol - 1, chr, 7); module(3, ncol - 1, chr, 8);
        }
        function corner2(chr) {
            module(nrow - 3, 0, chr, 1); module(nrow - 2, 0, chr, 2); module(nrow - 1, 0, chr, 3);
            module(0, ncol - 4, chr, 4); module(0, ncol - 3, chr, 5); module(0, ncol - 2, chr, 6);
            module(0, ncol - 1, chr, 7); module(1, ncol - 1, chr, 8);
        }
        function corner3(chr) {
            module(nrow - 3, 0, chr, 1); module(nrow - 2, 0, chr, 2); module(nrow - 1, 0, chr, 3);
            module(0, ncol - 2, chr, 4); module(0, ncol - 1, chr, 5); module(1, ncol - 1, chr, 6);
            module(2, ncol - 1, chr, 7); module(3, ncol - 1, chr, 8);
        }
        function corner4(chr) {
            module(nrow - 1, 0, chr, 1); module(nrow - 1, ncol - 1, chr, 2); module(0, ncol - 3, chr, 3);
            module(0, ncol - 2, chr, 4); module(0, ncol - 1, chr, 5); module(1, ncol - 3, chr, 6);
            module(1, ncol - 2, chr, 7); module(1, ncol - 1, chr, 8);
        }
        var chr = 1, row = 4, col = 0;
        do {
            if (row === nrow && col === 0) corner1(chr++);
            if (row === nrow - 2 && col === 0 && ncol % 4) corner2(chr++);
            if (row === nrow - 2 && col === 0 && ncol % 8 === 4) corner3(chr++);
            if (row === nrow + 4 && col === 2 && !(ncol % 8)) corner4(chr++);
            do {
                if (row < nrow && col >= 0 && !array[row * ncol + col]) utah(row, col, chr++);
                row -= 2; col += 2;
            } while (row >= 0 && col < ncol);
            row += 1; col += 3;
            do {
                if (row >= 0 && col < ncol && !array[row * ncol + col]) utah(row, col, chr++);
                row += 2; col -= 2;
            } while (row < nrow && col >= 0);
            row += 3; col += 1;
        } while (row < nrow || col < ncol);
        if (!array[nrow * ncol - 1]) {
            array[nrow * ncol - 1] = array[nrow * ncol - ncol - 2] = 1;
        }
        return array;
    }

    // opts: { cellW, cellH, rows, cols } rows/cols 0 = automatic (square)
    function dataMatrix(bytes, opts) {
        var cw = dmEncodeAscii(bytes);
        var spec = null;
        for (var i = 0; i < DM_SIZES.length; i++) {
            var s = DM_SIZES[i];
            if (opts.rows || opts.cols) {
                if ((opts.rows && s[0] !== opts.rows) || (opts.cols && s[1] !== opts.cols)) continue;
            } else if (s[0] !== s[1]) continue;
            if (s[4] >= cw.length) { spec = s; break; }
        }
        if (!spec) throw new Error('Data Matrix data does not fit' + (opts.rows || opts.cols ? ' the requested size' : ''));
        var rows = spec[0], cols = spec[1], rRows = spec[2], rCols = spec[3];
        var dataLen = spec[4], eccLen = spec[5], blocks = spec[6];
        // pad
        if (cw.length < dataLen) cw.push(129);
        while (cw.length < dataLen) {
            var pos = cw.length + 1;
            var v = 129 + ((149 * pos) % 253) + 1;
            if (v > 254) v -= 254;
            cw.push(v);
        }
        var eccPerBlock = eccLen / blocks;
        var divisor = rsDivisor(eccPerBlock, 0x12D, 2);
        var all = cw.slice();
        for (var b = 0; b < blocks; b++) {
            var blockData = [];
            for (var k = b; k < dataLen; k += blocks) blockData.push(cw[k]);
            var ecc = rsRemainder(blockData, divisor, 0x12D);
            for (var e = 0; e < ecc.length; e++) all[dataLen + e * blocks + b] = ecc[e];
        }
        var regionsV = rows / (rRows + 2), regionsH = cols / (rCols + 2);
        var nrow = rRows * regionsV, ncol = rCols * regionsH;
        var placement = dmPlacement(nrow, ncol);
        var matrix = [];
        for (var y = 0; y < rows; y++) matrix.push(new Array(cols).fill(false));
        // finder patterns and clock tracks for each region
        for (var ry = 0; ry < regionsV; ry++) {
            for (var rx = 0; rx < regionsH; rx++) {
                var top = ry * (rRows + 2), left = rx * (rCols + 2);
                var h = rRows + 2, w = rCols + 2;
                for (var xx = 0; xx < w; xx++) {
                    matrix[top + h - 1][left + xx] = true;
                    matrix[top][left + xx] = xx % 2 === 0;
                }
                for (var yy = 0; yy < h; yy++) {
                    matrix[top + yy][left] = true;
                    matrix[top + yy][left + w - 1] = (yy % 2 === 1);
                }
            }
        }
        for (var r = 0; r < nrow; r++) {
            for (var c = 0; c < ncol; c++) {
                var val = placement[r * ncol + c];
                var dark;
                if (val === 1) dark = true;
                else if (val > 9) {
                    var chrIdx = Math.floor(val / 10) - 1, bit = val % 10;
                    dark = ((all[chrIdx] >>> (8 - bit)) & 1) === 1;
                } else dark = false;
                var symRow = Math.floor(r / rRows) * (rRows + 2) + 1 + (r % rRows);
                var symCol = Math.floor(c / rCols) * (rCols + 2) + 1 + (c % rCols);
                matrix[symRow][symCol] = dark;
            }
        }
        return {
            width: cols * opts.cellW, height: rows * opts.cellH,
            svg: matrixToPath(matrix, opts.cellW, opts.cellH), rows: rows, cols: cols,
            codewords: all, matrix: matrix
        };
    }

    return {
        escapeXml: escapeXml,
        mod10: mod10,
        placeholder: placeholder,
        ratioBarcode: ratioBarcode,
        code93: code93,
        postnet: postnet,
        eanUpc: eanUpc,
        code128: code128,
        gs1128Carton: gs1128Carton,
        simpleBinary: simpleBinary,
        qrSegment: qrSegment,
        qrEncode: qrEncode,
        qrCode: qrCode,
        dataMatrix: dataMatrix,
        DM_FNC1: DM_FNC1,
        // exposed for tests
        _tables: { CODE39: CODE39, CODABAR: CODABAR, TWO_OF_FIVE: TWO_OF_FIVE, CODE93_PATTERNS: CODE93_PATTERNS },
        _satoCode128ToText: satoCode128ToText,
        _dmEncodeAscii: dmEncodeAscii
    };
})();
