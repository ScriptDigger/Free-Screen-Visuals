/* =====================================================================
   Layout 06 — Logo
   Image logo with title and tagline. Shows a placeholder until a logo
   image is set (or when the image can't be loaded).
   Tip: put your file in the images/ folder and use "images/my-logo.png".
   ===================================================================== */

Data.overlays.push({
    id: 'logo',
    name: 'Logo',
    icon: '◩',
    description: 'Your logo image with a title and tagline.',

    defaults: {
        image: '',
        title: 'Your Brand',
        tagline: 'Tagline goes here',
        arrangement: 'stack',
        size: 6,
        shape: 'rounded',
        plate: false
    },

    fields: [
        { key: 'image', label: 'Logo image URL', type: 'text', maxLength: 500, placeholder: 'images/logo.png or https://…', hint: 'Leave empty to show the placeholder. PNG with transparency or SVG works best.' },
        { key: 'title', label: 'Title', type: 'text', maxLength: 120 },
        { key: 'tagline', label: 'Tagline', type: 'text', maxLength: 160 },
        { key: 'arrangement', label: 'Arrangement', type: 'select', options: [['stack', 'Logo above text'], ['row', 'Logo beside text'], ['only', 'Logo only']] },
        { key: 'size', label: 'Logo size', type: 'range', min: 2, max: 16, step: 0.5, unit: '×' },
        { key: 'shape', label: 'Logo shape', type: 'select', options: [['none', 'Original'], ['rounded', 'Rounded'], ['circle', 'Circle']] },
        { key: 'plate', label: 'White plate behind logo', type: 'toggle' }
    ],

    style: { position: 'center', scale: 1, weight: '700', animation: 'zoom' },

    render: function (s, h) {
        var t = s.text;
        var src = String(t.image || '').trim();
        // allow only http(s), relative paths and data:image URLs
        var safe = src && !/^\s*javascript:/i.test(src) && (/^(https?:|data:image\/)/i.test(src) || !/^[a-z][a-z0-9+.-]*:/i.test(src));

        var placeholder =
            '<span class="lg-ph"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/>' +
            '<circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L6 21"/></svg><span>LOGO</span></span>';

        var logo = '<div class="lg-mark lg-' + h.esc(t.shape) + (t.plate ? ' lg-plate' : '') + (safe ? '' : ' lg-missing') +
            '" style="--lg-size:' + (+t.size || 6) + 'em">' +
            (safe ? '<img src="' + h.esc(src) + '" alt="' + h.esc(t.title || 'Logo') + '" onerror="this.parentNode.classList.add(\'lg-missing\')">' : '') +
            placeholder + '</div>';

        var text = t.arrangement === 'only' ? '' :
            '<div class="lg-text">' +
            (t.title ? '<div class="lg-title" dir="auto">' + h.esc(t.title) + '</div>' : '') +
            (t.tagline ? '<div class="lg-tag" dir="auto">' + h.esc(t.tagline) + '</div>' : '') +
            '</div>';

        return '<div class="lg lg-' + h.esc(t.arrangement) + '">' + logo + text + '</div>';
    },

    css: [
        '.ov-logo .lg { display: inline-flex; flex-direction: column; align-items: center; gap: .6em; }',
        '.fsv-overlay[class*="-left"] .ov-logo .lg-stack { align-items: flex-start; }',
        '.fsv-overlay[class*="-right"] .ov-logo .lg-stack { align-items: flex-end; }',
        '.ov-logo .lg-row { flex-direction: row; gap: .7em; text-align: start; }',
        '.ov-logo .lg-mark { position: relative; display: grid; place-items: center; width: var(--lg-size); height: var(--lg-size); font-size: .5em; flex: none; }',
        '.ov-logo .lg-mark img { max-width: 100%; max-height: 100%; object-fit: contain; filter: drop-shadow(0 .1em .4em rgba(0,0,0,.35)); }',
        '.ov-logo .lg-rounded img { border-radius: 18%; }',
        '.ov-logo .lg-circle img { border-radius: 50%; width: 100%; height: 100%; object-fit: cover; }',
        '.ov-logo .lg-plate { padding: 12%; background: #fff; border-radius: 22%; box-shadow: 0 .2em 1em rgba(0,0,0,.25); }',
        '.ov-logo .lg-plate.lg-circle { border-radius: 50%; }',
        '.ov-logo .lg-plate img { filter: none; }',
        '.ov-logo .lg-ph { display: none; }',
        '.ov-logo .lg-missing img { display: none; }',
        '.ov-logo .lg-missing .lg-ph { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .3em;',
        '  border: .12em dashed rgba(255,255,255,.75); border-radius: 18%; background: rgba(255,255,255,.12); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);',
        '  color: rgba(255,255,255,.9); font-size: calc(var(--lg-size) * .14); font-weight: 700; letter-spacing: .2em; text-shadow: none; }',
        '.ov-logo .lg-missing.lg-circle .lg-ph { border-radius: 50%; }',
        '.ov-logo .lg-missing.lg-plate { background: transparent; box-shadow: none; }',
        '.ov-logo .lg-ph svg { width: 34%; height: 34%; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }',
        '.ov-logo .lg-title { font-size: 1.5em; line-height: 1.05; letter-spacing: -.02em; }',
        '.ov-logo .lg-tag { margin-top: .3em; font-size: .62em; font-weight: 400; opacity: .88; }'
    ].join('\n')
});
