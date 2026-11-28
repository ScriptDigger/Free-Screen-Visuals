/* =====================================================================
   Layout 03 — Title (lower third)
   Broadcast-style title with kicker, name and subtitle.
   ===================================================================== */

Data.overlays.push({
    id: 'title',
    name: 'Title',
    icon: '▁',
    description: 'Lower-third title with an accent bar.',

    defaults: {
        kicker: 'Now playing',
        title: 'Free Screen Visuals',
        subtitle: 'Ambient background · Live',
        bar: true
    },

    fields: [
        { key: 'kicker', label: 'Kicker (small, above)', type: 'text', maxLength: 80 },
        { key: 'title', label: 'Title', type: 'text', maxLength: 140 },
        { key: 'subtitle', label: 'Subtitle', type: 'text', maxLength: 180 },
        { key: 'bar', label: 'Accent bar', type: 'toggle' }
    ],

    style: { position: 'bottom-left', scale: 0.9, weight: '700', animation: 'rise', backdrop: 'none', inset: 5 },

    render: function (s, h) {
        var t = s.text;
        return '<div class="tt' + (t.bar ? ' tt-bar' : '') + '">' +
            (t.kicker ? '<div class="tt-kicker" dir="auto">' + h.esc(t.kicker) + '</div>' : '') +
            (t.title ? '<div class="tt-title" dir="auto">' + h.esc(t.title) + '</div>' : '') +
            (t.subtitle ? '<div class="tt-sub" dir="auto">' + h.esc(t.subtitle) + '</div>' : '') +
            '</div>';
    },

    css: [
        '.ov-title .tt { display: inline-block; }',
        '.ov-title .tt-bar { border-inline-start: .14em solid var(--ov-accent); padding-inline-start: .55em; }',
        '.ov-title .tt-kicker { display: inline-block; font-size: .4em; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; padding: .35em .7em; margin-bottom: .55em; border-radius: .3em; background: var(--ov-accent); color: #fff; text-shadow: none; }',
        '.ov-title .tt-title { font-size: 1.55em; line-height: 1.05; letter-spacing: -.02em; }',
        '.ov-title .tt-sub { margin-top: .35em; font-size: .62em; font-weight: 400; opacity: .88; }'
    ].join('\n')
});
