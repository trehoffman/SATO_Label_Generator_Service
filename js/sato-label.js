/*
 * SATO SBPL interpreter (SatoPrinter) and label builder (SatoLabel).
 *
 * Command behaviour follows docs/CL4NX Programming Reference.pdf; the section
 * numbers in comments (for example "7.5") refer to that document.
 *
 * The printer renders every label as an SVG whose user units are printer dots.
 */
function SatoPrinter() {
    var me = this;

    this.code_type = 'non-standard'; //standard or non-standard
    this.dotsPerMm = 8; //for 203 dpi print heads, 12 for 305, 24 for 609
    this.defaultMedia = { width: 812, height: 812 };
    this.maxPreviewCopies = 10;
    this.illegal_characters = ['{', '}', '^', '~', '@', '!', ']'];
    this.commands = new Commands();
    this.fonts = new Fonts();

    this.setCodeType = function (code_type) {
        switch (code_type.toLowerCase()) {
            case 'standard':
                me.code_type = 'standard';
                break;
            default:
                me.code_type = 'non-standard';
        }
    };

    function esc(text) {
        return SatoBarcode.escapeXml(text);
    }

    function int(value, fallback) {
        var n = parseInt(value, 10);
        return isNaN(n) ? fallback : n;
    }

    function stripNewlines(text) {
        return String(text).replace(/[\r\n]/g, '');
    }

    // ------------------------------------------------------------ tokenizer

    // Returns [{ cmd, command, params }]. cmd is null for text that is not a command.
    this.tokenize = function (code) {
        code = String(code || '');
        var tokens = [];
        var current = null;
        var stray = '';

        function start(command, params) {
            current = { cmd: command.command, command: command, params: params || '' };
            tokens.push(current);
        }

        if (me.code_type === 'standard') {
            var i = 0;
            while (i < code.length) {
                var ch = code[i];
                if (ch === '\x02' || ch === '\x03') { i++; continue; }
                if (ch === '\x1b') {
                    var escMatch = me.commands.match(code.substr(i + 1, 4));
                    if (escMatch) {
                        start(escMatch);
                        i += 1 + escMatch.command.length;
                        continue;
                    }
                }
                if (ch === '<') {
                    var close = code.indexOf('>', i + 1);
                    if (close > i && close - i <= 10) {
                        var inner = code.substring(i + 1, close);
                        var exact = me.commands.get(inner);
                        if (exact) {
                            start(exact);
                            i = close + 1;
                            continue;
                        }
                        // tolerate forms such as <V100> or <DN0010>
                        var prefix = me.commands.match(inner);
                        if (prefix && /^[0-9,]+$/.test(inner.substr(prefix.command.length))) {
                            start(prefix, inner.substr(prefix.command.length));
                            i = close + 1;
                            continue;
                        }
                    }
                }
                if (current) current.params += ch;
                else stray += ch;
                i++;
            }
        } else {
            var parts = code.replace(/[{}\x02\x03]/g, '').split('^');
            stray = parts.shift();
            parts.forEach(function (part) {
                var match = me.commands.match(part);
                if (match) {
                    start(match, part.substr(match.command.length));
                } else {
                    current = null;
                    tokens.push({ cmd: null, params: part });
                }
            });
        }
        if (stray.trim()) tokens.unshift({ cmd: null, params: stray });
        return tokens;
    };

    // Kept for compatibility with the previous implementation.
    this.getSegments = function (code) {
        return me.tokenize(code).map(function (t) { return (t.cmd || '') + t.params; });
    };

    // ------------------------------------------------------------ rendering

    this.html = function (code) {
        var result = me.run(code);
        var html = '';
        result.labels.forEach(function (label) {
            html += '<div class="sato-label-wrap">'
                + '<div class="sato-label-caption">' + esc(label.caption) + '</div>'
                + label.svg + '</div>';
        });
        if (result.notes.length) {
            html += '<ul class="sato-notes">';
            result.notes.forEach(function (n) { html += '<li>' + esc(n) + '</li>'; });
            html += '</ul>';
        }
        return html;
    };

    // Interprets a whole data stream. Returns { labels: [{svg, caption}], notes: [] }.
    this.run = function (code) {
        var mem = {
            media: { width: me.defaultMedia.width, height: me.defaultMedia.height },
            baseRef: { h: 0, v: 0 },
            overlay: null,
            cardOverlays: {},
            formats: {},
            lastJob: null,
            clockOffset: 0
        };
        var out = { labels: [], notes: [] };
        var tokens = me.tokenize(code);
        var job = null;
        var outside = [];
        tokens.forEach(function (t) {
            if (t.cmd === 'A') {
                if (job) printJob(mem, job, false, out);
                job = [];
            } else if (t.cmd === 'Z') {
                if (job) printJob(mem, job, true, out);
                job = null;
            } else if (job) {
                job.push(t);
            } else {
                outside.push(t);
            }
        });
        if (job) printJob(mem, job, false, out);
        reportOutside(mem, outside, out);
        out.notes = unique(out.notes);
        return out;
    };

    function unique(list) {
        var seen = {};
        return list.filter(function (x) {
            if (seen[x]) return false;
            seen[x] = true;
            return true;
        });
    }

    function reportOutside(mem, tokens, out) {
        var ignored = [];
        tokens.forEach(function (t) {
            if (t.cmd === null) {
                if (t.params.trim()) out.notes.push('Not a command (ignored): "' + t.params.trim().substr(0, 20) + '"');
                return;
            }
            if (t.command && t.command.prefix === 'DC2') return;
            ignored.push('<' + t.cmd + '>');
        });
        if (ignored.length) {
            out.notes.push('Commands outside <A> ... <Z> are ignored: ' + unique(ignored).join(' '));
        }
    }

    function quantityOf(tokens) {
        var q = 1;
        tokens.forEach(function (t) {
            if (t.cmd === 'Q') q = Math.max(1, Math.min(999999, int(stripNewlines(t.params).trim(), 1)));
        });
        return q;
    }

    function findToken(tokens, cmd) {
        for (var i = 0; i < tokens.length; i++) if (tokens[i].cmd === cmd) return tokens[i];
        return null;
    }

    function keyNumber(params) {
        var m = /(\d+)/.exec(params || '');
        return m ? parseInt(m[1], 10) : 0;
    }

    function printJob(mem, tokens, terminated, out) {
        var notes = out.notes;
        var fieldData = {};
        if (!terminated) notes.push('A label is missing its Stop Code <Z>; the printer would not print it yet.');

        // 14.8 Format registration <YS> (with 14.9 </N> fields)
        var ys = findToken(tokens, 'YS');
        if (ys) {
            var regKey = keyNumber(ys.params);
            mem.formats[regKey] = tokens.filter(function (t) {
                return ['YS', 'CC', 'Q'].indexOf(t.cmd) < 0;
            });
            notes.push('Format ' + regKey + ' registered with <YS>; registration jobs are not printed.');
            return;
        }
        // 14.10 Format call <YR> with 14.11 </D> field data
        var yr = findToken(tokens, 'YR');
        if (yr) {
            var fmt = mem.formats[keyNumber(yr.params)];
            if (!fmt) {
                notes.push('<YR>: format ' + keyNumber(yr.params) + ' has not been registered with <YS>.');
            } else {
                tokens.forEach(function (t) {
                    if (t.cmd !== '/D') return;
                    var m = /^,?(\d+),([\s\S]*)$/.exec(t.params);
                    if (m) fieldData[parseInt(m[1], 10)] = m[2].replace(/[\r\n]+$/, '');
                });
                var expanded = [];
                tokens.forEach(function (t) {
                    if (t.cmd === 'YR') expanded = expanded.concat(fmt);
                    else if (t.cmd !== '/D') expanded.push(t);
                });
                tokens = expanded;
            }
        }
        // 12.14 Reprint <C>
        if (findToken(tokens, 'C')) {
            if (!mem.lastJob) {
                notes.push('<C> (reprint): there is no previous label to reprint.');
                return;
            }
            tokens = mem.lastJob.tokens;
        }

        var quantity = quantityOf(tokens);
        var dynamic = tokens.some(function (t) { return t.cmd === 'F' || t.cmd === 'FX' || t.cmd === 'WA'; });
        var copies = Math.min(quantity, me.maxPreviewCopies);
        var renders = [];
        for (var c = 0; c < copies; c++) {
            if (c > 0 && !dynamic) renders.push(renders[0]);
            else renders.push(interpret(mem, tokens, c, fieldData));
        }
        var first = renders[0];
        first.notes.forEach(function (n) { notes.push(n); });

        // 7.14 Store form overlay <&> and 14.6 <&S>: stored, not printed
        var store = findToken(tokens, '&');
        var storeCard = findToken(tokens, '&S');
        if (store || storeCard) {
            var stored = first.elements.map(function (e) { return e.svg; }).join('');
            if (store) {
                mem.overlay = stored;
                notes.push('Form overlay stored with <&>; recall it with </>.');
            } else {
                mem.cardOverlays[keyNumber(storeCard.params)] = stored;
                notes.push('Form overlay ' + keyNumber(storeCard.params) + ' stored with <&S>; recall it with <&R>.');
            }
            return;
        }

        // 7.16 Partial edit <0>: previous label with fields at the same position replaced
        if (findToken(tokens, '0')) {
            if (!mem.lastJob) {
                notes.push('<0> (partial edit): there is no previous label to edit.');
            } else {
                var base = mem.lastJob.elements;
                renders = renders.map(function (r) {
                    var keys = {};
                    r.elements.forEach(function (e) { if (e.key) keys[e.key] = true; });
                    var kept = base.filter(function (e) { return !e.key || !keys[e.key]; });
                    return { elements: kept.concat(r.elements), notes: r.notes, info: r.info };
                });
            }
        }

        mem.lastJob = { tokens: tokens, elements: renders[0].elements };

        var index = out.labels.length;
        renders.forEach(function (r, i) {
            var media = mem.media;
            var caption = 'Label ' + (index + i + 1) + (quantity > 1 ? ' (copy ' + (i + 1) + ' of ' + quantity + ')' : '')
                + ' \u00b7 ' + media.width + ' \u00d7 ' + media.height + ' dots ('
                + mm(media.width) + ' \u00d7 ' + mm(media.height) + ' mm)';
            if (r.info.jobId) caption += ' \u00b7 Job ID ' + r.info.jobId;
            if (r.info.jobName) caption += ' \u00b7 ' + r.info.jobName;
            out.labels.push({ svg: labelSvg(r.elements, media, mem.baseRef), caption: caption, width: media.width, height: media.height });
        });
        if (quantity > copies) {
            notes.push('Print quantity is ' + quantity + '; the preview shows the first ' + copies + ' labels.');
        }
    }

    function mm(dots) {
        return String(Math.round(dots / me.dotsPerMm * 10) / 10);
    }

    function labelSvg(elements, media, baseRef) {
        var w = media.width, h = media.height;
        var body = elements.map(function (e) { return e.svg; }).join('');
        if (baseRef.h || baseRef.v) body = '<g transform="translate(' + baseRef.h + ' ' + baseRef.v + ')">' + body + '</g>';
        return '<svg class="sato-label" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '"'
            + ' width="' + w + '" height="' + h + '" style="isolation:isolate">'
            + '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#fff"/>'
            + body + '</svg>';
    }

    // ------------------------------------------------------------ interpreter

    // Commands that change printer settings, communication or memory cards and
    // therefore have nothing to show in a preview.
    var NON_VISUAL = [
        'ID', 'WK', 'CR', 'CS', '#F', '#E', 'EP', '~', 'CT', 'NC', '~A', '~B', '*', '@', 'PO', 'IG', 'PH', 'PM',
        'KM', 'KG', 'CE', 'TK', 'TW', 'CL', 'CC', 'FM', 'BJF', 'FP', 'BJS', 'GI', 'GT', 'PI', 'T1', 'T2', 'BJ', 'BJD',
        'IK', 'IP0', 'IP5', 'RU', 'TU', 'KS', 'Q', 'C', '0', '&', '&S', 'YS', 'YR', '/D'
    ];
    var TWO_D_DATA = ['DN', 'DS', 'DC', 'QV', 'DV', 'FX'];

    function newState(mem, copy, fieldData) {
        return {
            mem: mem,
            copy: copy,
            fieldData: fieldData || {},
            h: 0,
            v: 0,
            pitch: 2,
            exp: [1, 1],
            rot: 0,
            rRot: 0,
            proportional: true,
            lineFeed: null,
            seq: null,
            seqFX: null,
            ratio: null,
            kanjiCode: 0,
            outline: { type: 'A', width: 50, height: 50, design: 0 },
            font: null,
            pending2D: null,
            pendingHri: null,
            field: null,
            calendarAdd: null,
            prev: null,
            elements: [],
            notes: [],
            ignored: [],
            info: {},
            quantity: 1
        };
    }

    function interpret(mem, tokens, copy, fieldData) {
        var st = newState(mem, copy, fieldData);
        for (var i = 0; i < tokens.length; i++) {
            var t = tokens[i];
            if (st.pending2D && TWO_D_DATA.indexOf(t.cmd) < 0) flush2D(st);
            if (st.pendingHri && !(t.cmd && me.fonts.get(t.cmd) && me.fonts.get(t.cmd).hri)) st.pendingHri = null;
            try {
                exec(st, t);
            } catch (e) {
                st.notes.push('<' + t.cmd + '>: ' + e.message);
            }
            st.prev = t.cmd;
        }
        if (st.pending2D) flush2D(st);
        if (st.ignored.length) {
            st.notes.push('Printer setting commands with no effect on the preview: '
                + unique(st.ignored).map(function (c) { return '<' + c + '>'; }).join(' '));
        }
        return { elements: st.elements, notes: st.notes, info: st.info };
    }

    function exec(st, t) {
        if (t.cmd === null) {
            if (t.params.trim()) st.notes.push('Unknown command (ignored): ^' + t.params.trim().substr(0, 12));
            return;
        }
        var font = me.fonts.get(t.cmd);
        if (font) return fontCommand(st, font, t.params);
        if (handlers[t.cmd]) return handlers[t.cmd](st, t.params, t);
        if (t.command && t.command.prefix === 'DC2') return;
        if (NON_VISUAL.indexOf(t.cmd) >= 0) {
            if (['Q', 'C', '0', '&', '&S', 'YS', 'YR', '/D', 'ID', 'WK'].indexOf(t.cmd) < 0) st.ignored.push(t.cmd);
            return;
        }
        st.notes.push('<' + t.cmd + '> (' + (t.command ? t.command.description : '') + ') is not emulated.');
    }

    // Position, rotation and base-reference transform for an element.
    function snapshot(st) {
        return { h: st.h, v: st.v, rot: st.rot, rRot: st.rRot, media: st.mem.media };
    }

    function rTransform(rRot, media) {
        switch (rRot) {
            case 90: return 'translate(0 ' + media.height + ') rotate(-90)';
            case 180: return 'translate(' + media.width + ' ' + media.height + ') rotate(180)';
            case 270: return 'translate(' + media.width + ' 0) rotate(90)';
        }
        return '';
    }

    function place(st, inner, snap) {
        snap = snap || snapshot(st);
        var wrap = function (content) {
            var g = '<g transform="translate(' + snap.h + ' ' + snap.v + ')' + (snap.rot ? ' rotate(' + (-snap.rot) + ')' : '') + '">'
                + content + '</g>';
            if (snap.rRot) g = '<g transform="' + rTransform(snap.rRot, snap.media) + '">' + g + '</g>';
            return g;
        };
        var el = { key: snap.h + ',' + snap.v, svg: wrap(inner), wrap: wrap };
        st.elements.push(el);
        return el;
    }

    function placeSymbol(st, symbol, snap) {
        return place(st, symbol.svg, snap);
    }

    // Field substitution (</N> + </D>) and sequential numbering (<F>).
    function resolveData(st, data) {
        if (st.field) {
            var f = st.field;
            st.field = null;
            if (st.fieldData[f.num] !== undefined) data = st.fieldData[f.num];
            if (f.digits) data = data.substr(0, f.digits);
        }
        if (st.seq) {
            data = applySequence(data, st.seq, st.copy);
            st.seq = null;
        }
        return data;
    }

    function applySequence(data, seq, copy) {
        var steps = Math.floor(copy / seq.repeat) * seq.step * (seq.sign === '-' ? -1 : 1);
        if (!steps) return data;
        var base = seq.hex ? 16 : 10;
        var re = seq.hex ? /[0-9A-Fa-f]/ : /[0-9]/;
        var end = Math.max(0, data.length - seq.invalid);
        var stop = end;
        while (stop > 0 && !re.test(data[stop - 1])) stop--;
        var startIdx = stop;
        while (startIdx > 0 && re.test(data[startIdx - 1]) && stop - startIdx < seq.digits) startIdx--;
        if (startIdx === stop) return data;
        var field = data.substring(startIdx, stop);
        var modulus = Math.pow(base, field.length);
        var value = ((parseInt(field, base) + steps) % modulus + modulus) % modulus;
        var text = value.toString(base).toUpperCase();
        while (text.length < field.length) text = '0' + text;
        return data.substr(0, startIdx) + text + data.substr(stop);
    }

    function textData(st, data) {
        if (st.lineFeed === null) return stripNewlines(data);
        return data.replace(/\r\n|\r/g, '\n').replace(/\n+$/, '');
    }

    // ------------------------------------------------------------ text

    // Average advance width (in em) of upper case letters and digits for a font,
    // measured in the browser so that text fills its SATO character cell.
    var aspectCache = {};
    function measuredAspect(spec) {
        var key = spec.family + '|' + (spec.weight || '') + '|' + (spec.italic ? 'i' : '');
        if (aspectCache[key] !== undefined) return aspectCache[key];
        var value = spec.aspect || 0.6;
        try {
            var canvas = document.createElement('canvas');
            var ctx = canvas.getContext('2d');
            ctx.font = (spec.italic ? 'italic ' : '') + (spec.weight || 'normal') + ' 100px ' + spec.family;
            var sample = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            var measured = ctx.measureText(sample).width / sample.length / 100;
            if (measured > 0.2 && measured < 1.5) value = measured;
        } catch (e) { /* not in a browser: keep the nominal value */ }
        aspectCache[key] = value;
        return value;
    }

    // spec: { w, h, pitch, fixed, family, weight, italic, aspect, vertical, fill }
    function textLine(line, spec, top) {
        var chars = Array.from(line);
        var fs = spec.h;
        var baseline = top + spec.h * 0.82;
        var aspect = spec.aspect === 1 ? 1 : measuredAspect(spec);
        var sx = (spec.w * (spec.fixed ? 0.92 : 0.9)) / (fs * aspect);
        sx = Math.round(sx * 1000) / 1000;
        var attrs = ' font-family="' + esc(spec.family) + '" font-size="' + fs + '"'
            + (spec.weight ? ' font-weight="' + spec.weight + '"' : '')
            + (spec.italic ? ' font-style="italic"' : '')
            + ' fill="' + (spec.fill || '#000') + '"'
            + (spec.stroke ? ' stroke="' + spec.stroke + '" stroke-width="' + spec.strokeWidth + '"' : '')
            + ' xml:space="preserve"';
        if (spec.vertical) {
            var out = '';
            chars.forEach(function (ch, i) {
                out += '<text x="' + spec.w / 2 + '" y="' + (i * (spec.h + spec.pitch) + spec.h * 0.82) + '" text-anchor="middle"'
                    + attrs + '>' + esc(ch) + '</text>';
            });
            return out;
        }
        if (spec.fixed) {
            var xs = chars.map(function (ch, i) {
                return Math.round(((i * (spec.w + spec.pitch) + spec.w / 2) / sx) * 100) / 100;
            });
            return '<text x="' + xs.join(' ') + '" y="' + baseline + '" text-anchor="middle" transform="scale(' + sx + ' 1)"'
                + attrs + '>' + esc(line) + '</text>';
        }
        return '<text x="0" y="' + baseline + '" transform="scale(' + sx + ' 1)" letter-spacing="'
            + Math.round(spec.pitch / sx * 100) / 100 + '"' + attrs + '>' + esc(line) + '</text>';
    }

    function textExtent(lines, spec) {
        var longest = 0;
        lines.forEach(function (l) { longest = Math.max(longest, Array.from(l).length); });
        if (spec.vertical) {
            return { width: spec.w, height: longest * (spec.h + spec.pitch) - spec.pitch };
        }
        var width = longest * (spec.w + spec.pitch) - spec.pitch;
        return { width: Math.max(width, 0), height: lines.length * spec.h + (lines.length - 1) * (spec.lineGap || 0) };
    }

    function textInner(text, spec) {
        var lines = text.split('\n');
        var inner = '';
        lines.forEach(function (line, i) {
            inner += textLine(line, spec, i * (spec.h + (spec.lineGap || 0)));
        });
        return { svg: inner, extent: textExtent(lines, spec) };
    }

    // Outline font designs, 8.18 ESC+$
    function designText(text, spec, design) {
        var plain = textInner(text, spec);
        var ext = plain.extent;
        var pad = Math.round(spec.h * 0.08);
        var bg = '<rect x="' + (-pad) + '" y="' + (-pad) + '" width="' + (ext.width + pad * 2) + '" height="' + (ext.height + pad * 2) + '" fill="#000"/>';
        var shadowOffset = Math.max(2, Math.round(spec.h * 0.06));
        var variant = function (fill, extra) {
            var s = {};
            for (var k in spec) s[k] = spec[k];
            s.fill = fill;
            if (extra) for (var e in extra) s[e] = extra[e];
            return textInner(text, s).svg;
        };
        var shadow = function (fill, extra) {
            return '<g transform="translate(' + shadowOffset + ' ' + shadowOffset + ')">' + variant(fill, extra) + '</g>';
        };
        var italic = function (svg) {
            var base = spec.h * 0.82;
            return '<g transform="translate(0 ' + base + ') skewX(-15) translate(0 ' + (-base) + ')">' + svg + '</g>';
        };
        switch (design) {
            case 1: return bg + variant('#fff');
            case 2: return variant('#444');
            case 3: return variant('#777');
            case 4: return variant('#aaa');
            case 5: return shadow('#000') + variant('#fff', { stroke: '#000', strokeWidth: Math.max(1, Math.round(spec.h / 30)) });
            case 6: return bg + shadow('#888') + variant('#fff');
            case 7: return '<g transform="translate(' + ext.width + ' 0) scale(-1 1)">' + plain.svg + '</g>';
            case 8: return italic(plain.svg);
            case 9: return bg + italic(shadow('#888') + variant('#fff'));
        }
        return plain.svg;
    }

    function drawText(st, text, spec, design) {
        spec.lineGap = st.lineFeed || 0;
        var svg = design ? designText(text, spec, design) : textInner(text, spec).svg;
        return place(st, svg);
    }

    function fontSpec(st, font) {
        var size = font.sizeFor(me.dotsPerMm);
        return {
            w: size.width * st.exp[0],
            h: size.height * st.exp[1],
            pitch: st.pitch * st.exp[0],
            fixed: !(font.proportional && st.proportional),
            family: font.family,
            weight: font.weight,
            aspect: font.aspect,
            vertical: font.vertical
        };
    }

    function fontCommand(st, font, params) {
        var data = params;
        if (font.comma && data[0] === ',') data = data.substr(1);
        if (font.smoothing && /^[01]/.test(data)) data = data.substr(1);
        if (font.kanji) {
            var mode = data[0] || 'H';
            data = decodeKanji(stripNewlines(data.substr(1)), 'HIJK'.indexOf(mode) >= 0, st.kanjiCode);
        }
        data = textData(st, data);
        if (st.pendingHri && font.hri) {
            drawHri(st, font, stripNewlines(data));
            return;
        }
        st.font = font;
        if (!data.length && !st.field) return;
        data = resolveData(st, data);
        drawText(st, data, fontSpec(st, font));
    }

    function decodeBytes(bytes, encoding) {
        try {
            return new TextDecoder(encoding).decode(new Uint8Array(bytes));
        } catch (e) {
            return String.fromCharCode.apply(null, bytes);
        }
    }

    // Data typed as text is used as is; data sent as raw bytes is decoded.
    function decodeTextBytes(data, encoding) {
        if (/[^\x00-\xFF]/.test(data)) return data;
        if (encoding === 'utf-16be' || encoding === 'utf-16le') {
            return data.indexOf('\x00') >= 0 ? decodeBytes(charBytes(data), encoding) : data;
        }
        return /[\x80-\xFF]/.test(data) ? decodeBytes(charBytes(data), encoding) : data;
    }

    function hexBytes(text) {
        var hex = String(text).replace(/[^0-9A-Fa-f]/g, '');
        var bytes = [];
        for (var i = 0; i + 1 < hex.length; i += 2) bytes.push(parseInt(hex.substr(i, 2), 16));
        return bytes;
    }

    function charBytes(text) {
        var bytes = [];
        for (var i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i) & 0xFF);
        return bytes;
    }

    // 7.13 Kanji code: 0 = JIS, 1 = Shift JIS, 2 = Unicode (UTF-16BE)
    function decodeKanji(data, hexMode, kanjiCode) {
        if (!hexMode && /[^\x00-\xFF]/.test(data)) return data; // already text
        var bytes = hexMode ? hexBytes(data) : charBytes(data);
        if (kanjiCode === 1) return decodeBytes(bytes, 'shift_jis');
        if (kanjiCode === 2) return decodeBytes(bytes, 'utf-16be');
        return decodeBytes([0x1B, 0x24, 0x42].concat(bytes).concat([0x1B, 0x28, 0x42]), 'iso-2022-jp');
    }

    function dotsOrPoints(value) {
        value = String(value).trim();
        if (/^P\d+$/i.test(value)) return Math.round(parseInt(value.substr(1), 10) * 0.35 * me.dotsPerMm);
        return int(value, 0);
    }

    // ------------------------------------------------------------ barcodes

    var RATIO_TYPES = { '0': 'codabar', '1': 'code39', '2': 'itf', '5': 'industrial25', '6': 'matrix25' };

    function barcodeData(st, data) {
        return resolveData(st, stripNewlines(data));
    }

    // Intercharacter gap from Character Pitch <P> given right before the barcode (9 (3)).
    function gapFor(st, narrowSpace, multiplier) {
        if (st.prev === 'P' && st.pitch >= 1) return st.pitch * multiplier;
        return narrowSpace;
    }

    function ratioWidths(st, kind, nb) {
        var n = kind === 'BD' ? nb * 2 : nb;
        var w = kind === 'B' ? nb * 3 : (kind === 'D' ? nb * 2 : nb * 5);
        return { nb: n, wb: w, ns: n, ws: w, gap: gapFor(st, n, nb) };
    }

    function checkRange(value, min, max, what) {
        if (isNaN(value) || value < min || value > max) throw new Error(what + ' must be ' + min + ' to ' + max);
    }

    // 9.1 <B>, 9.2 <D>, 9.4 <BD>: abbcccn~n
    function barcodeByRatio(kind, st, p) {
        var type = p[0];
        var rest = p.substr(1);
        switch (type) {
            case 'G': return handlers.BG(st, rest);
            case 'I': return handlers.BI(st, rest);
            case 'P': return handlers.BP(st, /^\d{5}(\d{5}|\d{6}|\d{9}|\d{11})\s*$/.test(rest) ? rest.substr(5) : rest);
            case 'S': return handlers.BS(st, rest);
            case 'F': return handlers.BF(st, rest);
        }
        var nb = int(rest.substr(0, 2), NaN);
        var height = int(rest.substr(2, 3), NaN);
        checkRange(nb, 1, 36, 'Narrow bar width');
        checkRange(height, 1, 999, 'Barcode height');
        var data = barcodeData(st, rest.substr(5));
        if (RATIO_TYPES[type]) {
            return placeSymbol(st, SatoBarcode.ratioBarcode(RATIO_TYPES[type], data, ratioWidths(st, kind, nb), height));
        }
        var ean = { '3': 'EAN13', '4': 'EAN8', 'H': 'UPCA' }[type];
        if (ean) {
            var sym = SatoBarcode.eanUpc(ean, data, nb, height, { guards: kind !== 'B', hri: kind === 'BD' ? {} : null });
            var el = placeSymbol(st, sym);
            if (kind === 'D') st.pendingHri = { el: el, kind: ean, data: data, module: nb, height: height };
            return el;
        }
        switch (type) {
            case 'A': return placeSymbol(st, SatoBarcode.simpleBinary('MSI', data, nb, height));
            case 'C': return placeSymbol(st, SatoBarcode.code93(data, nb, height));
            case 'E': return placeSymbol(st, SatoBarcode.eanUpc('UPCE', data, nb, height, {}));
        }
        throw new Error('unknown barcode type "' + type + '"');
    }

    function drawHri(st, font, text) {
        var ph = st.pendingHri;
        st.pendingHri = null;
        var size = font.sizeFor(me.dotsPerMm).height * st.exp[1];
        var sym = SatoBarcode.eanUpc(ph.kind, ph.data, ph.module, ph.height, {
            guards: true, outerDigitsLong: ph.outerLong, hri: { family: font.family, size: size }, hriText: text
        });
        ph.el.svg = ph.el.wrap(sym.svg);
    }

    function upcGuarded(st, p, withHri) {
        if (p[0] !== 'H') throw new Error('barcode type must be H (UPC-A)');
        var nb = int(p.substr(1, 2), NaN), height = int(p.substr(3, 3), NaN);
        checkRange(nb, 1, 36, 'Narrow bar width');
        checkRange(height, 1, 999, 'Barcode height');
        var data = barcodeData(st, p.substr(6));
        var sym = SatoBarcode.eanUpc('UPCA', data, nb, height, { guards: true, outerDigitsLong: true, hri: withHri ? {} : null });
        var el = placeSymbol(st, sym);
        if (!withHri) st.pendingHri = { el: el, kind: 'UPCA', data: data, module: nb, height: height, outerLong: true };
        return el;
    }

    // ------------------------------------------------------------ 2D codes

    function start2D(st, type, opts) {
        st.pending2D = opts;
        opts.type = type;
        opts.snap = snapshot(st);
        opts.parts = opts.parts || [];
        if (st.seqFX) {
            opts.seqFX = st.seqFX;
            st.seqFX = null;
        }
    }

    function applyFX(data, fx, copy) {
        if (!fx) return data;
        var steps = Math.floor(copy / fx.repeat) * fx.step * (fx.sign === '-' ? -1 : 1);
        if (!steps) return data;
        var start = fx.position - 1;
        var field = data.substr(start, fx.digits);
        if (!/^\d+$/.test(field)) return data;
        var modulus = Math.pow(10, field.length);
        var value = ((parseInt(field, 10) + steps) % modulus + modulus) % modulus;
        var text = String(value);
        while (text.length < field.length) text = '0' + text;
        return data.substr(0, start) + text + data.substr(start + field.length);
    }

    function pdf417Size(dataLength, opts) {
        var ecc = Math.pow(2, (opts.security || 0) + 1);
        var total = Math.ceil(dataLength / 1.8) + 1 + ecc;
        var cols = opts.cols, rows = opts.rows;
        if (!cols && !rows) cols = Math.max(1, Math.min(30, Math.round(Math.sqrt(total / 3))));
        if (!rows) rows = Math.max(3, Math.min(90, Math.ceil(total / cols)));
        if (!cols) cols = Math.max(1, Math.min(30, Math.ceil(total / rows)));
        var modules = opts.truncated ? 17 * cols + 35 : 17 * cols + 69;
        return { width: modules * opts.moduleW, height: rows * opts.moduleH };
    }

    function flush2D(st) {
        var p = st.pending2D;
        st.pending2D = null;
        var text = p.parts.map(function (part) { return part.text; }).join('');
        var sym;
        try {
            switch (p.type) {
                case 'qr':
                    var parts = p.parts.filter(function (part) { return part.text.length; });
                    if (!parts.length) throw new Error('no data (<DN>/<DS>) for the QR code');
                    var segments = parts.map(function (part) { return SatoBarcode.qrSegment(part.mode, part.text); });
                    sym = SatoBarcode.qrCode(segments, p.ecl, p.cell, p.version);
                    if (p.model1) st.notes.push('QR Code Model 1 (<2D31>) is previewed as Model 2.');
                    break;
                case 'dm':
                    if (!text.length) throw new Error('no data for the Data Matrix code');
                    text = applyFX(text, p.seqFX, st.copy);
                    var bytes = [];
                    var gs1 = p.gs1;
                    var chars = Array.from(text);
                    if (gs1 && !(chars[0] === '\x1b' && chars[1] === '1')) bytes.push(SatoBarcode.DM_FNC1);
                    for (var i = 0; i < chars.length; i++) {
                        var ch = chars[i];
                        if (gs1 && ch === '\x1b' && chars[i + 1] === '1') { bytes.push(SatoBarcode.DM_FNC1); i++; continue; }
                        if (gs1 && ch === '\x1b' && chars[i + 1] === '\x1b') { bytes.push(0x1B); i++; continue; }
                        if (ch === '~' && chars[i + 1] === '~') { bytes.push(0x7E); i++; continue; }
                        var code = ch.codePointAt(0);
                        if (code > 255) {
                            unescape(encodeURIComponent(ch)).split('').forEach(function (b) { bytes.push(b.charCodeAt(0)); });
                        } else bytes.push(code);
                    }
                    sym = SatoBarcode.dataMatrix(bytes, { cellW: p.cellW, cellH: p.cellH, rows: p.rows, cols: p.cols });
                    break;
                case 'pdf417':
                    var size = pdf417Size(text.length, p);
                    sym = SatoBarcode.placeholder(p.truncated ? 'Truncated PDF417' : 'PDF417', text, size.width, size.height);
                    break;
                case 'micropdf':
                    var msize = pdf417Size(text.length, { moduleW: p.moduleW, moduleH: p.moduleH, cols: p.cols || 2, rows: p.rows, security: 1, truncated: true });
                    sym = SatoBarcode.placeholder('MicroPDF417', text, msize.width, msize.height);
                    break;
                case 'maxi':
                    sym = SatoBarcode.placeholder('MaxiCode', text, 28.14 * me.dotsPerMm, 26.91 * me.dotsPerMm);
                    break;
                case 'microqr':
                    var modules = p.version >= 1 && p.version <= 4 ? 9 + 2 * p.version : 17;
                    sym = SatoBarcode.placeholder('Micro QR', text, modules * p.cell, modules * p.cell);
                    break;
            }
        } catch (e) {
            st.notes.push(p.label + ': ' + e.message);
            return;
        }
        if (sym.placeholder) st.notes.push(p.label + ' is shown as a placeholder of approximate size; its encoding is not emulated.');
        placeSymbol(st, sym, p.snap);
    }

    // ------------------------------------------------------------ graphics

    function bitsToMatrix(bytes, bytesPerRow, rows) {
        var matrix = [];
        for (var y = 0; y < rows; y++) {
            var row = [];
            for (var x = 0; x < bytesPerRow * 8; x++) {
                var b = bytes[y * bytesPerRow + (x >> 3)] || 0;
                row.push(((b >> (7 - (x & 7))) & 1) === 1);
            }
            matrix.push(row);
        }
        return matrix;
    }

    function matrixSvg(matrix, cellW, cellH) {
        var d = '';
        for (var y = 0; y < matrix.length; y++) {
            var row = matrix[y], x = 0;
            while (x < row.length) {
                if (!row[x]) { x++; continue; }
                var s = x;
                while (x < row.length && row[x]) x++;
                d += 'M' + s * cellW + ' ' + y * cellH + 'h' + (x - s) * cellW + 'v' + cellH + 'h' + (-(x - s) * cellW) + 'z';
            }
        }
        return '<path d="' + d + '" fill="#000"/>';
    }

    // Monochrome / 8-bit / 24-bit uncompressed BMP to a matrix of dark pixels.
    function bmpToMatrix(bytes) {
        var u16 = function (o) { return bytes[o] | (bytes[o + 1] << 8); };
        var u32 = function (o) { return (bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24)) >>> 0; };
        if (bytes[0] !== 0x42 || bytes[1] !== 0x4D) throw new Error('data is not a BMP file');
        var offset = u32(10), headerSize = u32(14), width = u32(18), heightRaw = u32(22) | 0;
        var bpp = u16(28), compression = u32(30);
        if (compression !== 0) throw new Error('compressed BMP files are not supported');
        var height = Math.abs(heightRaw), bottomUp = heightRaw > 0;
        var stride = Math.ceil(width * bpp / 32) * 4;
        var palette = [];
        if (bpp <= 8) {
            var count = u32(46) || (1 << bpp);
            for (var i = 0; i < count; i++) {
                var o = 14 + headerSize + i * 4;
                palette.push((bytes[o] + bytes[o + 1] + bytes[o + 2]) / 3);
            }
        }
        var matrix = [];
        for (var y = 0; y < height; y++) {
            var rowStart = offset + (bottomUp ? height - 1 - y : y) * stride;
            var row = [];
            for (var x = 0; x < width; x++) {
                var lum;
                if (bpp === 1) lum = palette[(bytes[rowStart + (x >> 3)] >> (7 - (x & 7))) & 1];
                else if (bpp === 8) lum = palette[bytes[rowStart + x]];
                else if (bpp === 24 || bpp === 32) {
                    var p = rowStart + x * (bpp / 8);
                    lum = (bytes[p] + bytes[p + 1] + bytes[p + 2]) / 3;
                } else throw new Error(bpp + '-bit BMP files are not supported');
                row.push(lum < 128);
            }
            matrix.push(row);
        }
        return matrix;
    }

    // ------------------------------------------------------------ calendar

    function calendarNow(st) {
        var d = new Date(Date.now() + st.mem.clockOffset);
        var add = st.calendarAdd;
        if (add) {
            switch (add.unit) {
                case 'Y': d.setFullYear(d.getFullYear() + add.value); break;
                case 'M': d.setMonth(d.getMonth() + add.value); break;
                case 'D': d.setDate(d.getDate() + add.value); break;
                case 'h': d.setHours(d.getHours() + add.value); break;
                case 'W': d.setDate(d.getDate() + add.value * 7); break;
            }
        }
        return d;
    }

    function isoWeek(date) {
        var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        var day = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - day);
        var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    }

    function formatCalendar(format, d) {
        var pad = function (n, len) { n = String(n); while (n.length < len) n = '0' + n; return n; };
        var start = new Date(d.getFullYear(), 0, 0);
        var julian = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86400000);
        var tokens = {
            'YYYY': String(d.getFullYear()),
            'JJJ': pad(julian, 3),
            'YY': pad(d.getFullYear() % 100, 2),
            'MM': pad(d.getMonth() + 1, 2),
            'DD': pad(d.getDate(), 2),
            'HH': pad(d.getHours() % 12, 2),
            'hh': pad(d.getHours(), 2),
            'mm': pad(d.getMinutes(), 2),
            'ss': pad(d.getSeconds(), 2),
            'TT': d.getHours() < 12 ? 'AM' : 'PM',
            'WW': pad(isoWeek(d) - 1, 2),
            'ww': pad(isoWeek(d), 2)
        };
        return format.replace(/YYYY|JJJ|YY|MM|DD|HH|hh|mm|ss|TT|WW|ww/g, function (t) { return tokens[t]; });
    }

    // ------------------------------------------------------------ handlers

    var handlers = {
        // 12.4 Media Size: aaaabbbb or VaaaaaHbbbb
        'A1': function (st, p) {
            p = stripNewlines(p).trim();
            var m = /^V(\d+)H(\d+)/.exec(p), height, width;
            if (m) {
                height = int(m[1]); width = int(m[2]);
            } else if (/^\d{8,9}$/.test(p)) {
                width = int(p.substr(p.length - 4)); height = int(p.substr(0, p.length - 4));
            } else throw new Error('expected aaaabbbb or VaaaaaHbbbb');
            st.mem.media = { width: width, height: height };
        },
        // 12.5 Base Reference Point: VabbbHcddd
        'A3': function (st, p) {
            var m = /V([+-]?)(\d+)H([+-]?)(\d+)/.exec(stripNewlines(p));
            if (!m) throw new Error('expected VabbbHcddd');
            st.mem.baseRef = {
                v: int(m[2]) * (m[1] === '-' ? -1 : 1),
                h: int(m[4]) * (m[3] === '-' ? -1 : 1)
            };
        },
        // 6.1 / 6.2 Print position
        'H': function (st, p) { st.h = int(stripNewlines(p).trim(), st.h); },
        'V': function (st, p) { st.v = int(stripNewlines(p).trim(), st.v); },
        // 7.1 Character Pitch
        'P': function (st, p) {
            var v = int(stripNewlines(p).trim(), NaN);
            st.pitch = (isNaN(v) || v < 0 || v > 99) ? 2 : v;
        },
        // 7.2 Enlargement: aabb
        'L': function (st, p) {
            p = stripNewlines(p).trim();
            var x = int(p.substr(0, 2), NaN), y = int(p.substr(2, 2), NaN);
            checkRange(x, 1, 36, 'Horizontal enlargement');
            checkRange(y, 1, 36, 'Vertical enlargement');
            st.exp = [x, y];
        },
        // 7.3 / 7.4 Proportional pitch
        'PS': function (st) { st.proportional = true; },
        'PR': function (st) { st.proportional = false; },
        // 7.5 Rotation: 0..3 counter-clockwise
        '%': function (st, p) {
            var v = int(stripNewlines(p).trim(), NaN);
            if (isNaN(v)) { st.rot = 0; return; }
            if (v < 0 || v > 3) throw new Error('rotation must be 0 to 3');
            st.rot = v * 90;
        },
        // 7.6 Rotation with base reference point shift
        'R': function (st) { st.rRot = (st.rRot + 90) % 360; },
        // 7.7 Normal print direction
        'N': function (st) { st.rot = 0; st.rRot = 0; },
        // 7.8 Sequential Number: aaaabcccc(,dd,ee,f)
        'F': function (st, p) {
            var m = /^(\d{1,4})([+-])(\d{1,4})(?:,(\d{1,2}))?(?:,(\d{1,2}))?(?:,([01]))?/.exec(stripNewlines(p).trim());
            if (!m) throw new Error('expected aaaabcccc(,dd,ee,f)');
            st.seq = {
                repeat: Math.max(1, int(m[1])), sign: m[2], step: int(m[3]),
                digits: m[4] ? int(m[4]) : 8, invalid: m[5] ? int(m[5]) : 0, hex: m[6] === '1'
            };
        },
        // 7.9 Ruled / grid line
        'FW': function (st, p) {
            p = stripNewlines(p).trim();
            var m = /^(\d{2})([HV])(\d+)$/.exec(p);
            if (m) {
                var w = int(m[1]), len = int(m[3]);
                var rect = m[2] === 'H' ? [0, 0, len, w] : [0, 0, w, len];
                return place(st, '<rect x="0" y="0" width="' + rect[2] + '" height="' + rect[3] + '" fill="#000"/>');
            }
            m = /^(\d{2})(\d{2})V(\d+)H(\d+)$/.exec(p);
            if (!m) throw new Error('expected aabccccc or aabbVcccccHddddd');
            var vw = int(m[1]), hw = int(m[2]), vl = int(m[3]), hl = int(m[4]);
            var d = 'M0 0h' + hl + 'v' + vl + 'h' + (-hl) + 'z'
                + 'M' + vw + ' ' + hw + 'v' + (vl - 2 * hw) + 'h' + (hl - 2 * vw) + 'v' + (-(vl - 2 * hw)) + 'z';
            place(st, '<path d="' + d + '" fill="#000" fill-rule="evenodd"/>');
        },
        // 7.10 Circle: ,aaa,bbb(,c,d) centred on the print position
        'FC': function (st, p) {
            var a = stripNewlines(p).replace(/^,/, '').split(',');
            var r = int(a[0], NaN), w = int(a[1], NaN), section = int(a[2], 0), pattern = int(a[3], 0);
            checkRange(r, 5, 999, 'Radius');
            checkRange(w, 1, 999, 'Line width');
            var fill = ['#000', '#444', '#777', '#aaa'][pattern] || '#000';
            var inner = Math.max(0, r - w);
            var d = 'M' + (-r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0z';
            if (inner > 0) d += 'M' + (-inner) + ' 0a' + inner + ' ' + inner + ' 0 1 0 ' + 2 * inner + ' 0a' + inner + ' ' + inner + ' 0 1 0 ' + (-2 * inner) + ' 0z';
            place(st, '<path d="' + d + '" fill="' + fill + '" fill-rule="evenodd"/>');
            if (section) st.notes.push('<FC> sectional number ' + section + ' is previewed as a full circle.');
        },
        // 7.11 Triangle: ,aaaa,bbbb(,cccc,d) apex at the print position
        'FT': function (st, p) {
            var a = stripNewlines(p).replace(/^,/, '').split(',');
            var side = int(a[0], NaN), w = int(a[1], NaN);
            var base = a[2] !== undefined && a[2] !== '' ? int(a[2], NaN) : side;
            var pattern = int(a[3], 0);
            checkRange(side, 10, 2000, 'Side length');
            checkRange(w, 1, 1000, 'Line width');
            if (base !== side) throw new Error('base length must equal the side length (command error)');
            var height = side * Math.sqrt(3) / 2;
            var pts = [[0, 0], [-side / 2, height], [side / 2, height]];
            var cy = height * 2 / 3;
            var innerSide = side - 2 * Math.sqrt(3) * w;
            var path = function (points) {
                return 'M' + points.map(function (q) { return Math.round(q[0] * 100) / 100 + ' ' + Math.round(q[1] * 100) / 100; }).join('L') + 'z';
            };
            var d = path(pts);
            if (innerSide > 0) {
                var k = innerSide / side;
                d += path(pts.map(function (q) { return [q[0] * k, cy + (q[1] - cy) * k]; }));
            }
            var fill = ['#000', '#444', '#777', '#aaa'][pattern] || '#000';
            place(st, '<path d="' + d + '" fill="' + fill + '" fill-rule="evenodd"/>');
        },
        // 7.12 Reverse color print: aaaa,bbbbb
        '(': function (st, p) {
            var a = stripNewlines(p).split(',');
            var w = int(a[0], NaN), h = int(a[1], NaN);
            if (isNaN(w) || isNaN(h)) throw new Error('expected aaaa,bbbbb');
            var el = place(st, '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#fff" style="mix-blend-mode:difference"/>');
            el.key = null;
        },
        // 7.13 Kanji code
        'KC': function (st, p) { st.kanjiCode = int(stripNewlines(p).trim(), 0); },
        // 7.15 Recall form overlay
        '/': function (st) {
            if (st.mem.overlay === null) throw new Error('no form overlay has been stored with <&>');
            st.elements.push({ key: null, svg: st.mem.overlay });
        },
        // 14.7 Form overlay call (memory card)
        '&R': function (st, p) {
            var key = keyNumber(p);
            if (st.mem.cardOverlays[key] === undefined) throw new Error('form overlay ' + key + ' has not been stored with <&S>');
            st.elements.push({ key: null, svg: st.mem.cardOverlays[key] });
        },
        // 7.17 Partial copy: VaaaaaHbbbbYcccccXdddd
        'WD': function (st, p) {
            var m = /V(\d+)H(\d+)Y(\d+)X(\d+)/.exec(stripNewlines(p));
            if (!m) throw new Error('expected VaaaaaHbbbbYcccccXdddd');
            var sv = int(m[1]), sh = int(m[2]), sy = int(m[3]), sx = int(m[4]);
            var content = st.elements.map(function (e) { return e.svg; }).join('');
            st.elements.push({
                key: null,
                svg: '<svg x="' + st.h + '" y="' + st.v + '" width="' + sx + '" height="' + sy + '" viewBox="' + sh + ' ' + sv + ' ' + sx + ' ' + sy + '" overflow="hidden">' + content + '</svg>'
            });
        },
        // 7.18 Journal print: XS font 2x2, pitch 2, line pitch 16 from V2 H2
        'J': function (st, p) {
            var font = me.fonts.get('XS');
            var lines = p.replace(/\r\n|\r/g, '\n').replace(/\n+$/, '');
            var size = font.sizeFor(me.dotsPerMm);
            var spec = { w: size.width * 2, h: size.height * 2, pitch: 4, fixed: false, family: font.family, weight: font.weight, aspect: font.aspect, lineGap: 16 };
            var saved = [st.h, st.v, st.rot];
            st.h = 2; st.v = 2; st.rot = 0;
            place(st, textInner(lines, spec).svg);
            st.h = saved[0]; st.v = saved[1]; st.rot = saved[2];
        },
        // 7.19 Recall font & logo downloaded with the SATO tool
        'RF': function (st, p) {
            var m = /^(\d{2})(\d{4}),?([\s\S]*)$/.exec(stripNewlines(p));
            var digits = m ? int(m[2], 1) : 1;
            var size = 24 * st.exp[1];
            placeSymbol(st, SatoBarcode.placeholder('Font/logo ' + (m ? m[1] : ''), '', Math.max(size, digits * size / 2), size));
            st.notes.push('<RF> prints a downloaded font or logo, which the emulator does not have; a placeholder is shown.');
        },
        // 7.20 Mirror image: aaaa,bbbbb (optional)
        'RM': function (st, p) {
            var a = stripNewlines(p).trim();
            var content = st.elements.map(function (e) { return e.svg; }).join('');
            if (!a) {
                st.elements = [{ key: null, svg: '<g transform="translate(' + st.mem.media.width + ' 0) scale(-1 1)">' + content + '</g>' }];
                return;
            }
            var parts = a.split(',');
            var w = int(parts[0], NaN), h = int(parts[1], NaN);
            if (isNaN(w) || isNaN(h)) throw new Error('expected aaaa,bbbbb');
            st.elements.push({ key: null, svg: '<rect x="' + st.h + '" y="' + st.v + '" width="' + w + '" height="' + h + '" fill="#fff"/>' });
            st.elements.push({
                key: null,
                svg: '<svg x="' + st.h + '" y="' + st.v + '" width="' + w + '" height="' + h + '" viewBox="' + st.h + ' ' + st.v + ' ' + w + ' ' + h + '" overflow="hidden">'
                    + '<g transform="translate(' + (2 * st.h + w) + ' 0) scale(-1 1)">' + content + '</g></svg>'
            });
        },
        // 8.18 Outline font design: a,bbb,ccc,d
        '$': function (st, p) {
            var a = stripNewlines(p).split(',');
            if (a.length < 4) throw new Error('expected a,bbb,ccc,d');
            var w = int(a[1], NaN), h = int(a[2], NaN);
            checkRange(w, 24, 999, 'Font width');
            checkRange(h, 24, 999, 'Font height');
            st.outline = { type: a[0].trim(), width: w, height: h, design: int(a[3], 0) };
        },
        // 8.19 Outline font print
        '$=': function (st, p) {
            var o = st.outline;
            var data = p;
            var kanji = 'KLkl'.indexOf(o.type) >= 0;
            if (kanji) data = decodeKanji(stripNewlines(data), o.type === 'K' || o.type === 'k', st.kanjiCode);
            data = resolveData(st, textData(st, data));
            drawText(st, data, {
                w: o.width, h: o.height, pitch: st.pitch, fixed: o.type !== 'A',
                family: kanji ? '\'MS Gothic\', \'Noto Sans JP\', sans-serif' : 'Helvetica, Arial, sans-serif',
                weight: 'bold', aspect: kanji ? 1 : 0.6, vertical: o.type === 'k'
            }, o.design);
        },
        // 8.20 CG font: abc,ddd,eee,n~n
        'RD': function (st, p) {
            var m = /^([AB])(.)([0-3]),(P?\d+),(P?\d+),([\s\S]*)$/i.exec(p.replace(/^[\r\n]+/, ''));
            if (!m) throw new Error('expected abc,ddd,eee,data');
            var style = int(m[3], 0);
            drawText(st, resolveData(st, textData(st, m[6])), {
                w: dotsOrPoints(m[4]), h: dotsOrPoints(m[5]), pitch: st.pitch, fixed: !st.proportional,
                family: m[1].toUpperCase() === 'A' ? '\'CG Times\', \'Times New Roman\', serif' : '\'CG Triumvirate\', Helvetica, Arial, sans-serif',
                weight: (style === 1 || style === 3) ? 'bold' : null, italic: style >= 2, aspect: 0.55
            });
        },
        // 8.21 Multiple language font: a,b,c,ddd,eee,data
        'RG': function (st, p) {
            var m = /^\s*(\d),(\d+),([0-3]),(P?\d+),(P?\d+),([\s\S]*)$/i.exec(p);
            if (!m) throw new Error('expected a,b,c,ddd,eee,data');
            var encodings = ['utf-8', 'utf-16be', 'shift_jis', 'big5', 'gb18030', 'euc-kr'];
            var data = decodeTextBytes(textData(st, m[6]), encodings[int(m[1], 0)] || 'utf-8');
            var set = int(m[2], 0);
            var serif = set === 8 || set >= 9;
            var style = int(m[3], 0);
            drawText(st, resolveData(st, data), {
                w: dotsOrPoints(m[4]), h: dotsOrPoints(m[5]), pitch: st.pitch, fixed: !st.proportional,
                family: serif ? 'serif' : 'sans-serif', weight: (style === 1 || style === 3) ? 'bold' : null,
                italic: style >= 2, aspect: 0.6
            });
        },
        // 8.22 Scalable font: a,bb,c,ddd,eee,data
        'RH': function (st, p) {
            var m = /^\s*(\d),\s*(\d+),\s*([0-3]),\s*(P?\d+),\s*(P?\d+),\s*([\s\S]*)$/i.exec(p);
            if (!m) throw new Error('expected a,bb,c,ddd,eee,data');
            var data = decodeTextBytes(textData(st, m[6]), m[1] === '1' ? 'utf-16be' : 'utf-8');
            var set = int(m[2], 0);
            var style = int(m[3], 0);
            drawText(st, resolveData(st, data), {
                w: dotsOrPoints(m[4]), h: dotsOrPoints(m[5]), pitch: st.pitch, fixed: !st.proportional,
                family: set === 0 || set === 2 ? '\'CG Times\', \'Times New Roman\', serif' : 'Helvetica, Arial, sans-serif',
                weight: (style === 1 || style === 3) ? 'bold' : null, italic: style >= 2, aspect: 0.6
            });
        },
        // 9.1, 9.2, 9.4
        'B': function (st, p) { return barcodeByRatio('B', st, p); },
        'D': function (st, p) { return barcodeByRatio('D', st, p); },
        'BD': function (st, p) { return barcodeByRatio('BD', st, p); },
        // 9.5 Barcode ratio registration: abbccddee
        'BT': function (st, p) {
            p = stripNewlines(p).trim();
            var m = /^([01256])(\d{2})(\d{2})(\d{2})(\d{2})/.exec(p);
            if (!m) throw new Error('expected abbccddee');
            st.ratio = { type: RATIO_TYPES[m[1]], ns: int(m[2]), ws: int(m[3]), nb: int(m[4]), wb: int(m[5]) };
        },
        // 9.6 Barcode by registered ratio: aabbbn~n
        'BW': function (st, p) {
            var mult = int(p.substr(0, 2), NaN), height = int(p.substr(2, 3), NaN);
            checkRange(mult, 1, 36, 'Narrow bar');
            checkRange(height, 1, 999, 'Barcode height');
            var r = st.ratio || { type: 'code39', ns: 1, ws: 3, nb: 1, wb: 3 };
            if (!st.ratio) st.notes.push('<BW> without <BT>: a 1:3 CODE39 ratio is assumed.');
            var widths = { nb: r.nb * mult, wb: r.wb * mult, ns: r.ns * mult, ws: r.ws * mult, gap: gapFor(st, r.ns * mult, mult) };
            placeSymbol(st, SatoBarcode.ratioBarcode(r.type, barcodeData(st, p.substr(5)), widths, height));
        },
        // 9.7 CODE93: aabbbccn~n
        'BC': function (st, p) {
            var nb = int(p.substr(0, 2), NaN), height = int(p.substr(2, 3), NaN), count = int(p.substr(5, 2), NaN);
            checkRange(nb, 1, 36, 'Narrow bar');
            checkRange(height, 1, 999, 'Barcode height');
            checkRange(count, 1, 99, 'Digit number');
            var data = stripNewlines(p.substr(7));
            if (data.length !== count) throw new Error('digit number ' + count + ' does not match the ' + data.length + ' characters of data (command error)');
            placeSymbol(st, SatoBarcode.code93(resolveData(st, data), nb, height));
        },
        // 9.8 UPC add-on: aabbbn~n (2 or 5 digits)
        'BF': function (st, p) {
            var nb = int(p.substr(0, 2), NaN), height = int(p.substr(2, 3), NaN);
            checkRange(nb, 1, 36, 'Narrow bar');
            checkRange(height, 1, 999, 'Barcode height');
            var data = barcodeData(st, p.substr(5));
            if (!/^(\d{2}|\d{5})$/.test(data)) throw new Error('UPC add-on data must be 2 or 5 digits');
            placeSymbol(st, SatoBarcode.simpleBinary(data.length === 2 ? 'EAN2' : 'EAN5', data, nb, height));
        },
        // 9.9 CODE128: aabbbn~n
        'BG': function (st, p) {
            var nb = int(p.substr(0, 2), NaN), height = int(p.substr(2, 3), NaN);
            checkRange(nb, 1, 36, 'Narrow bar');
            checkRange(height, 1, 999, 'Barcode height');
            placeSymbol(st, SatoBarcode.code128(barcodeData(st, p.substr(5)), nb, height));
        },
        // 9.10 GS1-128 standard carton ID: aabbbcn~n
        'BI': function (st, p) {
            var nb = int(p.substr(0, 2), NaN), height = int(p.substr(2, 3), NaN), hri = int(p.substr(5, 1), 0);
            checkRange(nb, 1, 36, 'Narrow bar');
            checkRange(height, 1, 999, 'Barcode height');
            placeSymbol(st, SatoBarcode.gs1128Carton(barcodeData(st, p.substr(6)), nb, height, hri));
        },
        // 9.11 POSTNET
        'BP': function (st, p) {
            placeSymbol(st, SatoBarcode.postnet(barcodeData(st, p).trim(), me.dotsPerMm));
        },
        // 9.12 USPS Intelligent Mail barcode
        'BS': function (st, p) {
            var inch = me.dotsPerMm * 25.4;
            placeSymbol(st, SatoBarcode.placeholder('USPS Intelligent Mail', stripNewlines(p), inch * 2.95, inch * 0.145));
            st.notes.push('USPS barcode (<BS>) is shown as a placeholder of approximate size; its encoding is not emulated.');
        },
        // 9.13 Composite symbol
        'EU': function (st, p) {
            var nb = int(p.substr(2, 2), 2);
            var data = stripNewlines(p.substr(6));
            placeSymbol(st, SatoBarcode.placeholder('GS1 Composite', data, Math.max(100, data.length * 11 * nb), 60 * nb));
            st.notes.push('Composite symbol (<EU>) is shown as a placeholder of approximate size; its encoding is not emulated.');
        },
        // 9.14 / 9.15 UPC-A with guard bars, 9.16 with HRI
        'BL': function (st, p) { return upcGuarded(st, p, false); },
        'BM': function (st, p) { return upcGuarded(st, p, true); },
        // 9.17 Customer barcode (Japan Post)
        'BZ': function (st, p) {
            var mm = me.dotsPerMm;
            placeSymbol(st, SatoBarcode.placeholder('Customer barcode', stripNewlines(p), 67 * 1.2 * mm, 3.6 * mm));
            st.notes.push('Customer barcode (<BZ>) is shown as a placeholder of approximate size; its encoding is not emulated.');
        },
        // 10.1 PDF417: ,aa,bb,c,dd,ee(,f)
        '2D10': function (st, p) {
            var a = stripNewlines(p).replace(/^,/, '').split(',');
            start2D(st, 'pdf417', {
                label: 'PDF417', moduleW: int(a[0], 3), moduleH: int(a[1], 9), security: int(a[2], 0),
                cols: int(a[3], 0), rows: int(a[4], 0), truncated: a[5] === '1'
            });
        },
        // 10.2 Micro PDF417: ,aa,bb,c,dd(,e)
        '2D12': function (st, p) {
            var a = stripNewlines(p).replace(/^,/, '').split(',');
            start2D(st, 'micropdf', { label: 'MicroPDF417', moduleW: int(a[0], 2), moduleH: int(a[1], 4), cols: int(a[2], 1), rows: int(a[3], 0) });
        },
        // 10.3 MaxiCode: ,a(,bbb,ccc,d~d)
        '2D20': function (st) { start2D(st, 'maxi', { label: 'MaxiCode' }); },
        // 10.4 / 10.5 QR Code: ,a,bb,c,d(,ee,ff,gg)
        '2D30': function (st, p) { qrSetup(st, p, false); },
        '2D31': function (st, p) { qrSetup(st, p, true); },
        // 10.6 Micro QR: ,a,bb,c
        '2D32': function (st, p) {
            var a = stripNewlines(p).replace(/^,/, '').split(',');
            start2D(st, 'microqr', { label: 'Micro QR', cell: int(a[1], 4), version: 0 });
        },
        // 10.7 / 10.8 Data Matrix: ,aa,bb,ccc,ddd
        '2D50': function (st, p) { dmSetup(st, p, false); },
        '2D51': function (st, p) { dmSetup(st, p, true); },
        // 10.15 QR code version (also <DV>)
        'QV': function (st, p) {
            if (st.pending2D) st.pending2D.version = int(stripNewlines(p).replace(/^,/, '').trim(), 0);
        },
        'DV': function (st, p) {
            if (st.pending2D) st.pending2D.version = int(stripNewlines(p).replace(/^,/, '').trim(), 0);
        },
        // 2D data: <DN>mmmm,n~n
        'DN': function (st, p) {
            if (!st.pending2D) throw new Error('data without a 2D code setup command');
            var m = /^(\d{1,4}),([\s\S]*)$/.exec(p) || /^(\d{4})([\s\S]*)$/.exec(p);
            if (!m) throw new Error('expected mmmm,data');
            var count = int(m[1]), data = m[2];
            data = data.length > count ? data.substr(0, count) : data.replace(/[\r\n]+$/, '');
            data = resolveData(st, data);
            st.pending2D.parts.push({ mode: st.pending2D.auto ? 'auto' : 'byte', text: data });
        },
        // 2D data: <DS>k,n~n (QR manual setup)
        'DS': function (st, p) {
            if (!st.pending2D) throw new Error('data without a 2D code setup command');
            var m = /^([1-4]),?([\s\S]*)$/.exec(p);
            if (!m) {
                st.pending2D.parts.push({ mode: 'byte', text: stripNewlines(p) });
                return;
            }
            var data = resolveData(st, stripNewlines(m[2]));
            var mode = { '1': 'numeric', '2': 'alnum' }[m[1]] || 'byte';
            if (m[1] === '3') data = decodeBytes(charBytes(data), 'shift_jis');
            st.pending2D.parts.push({ mode: mode, text: data });
        },
        // 10.9 QR Code: abcc,(ddeeff)(g(hhhh))n~n
        'BQ': function (st, p) {
            p = stripNewlines(p);
            var m = /^([1-4])([01])(\d{2}),?([\s\S]*)$/.exec(p);
            if (!m) throw new Error('expected abcc,data');
            var ecl = { '1': 'L', '2': 'M', '3': 'H', '4': 'Q' }[m[1]];
            var rest = m[4];
            if (m[2] === '1') rest = rest.substr(6).replace(/^,/, '');
            var parts, mm;
            if ((mm = /^3(\d{4})([\s\S]*)$/.exec(rest))) parts = [{ mode: 'byte', text: mm[2].substr(0, int(mm[1])) }];
            else if ((mm = /^1(\d+)$/.exec(rest))) parts = [{ mode: 'numeric', text: mm[1] }];
            else if ((mm = /^2([0-9A-Z $%*+\-.\/:]+)$/.exec(rest))) parts = [{ mode: 'alnum', text: mm[1] }];
            else if ((mm = /^4([\s\S]+)$/.exec(rest))) parts = [{ mode: 'byte', text: decodeBytes(charBytes(mm[1]), 'shift_jis') }];
            else parts = [{ mode: 'auto', text: rest }];
            parts[0].text = resolveData(st, parts[0].text);
            start2D(st, 'qr', { label: 'QR Code', ecl: ecl, cell: int(m[3], 4), parts: parts, version: 0 });
            flush2D(st);
        },
        // 10.10 MaxiCode: a,b,c,ddddddddd,eee,fff,nn
        'BV': function (st, p) {
            start2D(st, 'maxi', { label: 'MaxiCode', parts: [{ mode: 'byte', text: stripNewlines(p) }] });
            flush2D(st);
        },
        // 10.11 PDF417: aabbcddeeffffg~g(,h)
        'BK': function (st, p) {
            p = stripNewlines(p);
            var m = /^(\d{2})(\d{2})(\d)(\d{2})(\d{2})(\d{4})([\s\S]*)$/.exec(p);
            if (!m) throw new Error('expected aabbcddeeffffdata');
            var data = m[7].substr(0, int(m[6]));
            var type = m[7].substr(int(m[6])).replace(/^,/, '');
            var kind = type === 'M' ? 'micropdf' : 'pdf417';
            start2D(st, kind, {
                label: type === 'M' ? 'MicroPDF417' : 'PDF417', moduleW: int(m[1]), moduleH: int(m[2]), security: int(m[3]),
                cols: int(m[4]), rows: int(m[5]), truncated: type === 'T', parts: [{ mode: 'byte', text: data }]
            });
            flush2D(st);
        },
        // 10.12 Data Matrix setup: aabbccddeeefffghh (data follows in <DC>)
        'BX': function (st, p) {
            p = stripNewlines(p).trim();
            var m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{3})(\d{3})/.exec(p);
            if (!m) throw new Error('expected aabbccddeeefffghh');
            var pitch = Math.max(int(m[3], 1), int(m[4], 1));
            start2D(st, 'dm', { label: 'Data Matrix', cellW: pitch, cellH: pitch, cols: int(m[5], 0), rows: int(m[6], 0) });
        },
        // 10.13 Data Matrix data
        'DC': function (st, p) {
            if (!st.pending2D) throw new Error('data without <BX>');
            st.pending2D.parts.push({ mode: 'byte', text: resolveData(st, stripNewlines(p)) });
        },
        // 10.14 Data Matrix sequential number: aaabcccdddeee
        'FX': function (st, p) {
            var m = /^(\d{3})([+-])(\d{3})(\d{3})(\d{3})/.exec(stripNewlines(p).trim());
            if (!m) throw new Error('expected aaabcccdddeee');
            var fx = { repeat: Math.max(1, int(m[1])), sign: m[2], step: int(m[3]), position: int(m[4]), digits: int(m[5]) };
            if (st.pending2D) st.pending2D.seqFX = fx;
            else st.seqFX = fx;
        },
        // 11.1 Graphic print: abbbcccnn
        'G': function (st, p) {
            var m = /^([HB])(\d{3})(\d{3})([\s\S]*)$/.exec(p);
            if (!m) throw new Error('expected abbbccc + data');
            var wBytes = int(m[2]), rows = int(m[3]) * 8;
            var bytes = m[1] === 'H' ? hexBytes(m[4]) : charBytes(m[4]);
            if (bytes.length < wBytes * rows) st.notes.push('<G>: ' + bytes.length + ' bytes of graphic data for a ' + wBytes + ' x ' + rows / 8 + ' byte area; the rest is blank.');
            place(st, matrixSvg(bitsToMatrix(bytes, wBytes, rows), st.exp[0], st.exp[1]));
        },
        // 11.2 BMP file print: aaaaa,n~n (binary, or hexadecimal text)
        'GM': function (st, p) {
            var m = /^(\d{5}),?([\s\S]*)$/.exec(p);
            if (!m) throw new Error('expected aaaaa,data');
            var raw = m[2];
            var compact = raw.replace(/\s/g, '');
            var bytes = /^[0-9A-Fa-f]+$/.test(compact) && compact.substr(0, 4).toUpperCase() === '424D' ? hexBytes(compact) : charBytes(raw);
            place(st, matrixSvg(bmpToMatrix(bytes), st.exp[0], st.exp[1]));
        },
        // 11.3 PCX file print
        'GP': function (st) {
            placeSymbol(st, SatoBarcode.placeholder('PCX graphic', '', 100 * st.exp[0], 100 * st.exp[1]));
            st.notes.push('PCX graphics (<GP>) are shown as a placeholder.');
        },
        // 14.13 / 14.15 / 14.17 graphics stored on a memory card
        'GR': function (st) {
            placeSymbol(st, SatoBarcode.placeholder('Card graphic', '', 100 * st.exp[0], 100 * st.exp[1]));
            st.notes.push('Graphics recalled from a memory card are shown as a placeholder.');
        },
        'GC': function (st) { handlers.GR(st); },
        'PY': function (st) { handlers.GR(st); },
        'BJT': function (st, p) {
            st.notes.push('TrueType fonts stored on a memory card (<BJT>) are drawn with a default font.');
            var m = /^(?:[^,]*,){0,3}([\s\S]*)$/.exec(p);
            drawText(st, resolveData(st, textData(st, m ? m[1] : p)), { w: 24, h: 24, pitch: st.pitch, fixed: false, family: 'sans-serif', aspect: 0.6 });
        },
        // 14.9 Registration of field (used when a <YS> format is recalled)
        '/N': function (st, p) {
            var m = /^,?(\d+),(\d+)/.exec(stripNewlines(p));
            if (m) st.field = { num: int(m[1]), digits: int(m[2]) };
        },
        // 12.15 Auto line feed
        'E': function (st, p) { st.lineFeed = int(stripNewlines(p).trim(), 0); },
        // 13.1 Calendar setup: aabbccddee
        'WT': function (st, p) {
            var m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(stripNewlines(p).trim());
            if (!m) throw new Error('expected aabbccddee');
            var d = new Date(2000 + int(m[1]), int(m[2]) - 1, int(m[3]), int(m[4]), int(m[5]));
            st.mem.clockOffset = d.getTime() - Date.now();
        },
        // 13.2 Calendar arithmetic: abbb
        'WP': function (st, p) {
            var m = /^([YMDhW])(\d+)/.exec(stripNewlines(p).trim());
            if (!m) throw new Error('expected abbb');
            st.calendarAdd = { unit: m[1], value: int(m[2]) };
        },
        // 13.3 Calendar print, using the font command that precedes it
        'WA': function (st, p) {
            var font = st.font || me.fonts.get('XM');
            if (!st.font) st.notes.push('<WA> without a preceding font command; XM is used.');
            drawText(st, formatCalendar(stripNewlines(p), calendarNow(st)).substr(0, 16), fontSpec(st, font));
        },
        // 16.4 Trademark print (tag labels)
        'TM': function (st, p) {
            var which = int(stripNewlines(p).trim(), 1);
            placeSymbol(st, SatoBarcode.placeholder('Trademark ' + which, '', (which === 2 ? 202 : 143) * st.exp[0], 101 * st.exp[1]));
        },
        'Q': function (st, p) { st.quantity = int(stripNewlines(p).trim(), 1); },
        'ID': function (st, p) { st.info.jobId = stripNewlines(p).trim(); },
        'WK': function (st, p) { st.info.jobName = stripNewlines(p).trim().substr(0, 16); }
    };

    function qrSetup(st, p, model1) {
        var a = stripNewlines(p).replace(/^,/, '').split(',').map(function (s) { return s.trim(); });
        var ecl = 'LMQH'.indexOf(a[0]) >= 0 ? a[0] : 'M';
        start2D(st, 'qr', {
            label: model1 ? 'QR Code Model 1' : 'QR Code', ecl: ecl, cell: Math.max(1, int(a[1], 4)),
            auto: a[2] === '1', version: 0, model1: model1
        });
    }

    function dmSetup(st, p, gs1) {
        var a = stripNewlines(p).replace(/^,/, '').split(',').map(function (s) { return s.trim(); });
        start2D(st, 'dm', {
            label: gs1 ? 'GS1 Data Matrix' : 'Data Matrix', gs1: gs1,
            cellW: Math.max(1, int(a[0], 3)), cellH: Math.max(1, int(a[1], 3)),
            cols: int(a[2], 0), rows: int(a[3], 0)
        });
    }
}

function SatoLabel() {
    var me = this;

    this.code = '';
    this.code_type = 'non-standard';
    this.commands = {
        command: '^',
        startData: '{',
        endData: '}',
        outlineFontDesignSelection: '$',
        outlineFontPrint: '$='
    };

    function pad(value, length) {
        value = String(value);
        while (value.length < length) value = '0' + value;
        return value;
    }

    this.setCodeType = function (code_type) {
        switch (code_type.toLowerCase()) {
            case 'standard':
                me.code_type = 'standard';
                break;
            default:
                me.code_type = 'non-standard';
        }
    };

    this.addCode = function (code) {
        me.code += code;
    };

    this.addCommand = function (command, parameters) {
        command = command || '';
        parameters = parameters || '';

        if (command.length === 0) return;

        if (me.code_type === 'standard') {
            me.addCode('<' + command + '>' + parameters);
        }

        if (me.code_type === 'non-standard') {
            me.addCode(me.commands.command + command + parameters);
        }
    };

    this.text = function () {
        return me.code;
    };

    this.initialize = function () {
        me.code = '';
    };

    this.setLabelQuantity = function (quantity) {
        me.addCommand('Q', quantity.toString());
    };

    // 0 = 0 degrees, 1 = 90, 2 = 180, 3 = 270 (counter-clockwise)
    this.setRotation = function (value) {
        me.addCommand('%', value.toString());
    };

    // Start point correction <A3>, signed dots.
    this.setBaseReference = function (x, y) {
        var signed = function (n) { return (n < 0 ? '-' : '+') + pad(Math.abs(n), 3); };
        me.addCommand('A3', 'V' + signed(y) + 'H' + signed(x));
    };

    this.setMediaSize = function (width, height) {
        me.addCommand('A1', 'V' + height + 'H' + width);
    };

    this.setHorizontal = function (x) {
        me.addCommand('H', x.toString());
    };

    this.setVertical = function (y) {
        me.addCommand('V', y.toString());
    };

    this.setPosition = function (x, y) {
        me.setHorizontal(x);
        me.setVertical(y);
    };

    this.setFont = function (font) {
        me.addCommand(font);
    };

    // Print darkness <#E>: 1 to 5
    this.setDarkness = function (value) {
        me.addCommand('#E', value.toString());
    };

    this.setPitch = function (dots) {
        me.addCommand('P', pad(dots, 2));
    };

    this.ExpandFont = function (x, y) {
        me.addCommand('L', pad(x, 2) + pad(y, 2));
    };

    this.ReverseImage = function (left, top, right, bottom) {
        me.setPosition(left, top);
        me.addCommand('(', (right - left).toString() + ',' + (bottom - top).toString());
    };

    // <F>aaaabcccc: repeatCount labels per value, stepSize like "+1" or "-1"
    this.sequenceNumbering = function (repeatCount, stepSize) {
        me.addCommand('F', repeatCount + stepSize);
    };

    this.setBarcodeRatio = function (sCode, sSymbol, narrowSpaceInDots, wideSpanceInDots, narrowBarInDots, wideBarInDots) { //AKA Barcode2
        me.addCommand(sCode, sSymbol + pad(narrowSpaceInDots, 2) + pad(wideSpanceInDots, 2) + pad(narrowBarInDots, 2) + pad(wideBarInDots, 2));
    };

    this.barcode3 = function (sCode, expFactor, heightInDots) {
        me.addCommand(sCode, pad(expFactor, 2) + pad(heightInDots, 3));
    };

    this.addCarriageReturn = function () {
        me.addCode('\n');
    };

    this.addText = function (x, y, font, text) {
        me.setPosition(x, y);
        me.setFont(font);
        me.addCode(text);
    };

    this.addLine = function (x, y, width, direction, length) {
        me.setPosition(x, y);
        me.addCommand('FW', pad(width, 2) + direction + length);
    };

    this.addBox = function (x, y, lineWidth, width, height) {
        me.setPosition(x, y);
        me.addCommand('FW', pad(lineWidth, 2) + pad(lineWidth, 2) + 'V' + height + 'H' + width);
    };

    this.addBarcode = function (x, y, data) {
        me.setPosition(x, y);
        me.addCommand('BT', '101020103');
        me.addCommand('BW', '03100*' + data + '*');
    };

    this.addVerticalBarcode = function (x, y, data) {
        me.setRotation(1);
        me.addBarcode(x, y, data);
        me.setRotation(0);
    };

    this.addCode128 = function (x, y, data, narrowBar, height) {
        me.setPosition(x, y);
        me.addCommand('BG', pad(narrowBar || 2, 2) + pad(height || 100, 3) + '>H' + data);
    };

    this.addQrCode = function (x, y, data, cellSize, errorCorrection) {
        me.setPosition(x, y);
        me.addCommand('2D30', ',' + (errorCorrection || 'M') + ',' + pad(cellSize || 5, 2) + ',1,0');
        me.addCommand('DN', pad(data.length, 4) + ',' + data);
    };

    this.addVectorText = function (x, y, text) {
        me.setPosition(x, y);
        me.addCommand('$', 'B,100,100,0');
        me.addCommand('$=', text);
    };
}

function Font(name, dotWidth, dotHeight, options) {
    var me = this;
    options = options || {};

    this.name = (name || '');
    this.dotWidth = (dotWidth || 0);
    this.dotHeight = (dotHeight || 0);
    this.family = options.family || '\'Consolas\', \'Courier New\', monospace';
    this.weight = options.weight || null;
    this.aspect = options.aspect || 0.55;
    this.proportional = !!options.proportional; // supports <PS>/<PR>
    this.comma = !!options.comma;               // data starts with ","
    this.smoothing = !!options.smoothing;       // data starts with smoothing flag 0/1
    this.kanji = !!options.kanji;
    this.vertical = !!options.vertical;
    this.hri = !!options.hri;                   // usable for barcode HRI (9.3)
    this.sizes = options.sizes || null;         // { 12: [w, h], 24: [w, h] }

    this.sizeFor = function (dotsPerMm) {
        if (me.sizes && me.sizes[dotsPerMm]) return { width: me.sizes[dotsPerMm][0], height: me.sizes[dotsPerMm][1] };
        return { width: me.dotWidth, height: me.dotHeight };
    };

    this.getMillimeterWidth = function (conversionFactor) {
        return (me.dotWidth / conversionFactor);
    };

    this.getMillimeterHeight = function (conversionFactor) {
        return (me.dotHeight / conversionFactor);
    };
}

// 3 List of Fonts (sizes at 8 dots/mm)
function Fonts() {
    var me = this;
    var sans = 'Helvetica, Arial, sans-serif';
    var condensed = '\'Univers Condensed\', \'Arial Narrow\', \'Roboto Condensed\', sans-serif';
    var mono = '\'Consolas\', \'Courier New\', monospace';
    var ocrA = '\'OCR A\', \'OCR-A\', \'OCR A Std\', \'Consolas\', monospace';
    var ocrB = '\'OCR B\', \'OCR-B\', \'OCR B Std\', \'Consolas\', monospace';
    var kanji = '\'MS Gothic\', \'Noto Sans JP\', \'Yu Gothic\', sans-serif';

    this.fonts = [
        new Font('XU', 5, 9, { family: sans, aspect: 0.6, proportional: true, hri: true }),
        new Font('XS', 17, 17, { family: condensed, weight: 'bold', aspect: 0.5, proportional: true, hri: true }),
        new Font('XM', 24, 24, { family: condensed, weight: 'bold', aspect: 0.5, proportional: true, hri: true }),
        new Font('XB', 48, 48, { family: condensed, weight: 'bold', aspect: 0.5, proportional: true, smoothing: true, hri: true }),
        new Font('XL', 48, 48, { family: sans, aspect: 0.6, proportional: true, smoothing: true, hri: true }),
        new Font('OA', 15, 22, { family: ocrA, aspect: 0.6, hri: true, sizes: { 12: [22, 33], 24: [44, 66] } }),
        new Font('OB', 20, 24, { family: ocrB, aspect: 0.6, hri: true, sizes: { 12: [30, 36], 24: [60, 72] } }),
        new Font('U', 5, 9, { family: mono, hri: true }),
        new Font('S', 8, 15, { family: mono, hri: true }),
        new Font('M', 13, 20, { family: mono, hri: true }),
        new Font('WB', 18, 30, { family: mono, weight: 'bold', smoothing: true, hri: true }),
        new Font('WL', 28, 52, { family: mono, weight: 'bold', smoothing: true, hri: true }),
        new Font('X20', 5, 9, { family: sans, aspect: 0.6, comma: true, hri: true }),
        new Font('X21', 17, 17, { family: condensed, weight: 'bold', aspect: 0.5, comma: true, proportional: true, hri: true }),
        new Font('X22', 24, 24, { family: condensed, weight: 'bold', aspect: 0.5, comma: true, proportional: true, hri: true }),
        new Font('X23', 48, 48, { family: condensed, weight: 'bold', aspect: 0.5, comma: true, smoothing: true, proportional: true, hri: true }),
        new Font('X24', 48, 48, { family: sans, aspect: 0.6, comma: true, smoothing: true, proportional: true, hri: true }),
        new Font('K1', 16, 16, { family: kanji, aspect: 1, kanji: true }),
        new Font('K2', 24, 24, { family: kanji, aspect: 1, kanji: true }),
        new Font('K3', 22, 22, { family: kanji, aspect: 1, kanji: true }),
        new Font('K4', 32, 32, { family: kanji, aspect: 1, kanji: true }),
        new Font('K5', 40, 40, { family: kanji, aspect: 1, kanji: true }),
        new Font('K8', 16, 16, { family: kanji, aspect: 1, kanji: true }),
        new Font('K9', 24, 24, { family: kanji, aspect: 1, kanji: true }),
        new Font('KA', 22, 22, { family: kanji, aspect: 1, kanji: true }),
        new Font('KB', 32, 32, { family: kanji, aspect: 1, kanji: true }),
        new Font('KD', 40, 40, { family: kanji, aspect: 1, kanji: true }),
        new Font('k1', 16, 16, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('k2', 24, 24, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('k3', 22, 22, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('k4', 32, 32, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('k5', 40, 40, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('k8', 16, 16, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('k9', 24, 24, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('kA', 22, 22, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('kB', 32, 32, { family: kanji, aspect: 1, kanji: true, vertical: true }),
        new Font('kD', 40, 40, { family: kanji, aspect: 1, kanji: true, vertical: true })
    ];

    this.get = function (command) {
        for (var i = 0; i < me.fonts.length; i++) {
            var font = me.fonts[i];
            if (font.name == command) {
                return font;
            }
        }
    };
}

function Command(type, number, command, description, page, prefix) {
    var me = this;

    this.type = (type || '');
    this.number = (number || '');
    this.command = (command || '');
    this.description = (description || '');
    this.page = (page || 0);
    this.prefix = (prefix || 'ESC');
}

// 1 List of Commands (section number, command, description, page)
function Commands() {
    var me = this;
    this.commands = [
        //Control
        new Command('Control', '5.1', 'A', 'Start Code', 10),
        new Command('Control', '5.2', 'Z', 'Stop Code', 11),
        new Command('Control', '5.3', 'Q', 'Print Quantity', 12),
        new Command('Control', '5.4', 'ID', 'Job ID Number', 13),
        new Command('Control', '5.5', 'WK', 'Job Name', 14),
        new Command('Control', '5.6', 'CR', 'Status 5 Reply Check', 15),
        //Print Position
        new Command('Print Position', '6.1', 'H', 'Horizontal Print Position', 16),
        new Command('Print Position', '6.2', 'V', 'Vertical Print Position', 17),
        //Modification
        new Command('Modification', '7.1', 'P', 'Character Pitch', 18),
        new Command('Modification', '7.2', 'L', 'Enlargement', 19),
        new Command('Modification', '7.3', 'PS', 'Proportional Pitch', 20),
        new Command('Modification', '7.4', 'PR', 'Release Proportional Pitch', 21),
        new Command('Modification', '7.5', '%', 'Rotation', 22),
        new Command('Modification', '7.6', 'R', 'Rotation (Shift Base Reference Point)', 23),
        new Command('Modification', '7.7', 'N', 'Normal Print Direction', 24),
        new Command('Modification', '7.8', 'F', 'Sequential Number', 25),
        new Command('Modification', '7.9', 'FW', 'Ruled/Grid Line Print', 26),
        new Command('Modification', '7.10', 'FC', 'Print Circle', 27),
        new Command('Modification', '7.11', 'FT', 'Print Triangle', 28),
        new Command('Modification', '7.12', '(', 'Reverse Color Print', 29),
        new Command('Modification', '7.13', 'KC', 'Kanji Code', 30),
        new Command('Modification', '7.14', '&', 'Store Form Overlay', 31),
        new Command('Modification', '7.15', '/', 'Recall Form Overlay', 32),
        new Command('Modification', '7.16', '0', 'Partial Edit', 33),
        new Command('Modification', '7.17', 'WD', 'Partial Copy', 34),
        new Command('Modification', '7.18', 'J', 'Journal Print', 35),
        new Command('Modification', '7.19', 'RF', 'Recall Font & Logo', 36),
        new Command('Modification', '7.20', 'RM', 'Mirror Image', 37),
        new Command('Modification', '7.21', 'KS', 'Kanji Set', 39),
        //Font
        new Command('Font', '8.1', 'X20', 'X20 Font (Basic size 5x9 dots)', 40),
        new Command('Font', '8.2', 'X21', 'X21 Font (Basic size 17x17 dots)', 42),
        new Command('Font', '8.3', 'X22', 'X22 Font (Basic size 24x24 dots)', 44),
        new Command('Font', '8.4', 'X23', 'X23 Font (Basic size 48x48 dots)', 46),
        new Command('Font', '8.5', 'X24', 'X24 Font (Basic size 48x48 dots)', 48),
        new Command('Font', '8.6', 'XU', 'XU Font (Basic size 5x9 dots)', 50),
        new Command('Font', '8.7', 'XS', 'XS Font (Basic size 17x17 dots)', 52),
        new Command('Font', '8.8', 'XM', 'XM Font (Basic size 24x24 dots)', 54),
        new Command('Font', '8.9', 'XB', 'XB Font (Basic size 48x48 dots)', 56),
        new Command('Font', '8.10', 'XL', 'XL Font (Basic size 48x48 dots)', 58),
        new Command('Font', '8.11', 'OA', 'OCR-A Font', 60),
        new Command('Font', '8.12', 'OB', 'OCR-B Font', 62),
        new Command('Font', '8.13', 'U', 'U Font (Basic size 5x9 dots)', 64),
        new Command('Font', '8.14', 'S', 'S Font (Basic size 8x15 dots)', 66),
        new Command('Font', '8.15', 'M', 'M Font (Basic size 13x20 dots)', 68),
        new Command('Font', '8.16', 'WB', 'WB Font (Basic size 18x30 dots)', 70),
        new Command('Font', '8.17', 'WL', 'WL Font (Basic size 28x52 dots)', 72),
        new Command('Font', '8.18', '$', 'Outline Font Design', 74),
        new Command('Font', '8.19', '$=', 'Outline Font Print', 76),
        new Command('Font', '8.20', 'RD', 'CG Font', 78),
        new Command('Font', '8.21', 'RG', 'Multiple Language', 82),
        new Command('Font', '8.22', 'RH', 'Scalable Font', 86),
        new Command('Font', '8.23', 'K1', '16x16 dots Kanji in Horizontal Line', 89),
        new Command('Font', '8.24', 'K2', '24x24 dots Kanji in Horizontal Line', 90),
        new Command('Font', '8.25', 'K3', '22x22 dots Kanji in Horizontal Line', 91),
        new Command('Font', '8.26', 'K4', '32x32 dots Kanji in Horizontal Line', 92),
        new Command('Font', '8.27', 'K5', '40x40 dots Kanji in Horizontal Line', 93),
        new Command('Font', '8.28', 'K8', '16x16 dots Kanji in Horizontal Line with 1-byte Character', 94),
        new Command('Font', '8.29', 'K9', '24x24 dots Kanji in Horizontal Line with 1-byte Character', 95),
        new Command('Font', '8.30', 'KA', '22x22 dots Kanji in Horizontal Line with 1-byte Character', 96),
        new Command('Font', '8.31', 'KB', '32x32 dots Kanji in Horizontal Line with 1-byte Character', 97),
        new Command('Font', '8.32', 'KD', '40x40 dots Kanji in Horizontal Line with 1-byte Character', 98),
        new Command('Font', '8.33', 'k1', '16x16 dots Kanji in Vertical Line', 99),
        new Command('Font', '8.34', 'k2', '24x24 dots Kanji in Vertical Line', 100),
        new Command('Font', '8.35', 'k3', '22x22 dots Kanji in Vertical Line', 101),
        new Command('Font', '8.36', 'k4', '32x32 dots Kanji in Vertical Line', 102),
        new Command('Font', '8.37', 'k5', '40x40 dots Kanji in Vertical Line', 103),
        new Command('Font', '8.38', 'k8', '16x16 dots Kanji in Vertical Line with 1-byte Character', 104),
        new Command('Font', '8.39', 'k9', '24x24 dots Kanji in Vertical Line with 1-byte Character', 105),
        new Command('Font', '8.40', 'kA', '22x22 dots Kanji in Vertical Line with 1-byte Character', 106),
        new Command('Font', '8.41', 'kB', '32x32 dots Kanji in Vertical Line with 1-byte Character', 107),
        new Command('Font', '8.42', 'kD', '40x40 dots Kanji in Vertical Line with 1-byte Character', 108),
        new Command('Font', '8.43', 'T1', '16x16 dots External Font Registration', 109),
        new Command('Font', '8.44', 'T2', '24x24 dots External Font Registration', 111),
        //Barcode
        new Command('Barcode', '9.1', 'B', 'Barcode (Ratio 1:3)', 121),
        new Command('Barcode', '9.2', 'D', 'Barcode (Ratio 1:2)', 123),
        new Command('Barcode', '9.4', 'BD', 'Barcode (Ratio 2:5)', 126),
        new Command('Barcode', '9.5', 'BT', 'Barcode Ratio Registration', 128),
        new Command('Barcode', '9.6', 'BW', 'Barcode Print by Specified Ratio', 129),
        new Command('Barcode', '9.7', 'BC', 'CODE93 Barcode', 132),
        new Command('Barcode', '9.8', 'BF', 'UPC Add-on (Bookland)', 134),
        new Command('Barcode', '9.9', 'BG', 'CODE128 Barcode', 136),
        new Command('Barcode', '9.10', 'BI', 'GS1-128 (UCC/EAN128) (Standard Carton ID Only)', 140),
        new Command('Barcode', '9.11', 'BP', 'Postnet', 142),
        new Command('Barcode', '9.12', 'BS', 'USPS Barcode', 144),
        new Command('Barcode', '9.13', 'EU', 'Composite Symbol', 146),
        new Command('Barcode', '9.14', 'BL', 'UPC-A Barcode (Without HRI)', 150),
        new Command('Barcode', '9.16', 'BM', 'UPC-A Barcode (With HRI)', 153),
        new Command('Barcode', '9.17', 'BZ', 'Customer Barcode', 154),
        //2D Code
        new Command('2D Code', '10.1', '2D10', 'PDF417', 156),
        new Command('2D Code', '10.2', '2D12', 'Micro PDF417', 159),
        new Command('2D Code', '10.3', '2D20', 'MAXI Code', 162),
        new Command('2D Code', '10.4', '2D30', 'QR Code (Model 2)', 164),
        new Command('2D Code', '10.5', '2D31', 'QR Code (Model 1)', 168),
        new Command('2D Code', '10.6', '2D32', 'Micro QR Code', 171),
        new Command('2D Code', '10.7', '2D50', 'Datamatrix (ECC200)', 196),
        new Command('2D Code', '10.8', '2D51', 'GS1 Datamatrix', 199),
        new Command('2D Code', '10.1', 'DN', '2D Code Data (Number of Bytes)', 156),
        new Command('2D Code', '10.4', 'DS', 'QR Code Data (Input Mode)', 164),
        new Command('2D Code', '10.4', 'DV', 'QR Code Version', 164),
        new Command('2D Code', '10.9', 'BQ', 'QR Code', 202),
        new Command('2D Code', '10.10', 'BV', 'Maxi Code', 227),
        new Command('2D Code', '10.11', 'BK', 'PDF417', 229),
        new Command('2D Code', '10.12', 'BX', 'Datamatrix (ECC200)', 232),
        new Command('2D Code', '10.13', 'DC', 'Datamatrix (ECC200) Data Specify', 233),
        new Command('2D Code', '10.14', 'FX', 'Datamatrix (ECC200) Sequential Number', 234),
        new Command('2D Code', '10.15', 'QV', 'QR Code Version', 236),
        //Graphic
        new Command('Graphic', '11.1', 'G', 'Graphic Print', 237),
        new Command('Graphic', '11.2', 'GM', 'BMP File Print', 238),
        new Command('Graphic', '11.3', 'GP', 'PCX File Print', 239),
        //System
        new Command('System', '12.1', 'CS', 'Print Speed', 240),
        new Command('System', '12.2', '#F', 'Print Darkness', 241),
        new Command('System', '12.3', '#E', 'Print Darkness (Compatible Command)', 242),
        new Command('System', '12.4', 'A1', 'Media Size', 243),
        new Command('System', '12.5', 'A3', 'Base Reference Point', 245),
        new Command('System', '12.6', 'EP', 'Print End Position', 246),
        new Command('System', '12.7', '~', 'Multiple Cut', 247),
        new Command('System', '12.8', 'CT', 'Cut Number Unit', 248),
        new Command('System', '12.9', 'NC', 'Eject and Cut', 249),
        new Command('System', '12.10', '~A', 'Cut Number Unit', 250),
        new Command('System', '12.11', '~B', 'Eject and Cut', 251),
        new Command('System', '12.12', '*', 'Memory Clear', 252),
        new Command('System', '12.13', '@', 'Offline', 253),
        new Command('System', '12.14', 'C', 'Reprint', 254),
        new Command('System', '12.15', 'E', 'Auto Line Feed', 255),
        new Command('System', '12.16', 'PO', 'Offset', 256),
        new Command('System', '12.17', 'IG', 'Sensor Type', 257),
        new Command('System', '12.18', 'PH', 'Print Method', 258),
        new Command('System', '12.19', 'PM', 'Print Mode', 259),
        new Command('System', '12.20', 'KM', 'Mincho (Kanji)', 260),
        new Command('System', '12.21', 'KG', 'Gothic (Kanji)', 261),
        new Command('System', '12.22', 'CE', 'European Code Page', 262),
        new Command('System', '12.23', 'TK', 'Forced Tear Off', 264),
        new Command('System', '12.24', 'TW', 'Option Waiting Time', 265),
        new Command('System', '12.25', 'CL', 'Delete CR/LF', 266),
        //Calendar Command
        new Command('Calendar Command', '13.1', 'WT', 'Calendar Setup', 267),
        new Command('Calendar Command', '13.2', 'WP', 'Calendar Arithmetic (Add)', 268),
        new Command('Calendar Command', '13.3', 'WA', 'Calendar Print', 269),
        //Memory Card
        new Command('Memory Card', '14.1', 'CC', 'Card Slot for Use', 271),
        new Command('Memory Card', '14.2', 'FM', 'Memory Card Initialization', 272),
        new Command('Memory Card', '14.3', 'BJF', 'Memory Card Initialization', 273),
        new Command('Memory Card', '14.4', 'FP', 'Memory Card Status Print', 274),
        new Command('Memory Card', '14.5', 'BJS', 'Memory Card Status Print', 275),
        new Command('Memory Card', '14.6', '&S', 'Form Overlay Registration', 276),
        new Command('Memory Card', '14.7', '&R', 'Form Overlay Call', 278),
        new Command('Memory Card', '14.8', 'YS', 'Format Registration', 279),
        new Command('Memory Card', '14.9', '/N', 'Registration of Field', 282),
        new Command('Memory Card', '14.10', 'YR', 'Format Call', 283),
        new Command('Memory Card', '14.11', '/D', 'Print of Field', 284),
        new Command('Memory Card', '14.12', 'GI', 'Registration of Graphic', 285),
        new Command('Memory Card', '14.13', 'GR', 'Graphic Call', 286),
        new Command('Memory Card', '14.14', 'GT', 'BMP File Registration', 287),
        new Command('Memory Card', '14.15', 'GC', 'BMP File Call', 288),
        new Command('Memory Card', '14.16', 'PI', 'PCX File Registration', 289),
        new Command('Memory Card', '14.17', 'PY', 'PCX File Call', 290),
        new Command('Memory Card', '14.23', 'BJ', 'True Type Font Registration', 298),
        new Command('Memory Card', '14.23', 'BJD', 'True Type Font Registration', 298),
        new Command('Memory Card', '14.24', 'BJT', 'True Type Font Call', 299),
        //Intelligent
        new Command('Intelligent', '15.1', 'IK', 'Label Feed Control', 300),
        //RFID
        new Command('RFID', '16.1', 'IP0', 'EPC Code Write', 303),
        new Command('RFID', '16.3', 'IP5', 'Antenna Output Power', 315),
        new Command('RFID', '16.4', 'TM', 'Trademark Print', 317),
        new Command('RFID', '16.5', 'TU', 'UID Print', 318),
        new Command('RFID', '16.6', 'RU', 'EPC/TID Return', 321),
        //Common Commands for All Languages (sent with DC2, not ESC)
        new Command('Common Commands for All Languages', '17.1', 'PA', 'Printer Setting Command', 325, 'DC2'),
        new Command('Common Commands for All Languages', '17.2', 'PB', 'Printer Setting Information Acquisition', 345, 'DC2'),
        new Command('Common Commands for All Languages', '17.3', 'PC', 'Printer Device Information Acquisition', 348, 'DC2'),
        new Command('Common Commands for All Languages', '17.4', 'PD', 'Each Sensor Information Acquisition', 352, 'DC2'),
        new Command('Common Commands for All Languages', '17.5', 'PG', 'Printer Status Information Acquisition', 354, 'DC2'),
        new Command('Common Commands for All Languages', '17.6', 'PH', 'Cancel Request', 357, 'DC2'),
        new Command('Common Commands for All Languages', '17.7', 'PI', 'Application Change', 358, 'DC2'),
        new Command('Common Commands for All Languages', '17.8', 'PJ', 'EPC Code Read', 360, 'DC2'),
        new Command('Common Commands for All Languages', '17.9', 'PK', 'EPC/TID Return Request', 362, 'DC2'),
        new Command('Common Commands for All Languages', '17.10', 'DB', 'Initialization', 364, 'DC2'),
        new Command('Common Commands for All Languages', '17.11', 'DC', 'Reset', 366, 'DC2'),
        new Command('Common Commands for All Languages', '17.12', 'DD', 'Power Off', 367, 'DC2'),
        new Command('Common Commands for All Languages', '17.13', 'DE', 'File Download', 368, 'DC2'),
        new Command('Common Commands for All Languages', '17.14', 'DF', 'File Name Information Acquisition', 370, 'DC2'),
        new Command('Common Commands for All Languages', '17.15', 'DG', 'File Information Acquisition', 372, 'DC2'),
        new Command('Common Commands for All Languages', '17.16', 'DH', 'File Deletion', 374, 'DC2')
    ];

    // Exact ESC command lookup.
    this.get = function (segment) {
        for (var i = 0; i < me.commands.length; i++) {
            var command = me.commands[i];
            if (command.prefix === 'ESC' && command.command == segment) {
                return command;
            }
        }
    };

    // Longest ESC command that the segment starts with.
    this.match = function (segment) {
        var best;
        for (var i = 0; i < me.commands.length; i++) {
            var command = me.commands[i];
            if (command.prefix !== 'ESC') continue;
            if (segment.startsWith(command.command) && (!best || command.command.length > best.command.length)) {
                best = command;
            }
        }
        return best;
    };

    this.softGet = this.match;
}
