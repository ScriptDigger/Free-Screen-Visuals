/* =====================================================================
   Layout 04 — Info panel
   Side card with clock, date and a list of details.
   ===================================================================== */

Data.overlays.push({
    id: 'info',
    name: 'Info panel',
    icon: '☰',
    description: 'Side card with time, date and details.',
    live: true,

    defaults: {
        heading: 'Today',
        items: 'Topic: Deep work session\nBreak: Every 50 minutes\nWi-Fi: Guest-Network',
        footer: '',
        showClock: true,
        showDate: true
    },

    fields: [
        { key: 'heading', label: 'Heading', type: 'text', maxLength: 80 },
        { key: 'items', label: 'Details (one per line)', type: 'textarea', rows: 5, maxLength: 800, hint: 'Use "Label: value" to show a label and a value.' },
        { key: 'footer', label: 'Footer note', type: 'text', maxLength: 140 },
        { key: 'showClock', label: 'Show clock', type: 'toggle' },
        { key: 'showDate', label: 'Show date', type: 'toggle' }
    ],

    style: { position: 'middle-right', scale: 0.62, weight: '500', backdrop: 'glass', animation: 'fade', shadow: 'none', inset: 5 },

    render: function (s, h) {
        var t = s.text;
        var rows = h.lines(t.items).map(function (line) {
            var i = line.search(/[:：]/);
            if (i > 0) {
                return '<li><span class="in-k" dir="auto">' + h.esc(line.slice(0, i).trim()) + '</span>' +
                    '<span class="in-v" dir="auto">' + h.esc(line.slice(i + 1).trim()) + '</span></li>';
            }
            return '<li><span class="in-v" dir="auto">' + h.esc(line) + '</span></li>';
        }).join('');

        return '<div class="in">' +
            (t.showClock ? '<div class="in-clock">' + h.esc(h.time(s.now)) + '</div>' : '') +
            (t.showDate ? '<div class="in-date">' + h.esc(h.date(s.now, 'full')) + '</div>' : '') +
            (t.heading ? '<div class="in-heading" dir="auto">' + h.esc(t.heading) + '</div>' : '') +
            (rows ? '<ul class="in-list">' + rows + '</ul>' : '') +
            (t.footer ? '<div class="in-foot" dir="auto">' + h.esc(t.footer) + '</div>' : '') +
            '</div>';
    },

    css: [
        '.ov-info .in { width: 15em; max-width: 100%; text-align: start; }',
        '.ov-info .in-clock { font-size: 2.6em; font-weight: 700; line-height: 1; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }',
        '.ov-info .in-date { margin-top: .35em; font-size: .8em; opacity: .8; }',
        '.ov-info .in-heading { margin-top: 1em; padding-top: .8em; border-top: 1px solid rgba(255,255,255,.25); font-size: .7em; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--ov-accent); }',
        '.ov-info .in-list { list-style: none; margin: .5em 0 0; padding: 0; }',
        '.ov-info .in-list li { display: flex; flex-direction: column; gap: .1em; padding: .45em 0; border-bottom: 1px solid rgba(255,255,255,.12); }',
        '.ov-info .in-list li:last-child { border-bottom: 0; }',
        '.ov-info .in-k { font-size: .72em; opacity: .7; font-weight: 400; }',
        '.ov-info .in-v { font-size: .95em; }',
        '.ov-info .in-foot { margin-top: .8em; font-size: .72em; opacity: .7; font-weight: 400; }'
    ].join('\n')
});
