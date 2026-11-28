/* =====================================================================
   Layout 02 — Center text
   One large headline with an optional eyebrow and supporting line.
   ===================================================================== */

Data.overlays.push({
    id: 'center-text',
    name: 'Center text',
    icon: 'Aa',
    description: 'A big headline in the middle of the screen.',

    defaults: {
        eyebrow: 'Welcome',
        headline: 'Take a deep breath',
        subline: 'The session will begin shortly',
        underline: true
    },

    fields: [
        { key: 'eyebrow', label: 'Small label (above)', type: 'text', maxLength: 80 },
        { key: 'headline', label: 'Headline', type: 'textarea', rows: 2, maxLength: 240 },
        { key: 'subline', label: 'Supporting line', type: 'textarea', rows: 2, maxLength: 300 },
        { key: 'underline', label: 'Accent line', type: 'toggle' }
    ],

    style: { position: 'center', scale: 1, weight: '700', animation: 'rise' },

    render: function (s, h) {
        var t = s.text;
        return (t.eyebrow ? '<div class="ct-eyebrow" dir="auto">' + h.esc(t.eyebrow) + '</div>' : '') +
            (t.headline ? '<div class="ct-headline" dir="auto">' + h.text(t.headline) + '</div>' : '') +
            (t.underline ? '<div class="ct-line"></div>' : '') +
            (t.subline ? '<div class="ct-sub" dir="auto">' + h.text(t.subline) + '</div>' : '');
    },

    css: [
        '.ov-center-text .ct-eyebrow { font-size: .42em; font-weight: 600; letter-spacing: .22em; text-transform: uppercase; color: var(--ov-accent); margin-bottom: .8em; }',
        '.ov-center-text .ct-headline { font-size: 2.4em; line-height: 1.04; letter-spacing: -.025em; text-wrap: balance; }',
        '.ov-center-text .ct-line { width: 2.2em; height: .09em; margin: .55em 0; border-radius: 1em; background: var(--ov-accent); display: inline-block; }',
        '.ov-center-text .ct-sub { font-size: .7em; font-weight: 400; line-height: 1.4; opacity: .9; text-wrap: balance; }',
        '.ov-center-text .ct-line + .ct-sub, .ov-center-text .ct-headline + .ct-sub { margin-top: .5em; }'
    ].join('\n')
});
