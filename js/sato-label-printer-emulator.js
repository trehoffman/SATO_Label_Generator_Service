function SatoLabelPrinterEmulator() {
    var me = this;

    // Example label data in standard notation (<CMD>); converted to ^CMD for non-standard mode.
    me.examples = {
        'Hello World': [
            '<A>',
            '<H>0<V>0<M>HELLO WORLD',
            '<Z>'
        ],
        'Shipping label': [
            '<A>',
            '<V>20<H>20<FW>0404V770H770',
            '<V>40<H>40<XS>FROM:',
            '<V>65<H>40<XM>ACME WIDGETS INC',
            '<V>95<H>40<XM>123 INDUSTRIAL WAY',
            '<V>125<H>40<XM>SPRINGFIELD, IL 62701',
            '<V>170<H>20<FW>04H770',
            '<V>190<H>40<XS>SHIP TO:',
            '<V>220<H>40<L>0202<XM>JANE DOE',
            '<V>280<H>40<L>0202<XM>456 MAIN STREET',
            '<V>340<H>40<L>0202<XM>ANYTOWN, CA 90210',
            '<V>420<H>20<FW>04H770',
            '<V>445<H>40<L>0101<XS>TRACKING NUMBER',
            '<V>475<H>60<BG>03150>H1Z999AA10123456784',
            '<V>640<H>60<XM>1Z 999 AA1 01 2345 6784',
            '<V>680<H>640<2D30>,M,04,1,0',
            '<DN>0018,1Z999AA10123456784',
            '<Q>1',
            '<Z>'
        ],
        'Product label': [
            '<A>',
            '<V>30<H>30<L>0202<XM>HEX BOLT M8 X 40',
            '<V>100<H>30<L>0101<XM>STAINLESS STEEL, HEX HEAD',
            '<V>140<H>30<L>0101<XS>PART NO.',
            '<V>165<H>30<L>0202<XM>BLT-0840-SS',
            '<V>230<H>30<B>102100*BLT-0840-SS*',
            '<V>360<H>30<L>0101<XS>QTY',
            '<V>385<H>30<L>0202<XM>100 PCS',
            '<V>360<H>450<L>0101<XS>LOT',
            '<V>385<H>450<L>0202<XM>L240517',
            '<V>480<H>50<BD>3031004006381333931',
            '<V>480<H>500<2D50>,06,06,000,000',
            '<DN>0023,BLT-0840-SS|L240517|100',
            '<Q>1',
            '<Z>'
        ],
        'Price tag': [
            '<A>',
            '<A1>V400H600',
            '<V>20<H>20<FW>0303V360H560',
            '<V>40<H>40<XM>ORGANIC BANANAS',
            '<V>75<H>40<XS>PER LB',
            '<V>110<H>40<$>A,150,150,0<$=>$0.69',
            '<V>285<H>60<BD>H0205004900000123',
            '<Q>1',
            '<Z>'
        ],
        'Asset tag': [
            '<A>',
            '<A1>V300H600',
            '<V>20<H>20<FW>0404V260H560',
            '<V>36<H>40<XM>PROPERTY OF ACME',
            '<V>24<H>24<(>552,50',
            '<V>100<H>40<XS>ASSET NO.',
            '<V>125<H>40<L>0202<XM>IT-004217',
            '<V>100<H>420<2D30>,M,05,1,0',
            '<DN>0009,IT-004217',
            '<V>195<H>40<BG>02050>HIT-004217',
            '<Q>1',
            '<Z>'
        ],
        'Fonts': [
            '<A>',
            '<V>20<H>20<P>2<L>0101<XU>XU FONT 5X9 DOTS',
            '<V>45<H>20<XS>XS FONT 17X17',
            '<V>75<H>20<XM>XM FONT 24X24',
            '<V>115<H>20<XB>0XB FONT 48',
            '<V>180<H>20<L>0202<M>M FONT X2',
            '<V>235<H>20<L>0101<WB>0WB FONT',
            '<V>280<H>20<X22>,X22 FONT',
            '<V>320<H>20<PR><XM>FIXED PITCH (PR)',
            '<V>360<H>20<OB>OCR-B 0123456789',
            '<V>400<H>20<$>A,60,60,0<$=>Outline A',
            '<V>480<H>20<$>B,50,60,1<$=>DESIGN 1',
            '<V>560<H>20<$>A,60,60,5<$=>Shadow',
            '<V>640<H>20<RD>B00,040,040,CG Triumvirate',
            '<V>700<H>20<RD>A02,040,040,CG Times Italic',
            '<Q>1',
            '<Z>'
        ],
        'Rotation': [
            '<A>',
            '<V>60<H>200<L>0202<XM>0 DEG',
            '<%>1<V>600<H>60<L>0202<XM>90 DEG',
            '<%>2<V>760<H>600<L>0202<XM>180 DEG',
            '<%>3<V>200<H>760<L>0202<XM>270 DEG',
            '<%>0<V>380<H>300<FW>02H200',
            '<Z>'
        ],
        'Barcodes': [
            '<A>',
            '<V>20<H>30<B>102070*SATO-123*',
            '<V>20<H>420<D>002070A1234A',
            '<V>120<H>30<BD>20207012345678',
            '<V>120<H>420<BG>02070>GABC>C123456',
            '<V>220<H>40<BD>303080491234567890',
            '<V>220<H>460<BD>H0308001234567890',
            '<V>370<H>30<BC>0207008SATO-93X',
            '<V>370<H>420<BP>01234567890',
            '<V>470<H>30<BT>103060206',
            '<V>470<H>30<BW>01070*BT/BW RATIO*',
            '<V>580<H>30<BI>02070212345678901234567',
            '<V>580<H>560<D>4020704912345',
            '<XS>49123456',
            '<Z>'
        ],
        'Lines and shapes': [
            '<A>',
            '<V>20<H>20<FW>0606V770H770',
            '<V>60<H>60<FW>04H690',
            '<V>100<H>60<FW>04V200',
            '<V>250<H>250<FC>,120,8,0,0',
            '<V>130<H>560<FT>,200,10,200,0',
            '<V>460<H>60<L>0202<XM>REVERSE',
            '<V>450<H>50<(>370,70',
            '<V>600<H>60<L>0202<XM>MIRROR',
            '<V>590<H>50<RM>0370,0070',
            '<Z>'
        ],
        '2D codes': [
            '<A>',
            '<V>40<H>40<2D30>,M,06,1,0',
            '<DN>0027,https://www.sato-global.com',
            '<V>40<H>420<BQ>3010,112345',
            '<V>380<H>40<2D50>,08,08,000,000',
            '<DN>0010,0123456789',
            '<V>380<H>420<BX>01200606000000001',
            '<DC>SATO DATA MATRIX',
            '<V>620<H>40<2D10>,03,09,3,03,18',
            '<DN>0010,0123456789',
            '<Z>'
        ],
        'Sequential numbering (Q3)': [
            '<A>',
            '<V>50<H>50<L>0303<XM>SERIAL',
            '<V>200<H>50<F>001+001<L>0404<XM>0001',
            '<V>400<H>50<F>001+001<B>103100*0001*',
            '<Q>3',
            '<Z>'
        ],
        'Graphic and calendar': [
            '<A>',
            '<V>50<H>50<L>0808<G>H001001FF818181818181FF',
            '<V>60<H>200<L>0101<XM><WA>YYYY/MM/DD hh:mm',
            '<V>120<H>200<XM>+3 MONTHS:',
            '<V>120<H>380<XM><WP>M03<WA>YYYY/MM/DD',
            '<Z>'
        ]
    };


    // How the examples are grouped in the dropdown.
    me.exampleGroups = [
        { label: 'Sample labels', names: ['Hello World', 'Shipping label', 'Product label', 'Price tag', 'Asset tag'] },
        { label: 'Feature demos', names: ['Fonts', 'Rotation', 'Barcodes', 'Lines and shapes', '2D codes', 'Sequential numbering (Q3)', 'Graphic and calendar'] }
    ];

    var STORAGE_KEY = 'sato-label-printer-emulator';
    var REFERENCE_PDF = 'docs/CL4NX%20Programming%20Reference.pdf';
    var PDF_PAGE_OFFSET = 6;   // the PDF page is the printed page number + 6
    var LINE_HEIGHT = 20;      // matches .display in the stylesheet
    var COMMAND_LIKE = /^[A-Za-z0-9#$%&()*+\-.\/=@~!]{1,5}$/;
    var MODE_NAMES = { 'standard': 'Standard', 'non-standard': 'Non-Standard' };

    me.zoom = 'fit';
    me.tokens = [];
    me.lintProblems = [];
    me.previewProblems = [];
    me.labels = [];

    me.init = function() {
        me.satoPrinter = new SatoPrinter();
        me.satoLabel = new SatoLabel();
        me.commands = new Commands();
        me.help = window.SatoCommandHelp || {};
        me.el = {
            display: q('.display'),
            highlight: q('.highlight'),
            gutter: q('.gutter'),
            hint: q('.hint'),
            problems: q('.problems'),
            labels: q('.labels'),
            fileInput: q('.file-input'),
            toast: q('.toast')
        };
        if (!me.el.display) return; // loaded without the page, for example in tests
        me.populateExamples();
        me.populateCommands();
        me.restore();
        me.addEventListeners();
        me.refreshAll();
    };

    function q(selector) {
        return document.querySelector(selector);
    }

    function esc(text) {
        return String(text).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    // ------------------------------------------------------------ dropdowns

    me.populateExamples = function() {
        var select = q('.examples');
        if (!select) return;
        me.exampleGroups.forEach(function(group) {
            var optgroup = document.createElement('optgroup');
            optgroup.label = group.label;
            group.names.forEach(function(name) {
                var option = document.createElement('option');
                option.value = name;
                option.textContent = name;
                optgroup.appendChild(option);
            });
            select.appendChild(optgroup);
        });
    };

    // Every ESC command from the programming reference, grouped by section.
    // (DC2 commands are left out: they are not sent with ESC/^.)
    me.populateCommands = function() {
        var select = q('.commands');
        if (!select) return;
        var groups = {};
        var order = [];
        me.commands.commands.forEach(function(command) {
            if (command.prefix !== 'ESC') return;
            if (!groups[command.type]) {
                groups[command.type] = document.createElement('optgroup');
                groups[command.type].label = command.type;
                order.push(command.type);
            }
            var option = document.createElement('option');
            option.value = command.command;
            option.textContent = '<' + command.command + '>  ' + command.description;
            option.title = 'Section ' + command.number + ', page ' + command.page + ' of the CL4NX Programming Reference';
            groups[command.type].appendChild(option);
        });
        order.forEach(function(type) { select.appendChild(groups[type]); });
    };

    // ------------------------------------------------------------ code and notation

    me.mode = function() {
        return me.satoLabel.code_type;
    };

    me.code = function() {
        return me.el.display ? me.el.display.value : me.satoLabel.code;
    };

    me.setCode = function(text) {
        me.satoLabel.code = text;
        if (me.el && me.el.display) me.el.display.value = text;
    };

    me.setMode = function(mode, convert) {
        var old = me.mode();
        if (convert && old !== mode) me.setCode(me.convertNotation(me.code(), old, mode));
        me.satoPrinter.setCodeType(mode);
        me.satoLabel.setCodeType(mode);
        var radio = document.querySelector('input[name=mode][value="' + mode + '"]');
        if (radio) radio.checked = true;
    };

    me.notation = function(name, mode) {
        return (mode || me.mode()) === 'standard' ? '<' + name + '>' : '^' + name;
    };

    // Finds the commands in the text without interpreting it.
    // Returns [{ start, end, name, command }] plus { bad } for unknown commands
    // and { frame } for the { } that wrap non-standard data.
    me.scan = function(text, mode) {
        var tokens = [];
        if (mode === 'standard') {
            var re = /<([^<>\r\n]{1,10})>/g;
            var m;
            while ((m = re.exec(text))) {
                var inner = m[1];
                var command = me.commands.get(inner);
                if (!command) {
                    // forms such as <V100> or <DN0010>
                    var prefix = me.commands.match(inner);
                    if (prefix && /^[0-9,]+$/.test(inner.substr(prefix.command.length))) command = prefix;
                }
                var token = { start: m.index, end: m.index + m[0].length };
                if (command && command.prefix === 'ESC') {
                    token.name = command.command;
                    token.command = command;
                    tokens.push(token);
                } else if (COMMAND_LIKE.test(inner)) {
                    token.name = inner;
                    token.bad = true;
                    tokens.push(token);
                }
            }
        } else {
            for (var i = 0; i < text.length; i++) {
                var ch = text[i];
                if (ch === '{' || ch === '}') {
                    tokens.push({ start: i, end: i + 1, frame: true });
                    continue;
                }
                if (ch !== '^') continue;
                var next = text.indexOf('^', i + 1);
                var part = text.slice(i + 1, next < 0 ? text.length : next);
                var match = me.commands.match(part);
                if (match && match.prefix === 'ESC') {
                    tokens.push({ start: i, end: i + 1 + match.command.length, name: match.command, command: match });
                } else {
                    var word = (part.match(/^[^\s^{}<>]{0,4}/) || [''])[0];
                    tokens.push({ start: i, end: i + 1 + word.length, name: word, bad: true });
                }
            }
        }
        return tokens;
    };

    // Rewrites the commands of one notation into the other; data is left alone.
    me.convertNotation = function(code, from, to) {
        if (from === to) return code;
        var tokens = me.scan(code, from).filter(function(t) { return t.command; });
        var out = code;
        for (var i = tokens.length - 1; i >= 0; i--) {
            var t = tokens[i];
            var replacement = from === 'standard'
                ? '^' + code.slice(t.start + 1, t.end - 1)   // <V100> becomes ^V100
                : '<' + t.name + '>';
            out = out.slice(0, t.start) + replacement + out.slice(t.end);
        }
        if (from === 'standard') {
            out = out.replace(/\x1b/g, '^');
        } else {
            // { and } only frame the data in non-standard mode.
            out = out.replace(/\{(?=\s*<)/g, '').replace(/(<Z>\s*)\}/g, '$1');
        }
        return out;
    };

    me.toNonStandard = function(code) {
        return me.convertNotation(code, 'standard', 'non-standard');
    };

    me.exampleCode = function(name) {
        var code = (me.examples[name] || []).join('\n');
        return me.mode() === 'non-standard' ? me.toNonStandard(code) : code;
    };

    // Printer data saved from a real job uses ESC (0x1B) bytes: show those as <CMD>.
    me.readPrinterData = function(text) {
        if (text.indexOf('\x1b') >= 0) {
            var out = '';
            for (var i = 0; i < text.length; i++) {
                var ch = text[i];
                if (ch === '\x02' || ch === '\x03') continue;
                if (ch === '\x1b') {
                    var match = me.commands.match(text.substr(i + 1, 5));
                    if (match) {
                        if ((match.command === 'A' || match.command === 'Z') && out && !/\n$/.test(out)) out += '\n';
                        out += '<' + match.command + '>';
                        i += match.command.length;
                        continue;
                    }
                }
                out += ch;
            }
            return { code: out, mode: 'standard' };
        }
        var standard = me.scan(text, 'standard').filter(function(t) { return t.command; }).length;
        var nonStandard = me.scan(text, 'non-standard').filter(function(t) { return t.command; }).length;
        var mode = standard > nonStandard ? 'standard' : nonStandard > standard ? 'non-standard' : me.mode();
        return { code: text, mode: mode };
    };

    // ------------------------------------------------------------ editing actions

    // Replaces the whole editor content, offering to undo it.
    me.replaceCode = function(text, mode, message) {
        var previous = { code: me.code(), mode: me.mode() };
        if (mode) me.setMode(mode, false);
        me.setCode(text);
        me.refreshAll();
        var undo = previous.code.trim() && previous.code !== text ? function() {
            me.setMode(previous.mode, false);
            me.setCode(previous.code);
            me.refreshAll();
        } : null;
        me.toast(message, undo ? 'Undo' : '', undo);
    };

    me.loadExample = function(name) {
        me.replaceCode(me.exampleCode(name), null, 'Loaded the \u201c' + name + '\u201d example.');
    };

    // Inserts a command at the editor's cursor, in the notation of the current mode.
    me.insertCommand = function(command) {
        var display = me.el.display;
        var text = me.notation(command);
        var value = display.value;
        var start = display.selectionStart;
        var end = display.selectionEnd;
        // Start and stop codes read best on their own line.
        if (command === 'A' || command === 'Z') {
            if (start > 0 && value[start - 1] !== '\n') text = '\n' + text;
            text += '\n';
        }
        display.focus();
        display.setRangeText(text, start, end, 'end');
        me.onCodeInput();
    };

    me.goTo = function(start, end) {
        var display = me.el.display;
        display.focus();
        display.setSelectionRange(start, end);
        var line = display.value.slice(0, start).split('\n').length;
        var top = (line - 1) * LINE_HEIGHT;
        if (top < display.scrollTop || top > display.scrollTop + display.clientHeight - 2 * LINE_HEIGHT) {
            display.scrollTop = Math.max(0, top - 3 * LINE_HEIGHT);
        }
        me.syncScroll();
        me.updateHint();
    };

    me.copyCode = function() {
        var code = me.code();
        var done = function() { me.toast('Copied the code to the clipboard.'); };
        var fallback = function() {
            me.el.display.focus();
            me.el.display.select();
            document.execCommand('copy');
            done();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, fallback);
        else fallback();
    };

    me.downloadCode = function() {
        downloadBlob(new Blob([me.code()], { type: 'text/plain' }), 'sato-label.txt');
    };

    me.openFile = function(file) {
        var reader = new FileReader();
        reader.onload = function() {
            var data = me.readPrinterData(String(reader.result));
            var message = 'Opened ' + file.name + '.';
            if (data.mode !== me.mode()) message += ' Notation switched to ' + MODE_NAMES[data.mode] + '.';
            me.replaceCode(data.code, data.mode, message);
        };
        reader.onerror = function() { me.toast('Could not read ' + file.name + '.'); };
        reader.readAsText(file);
    };

    me.saveLabel = function(index, format) {
        var label = me.labels[index];
        if (!label) return;
        var name = 'sato-label-' + (index + 1);
        var svg = '<?xml version="1.0" encoding="UTF-8"?>\n' + label.svg;
        if (format === 'svg') {
            downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), name + '.svg');
            return;
        }
        // PNG at one pixel per printer dot: the bitmap the printer would print.
        var url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        var img = new Image();
        img.onload = function() {
            var canvas = document.createElement('canvas');
            canvas.width = label.width;
            canvas.height = label.height;
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            canvas.toBlob(function(blob) { downloadBlob(blob, name + '.png'); }, 'image/png');
        };
        img.onerror = function() {
            URL.revokeObjectURL(url);
            me.toast('Could not create the PNG image.');
        };
        img.src = url;
    };

    function downloadBlob(blob, filename) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function() { URL.revokeObjectURL(a.href); }, 1000);
    }

    // ------------------------------------------------------------ toast

    me.toast = function(text, actionLabel, action) {
        var toast = me.el.toast;
        if (!toast) return;
        toast.querySelector('.toast-text').textContent = text;
        var button = toast.querySelector('.toast-action');
        button.textContent = action ? actionLabel : '';
        me.toastAction = action || null;
        toast.hidden = false;
        clearTimeout(me.toastTimer);
        me.toastTimer = setTimeout(me.hideToast, action ? 8000 : 3000);
    };

    me.hideToast = function() {
        if (me.el.toast) me.el.toast.hidden = true;
        me.toastAction = null;
    };

    // ------------------------------------------------------------ refreshing

    me.refreshAll = function() {
        me.refreshCode();
        me.refreshPreview();
    };

    me.onCodeInput = function() {
        me.satoLabel.code = me.el.display.value;
        me.refreshCode();
        clearTimeout(me.previewTimer);
        me.previewTimer = setTimeout(me.refreshPreview, 150);
    };

    // Highlighting, line numbers, problems found in the text and the hint.
    me.refreshCode = function() {
        var text = me.code();
        me.tokens = me.scan(text, me.mode());
        me.lintProblems = me.lint(text, me.tokens);
        me.renderHighlight(text);
        me.renderGutter(text);
        me.renderProblems();
        me.updateHint();
        me.syncScroll();
        me.save();
    };

    me.refreshPreview = function() {
        var code = me.code();
        var result;
        me.previewProblems = [];
        try {
            result = me.satoPrinter.run(code);
        } catch (e) {
            console.error(e);
            result = { labels: [], notes: [] };
            me.previewProblems.push({ severity: 'error', message: 'The emulator could not draw this label: ' + e.message });
        }
        result.notes.forEach(function(note) {
            // Unknown non-standard commands are reported with their line by lint().
            if (/^Unknown command \(ignored\)/.test(note)) return;
            var warn = /missing|ignored|not been registered|no previous|outside/i.test(note);
            me.previewProblems.push({ severity: warn ? 'warn' : 'info', message: note });
        });
        me.labels = result.labels;
        me.renderLabels(code);
        me.renderProblems();
    };

    me.lint = function(text, tokens) {
        var problems = [];
        var mode = me.mode();
        tokens.forEach(function(t) {
            if (!t.bad) return;
            var shown = mode === 'standard' ? '<' + t.name + '>' : '^' + t.name;
            var message = !t.name
                ? 'A ^ with no command after it is ignored.'
                : mode === 'standard'
                    ? 'Unknown command ' + shown + '; the printer prints it as text.'
                    : 'Unknown command ' + shown + '; the printer ignores it and its data.';
            problems.push({ severity: 'error', message: message, start: t.start, end: t.end, line: lineOf(text, t.start) });
        });
        // Code written in the other notation draws nothing: offer to switch.
        var known = tokens.filter(function(t) { return t.command; }).length;
        var other = mode === 'standard' ? 'non-standard' : 'standard';
        var otherKnown = me.scan(text, other).filter(function(t) { return t.command; }).length;
        if (!known && otherKnown) {
            problems.unshift({
                severity: 'error',
                message: 'This code uses ' + MODE_NAMES[other] + ' notation (' + me.notation('A', other) + '), but the notation is set to ' + MODE_NAMES[mode] + '.',
                fix: 'Switch to ' + MODE_NAMES[other],
                action: function() { me.setMode(other, false); me.refreshAll(); }
            });
        }
        return problems;
    };

    function lineOf(text, index) {
        var line = 1;
        for (var i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
        return line;
    }

    me.renderHighlight = function(text) {
        var html = '';
        var at = 0;
        me.tokens.forEach(function(t) {
            html += esc(text.slice(at, t.start));
            var cls = t.command ? 'cmd' : t.bad ? 'bad' : 'frame';
            html += '<span class="' + cls + '">' + esc(text.slice(t.start, t.end)) + '</span>';
            at = t.end;
        });
        html += esc(text.slice(at));
        // Extra lines so the overlay can scroll as far as the textarea.
        me.el.highlight.innerHTML = html + '\n\n\n';
    };

    me.renderGutter = function(text) {
        var lines = text.split('\n').length;
        var bad = {};
        me.lintProblems.forEach(function(p) { if (p.line) bad[p.line] = true; });
        var html = [];
        for (var i = 1; i <= lines; i++) html.push(bad[i] ? '<span class="err">' + i + '</span>' : String(i));
        me.el.gutter.innerHTML = html.join('\n') + '\n\n\n';
    };

    me.syncScroll = function() {
        var display = me.el.display;
        me.el.highlight.scrollTop = display.scrollTop;
        me.el.highlight.scrollLeft = display.scrollLeft;
        me.el.gutter.scrollTop = display.scrollTop;
    };

    me.renderProblems = function() {
        // With the wrong notation everything the interpreter says repeats that problem.
        var wrongNotation = me.lintProblems.some(function(p) { return p.fix; });
        var problems = wrongNotation ? me.lintProblems : me.lintProblems.concat(me.previewProblems);
        me.problemList = problems;
        if (!problems.length) {
            me.el.problems.innerHTML = '';
            return;
        }
        var html = '<ul>';
        problems.forEach(function(p, i) {
            html += '<li class="' + p.severity + '"><span>' + esc(p.message);
            if (p.line) html += ' <button type="button" class="goto" data-problem="' + i + '">Line ' + p.line + '</button>';
            if (p.fix) html += ' <button type="button" class="fix" data-problem="' + i + '">' + esc(p.fix) + '</button>';
            html += '</span></li>';
        });
        me.el.problems.innerHTML = html + '</ul>';
    };

    me.renderLabels = function(code) {
        var container = me.el.labels;
        container.classList.toggle('fit', me.zoom === 'fit');
        if (!me.labels.length) {
            container.classList.add('empty');
            container.innerHTML = code.trim()
                ? 'No label yet: a label starts with ' + esc(me.notation('A')) + ' and ends with ' + esc(me.notation('Z')) + '.'
                : 'Load an example or start typing label code.';
            return;
        }
        container.classList.remove('empty');
        var html = '';
        me.labels.forEach(function(label, i) {
            html += '<div class="sato-label-wrap">'
                + '<div class="sato-label-caption"><span>' + esc(label.caption) + '</span><span>'
                + '<button type="button" class="save" data-save="svg" data-index="' + i + '" title="Save as an SVG image">SVG</button>'
                + '<button type="button" class="save" data-save="png" data-index="' + i + '" title="Save as a PNG image, one pixel per printer dot">PNG</button>'
                + '</span></div>' + label.svg + '</div>';
        });
        container.innerHTML = html;
        me.applyZoom();
    };

    me.applyZoom = function() {
        var container = me.el.labels;
        container.classList.toggle('fit', me.zoom === 'fit');
        var svgs = container.querySelectorAll(':scope > .sato-label-wrap > svg.sato-label');
        Array.prototype.forEach.call(svgs, function(svg, i) {
            var label = me.labels[i];
            if (!label) return;
            svg.style.maxHeight = '';
            if (me.zoom === 'fit') {
                // Shrink, never enlarge, so that the whole label is visible.
                svg.style.width = '';
                // (In the stacked layout on narrow screens the preview has no fixed height.)
                if (!window.matchMedia('(max-width: 1000px)').matches) {
                    svg.style.maxHeight = Math.max(160, container.clientHeight - 80) + 'px';
                }
            }
            else if (me.zoom === 'actual') svg.style.width = (label.width / me.satoPrinter.dotsPerMm) + 'mm';
            else svg.style.width = (label.width * parseFloat(me.zoom)) + 'px';
        });
    };

    // Shows the format of the command the cursor is in.
    me.updateHint = function() {
        var hint = me.el.hint;
        var caret = me.el.display.selectionStart;
        var current = null;
        for (var i = 0; i < me.tokens.length; i++) {
            var t = me.tokens[i];
            if (t.start >= caret) break;
            if (t.command || t.bad) current = t;
        }
        if (current === me.hintToken && hint.innerHTML) return;
        me.hintToken = current;
        if (!current) {
            hint.innerHTML = 'Choose a command from <b>Insert a command&hellip;</b>, or put the cursor on a command to see its format here.';
            return;
        }
        if (current.bad) {
            hint.innerHTML = '<span class="hint-title"><code>' + esc(me.notation(current.name)) + '</code></span> is not a CL4NX command. Check the spelling, or look it up in the <a href="' + REFERENCE_PDF + '" target="_blank" rel="noopener">programming reference</a>.';
            return;
        }
        var c = current.command;
        var help = me.help[c.number] || {};
        var html = '<div class="hint-title"><code>' + esc(me.notation(c.command)) + '</code> ' + esc(c.description)
            + ' <span class="hint-section">&middot; section ' + esc(c.number) + ', <a href="' + REFERENCE_PDF + '#page=' + (c.page + PDF_PAGE_OFFSET)
            + '" target="_blank" rel="noopener">page ' + c.page + '</a></span></div>';
        if (help.f) html += '<div>' + esc(help.f) + '</div>';
        if (help.format) {
            var format = me.mode() === 'non-standard' ? me.toNonStandard(help.format) : help.format;
            html += '<div class="hint-format">' + esc(format) + '</div>';
        }
        if (help.params && help.params.length) {
            html += '<ul class="hint-params">' + help.params.map(function(p) {
                var split = p.indexOf(': ');
                return '<li><b>' + esc(p.slice(0, split)) + '</b> ' + esc(p.slice(split + 2)) + '</li>';
            }).join('') + '</ul>';
        }
        hint.innerHTML = html;
    };

    // ------------------------------------------------------------ saved state

    me.save = function() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: me.code(), mode: me.mode(), zoom: me.zoom }));
        } catch (e) { /* storage may be unavailable */ }
    };

    me.restore = function() {
        var saved = null;
        try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { saved = null; }
        if (saved && typeof saved.code === 'string') {
            me.setMode(saved.mode === 'standard' ? 'standard' : 'non-standard', false);
            me.setCode(saved.code);
            if (saved.zoom) me.setZoom(saved.zoom);
        } else {
            me.setCode(me.exampleCode('Hello World'));
        }
    };

    me.setZoom = function(zoom) {
        var radio = document.querySelector('input[name=zoom][value="' + zoom + '"]');
        if (!radio) return;
        radio.checked = true;
        me.zoom = zoom;
    };

    // ------------------------------------------------------------ events

    me.addEventListeners = function() {
        var display = me.el.display;
        display.addEventListener('input', me.onCodeInput);
        display.addEventListener('scroll', me.syncScroll);
        display.addEventListener('keyup', me.updateHint);
        display.addEventListener('click', me.updateHint);
        document.addEventListener('selectionchange', function() {
            if (document.activeElement === display) me.updateHint();
        });
        document.addEventListener('change', me.onChange);
        window.addEventListener('resize', function() {
            clearTimeout(me.resizeTimer);
            me.resizeTimer = setTimeout(me.applyZoom, 100);
        });
        document.addEventListener('click', me.onClick);
    };

    me.onChange = function(e) {
        var target = e.target;
        if (target.name === 'mode') {
            var previous = { code: me.code(), mode: me.mode() };
            me.setMode(target.value, true);
            me.refreshAll();
            if (previous.code !== me.code()) {
                me.toast('Converted the code to ' + MODE_NAMES[target.value] + ' notation.', 'Undo', function() {
                    me.setMode(previous.mode, false);
                    me.setCode(previous.code);
                    me.refreshAll();
                });
            }
        } else if (target.name === 'zoom') {
            me.zoom = target.value;
            me.applyZoom();
            me.save();
        } else if (target.classList.contains('examples')) {
            if (target.value) me.loadExample(target.value);
            target.value = '';
        } else if (target.classList.contains('commands')) {
            if (target.value) me.insertCommand(target.value);
            target.value = '';
        } else if (target === me.el.fileInput) {
            if (target.files && target.files[0]) me.openFile(target.files[0]);
            target.value = '';
        }
    };

    me.onClick = function(e) {
        var button = e.target.closest('button');
        if (!button) return;
        if (button.classList.contains('initialize')) {
            me.replaceCode('', null, 'Cleared the editor.');
        } else if (button.classList.contains('copy')) {
            me.copyCode();
        } else if (button.classList.contains('download')) {
            me.downloadCode();
        } else if (button.classList.contains('open')) {
            me.el.fileInput.click();
        } else if (button.classList.contains('save')) {
            me.saveLabel(parseInt(button.dataset.index, 10), button.dataset.save);
        } else if (button.classList.contains('toast-action')) {
            var action = me.toastAction;
            me.hideToast();
            if (action) action();
        } else if (button.dataset.problem !== undefined) {
            var problem = me.problemList[parseInt(button.dataset.problem, 10)];
            if (!problem) return;
            if (button.classList.contains('fix') && problem.action) problem.action();
            else if (problem.start !== undefined) me.goTo(problem.start, problem.end);
        }
    };

    me.init();
}
var satoLabelPrinterEmulator = new SatoLabelPrinterEmulator();
