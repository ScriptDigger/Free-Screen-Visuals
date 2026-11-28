/* =====================================================================
   Layout 05 — Clock
   Large live clock with date and an optional caption.
   ===================================================================== */

Data.overlays.push({
    id: 'clock',
    name: 'Clock',
    icon: '◷',
    description: 'Large live clock with date.',
    live: true,

    defaults: {
        format: '12',
        seconds: false,
        showDate: true,
        caption: ''
    },

    fields: [
        { key: 'format', label: 'Format', type: 'select', options: [['12', '12-hour (3:45 PM)'], ['24', '24-hour (15:45)']] },
        { key: 'seconds', label: 'Show seconds', type: 'toggle' },
        { key: 'showDate', label: 'Show date', type: 'toggle' },
        { key: 'caption', label: 'Caption', type: 'text', maxLength: 140, placeholder: 'e.g. Front desk · Open until 6 PM' }
    ],

    style: { position: 'center', scale: 1, weight: '300', font: 'grotesk', animation: 'fade' },

    render: function (s, h) {
        var t = s.text;
        var time = h.time(s.now, { seconds: t.seconds, hour12: t.format === '12' });
        return '<div class="ck-time">' + h.esc(time) + '</div>' +
            (t.showDate ? '<div class="ck-date">' + h.esc(h.date(s.now, 'full')) + '</div>' : '') +
            (t.caption ? '<div class="ck-caption" dir="auto">' + h.esc(t.caption) + '</div>' : '');
    },

    css: [
        '.ov-clock .ck-time { font-size: 4em; line-height: 1; letter-spacing: -.04em; font-variant-numeric: tabular-nums; white-space: nowrap; }',
        '.ov-clock .ck-date { margin-top: .4em; font-size: .75em; font-weight: 400; opacity: .9; }',
        '.ov-clock .ck-caption { margin-top: .9em; display: inline-block; padding: .3em .8em; border-radius: 2em; font-size: .5em; font-weight: 500; letter-spacing: .06em; background: var(--ov-accent); color: #fff; text-shadow: none; }'
    ].join('\n')
});
