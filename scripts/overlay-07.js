/* =====================================================================
   Layout 07 — Price List
   Product cards (photo, name, price) that loop as a carousel.
   Product photos can be uploaded from the user's computer.

   The animation is pure CSS: the HTML only changes when settings change,
   so the carousel keeps moving smoothly between renders.
   ===================================================================== */

(function () {

    var SAMPLE = 'images/products/';

    function keyframesSlide(name, n, v, hold, move) {
        // n real items, v visible; v clones of the first items are appended so the loop is seamless
        var total = n * (hold + move), w = 100 / (n + v), lines = [];
        for (var i = 0; i < n; i++) {
            var a = (i * (hold + move)) / total * 100, b = (i * (hold + move) + hold) / total * 100;
            lines.push(a.toFixed(3) + '%,' + b.toFixed(3) + '%{transform:translateX(' + (-i * w).toFixed(4) + '%)}');
        }
        lines.push('100%{transform:translateX(' + (-n * w).toFixed(4) + '%)}');
        return '@keyframes ' + name + '{' + lines.join('') + '}';
    }

    function keyframesFade(name, pages, hold, move) {
        var total = pages * (hold + move), p = function (s) { return (s / total * 100).toFixed(3) + '%'; };
        return '@keyframes ' + name + '{0%,' + p(hold) + '{opacity:1;transform:none}' +
            p(hold + move) + ',' + p(total - move) + '{opacity:0;transform:translateY(.4em)}100%{opacity:1;transform:none}}';
    }

    Data.overlays.push({
        id: 'price-list',
        name: 'Price list',
        icon: '$',
        description: 'Product photos, names and prices in a looping carousel.',

        defaults: {
            heading: "Today's Menu",
            subheading: 'Order at the counter',
            currency: '$',
            perView: '3',
            seconds: 4,
            motion: 'slide',
            card: 'light',
            fit: 'cover',
            products: [
                { image: SAMPLE + 'iced-latte.svg', name: 'Iced Vanilla Latte', price: '4.95', oldPrice: '', note: 'Espresso, oat milk, vanilla', badge: 'Popular' },
                { image: SAMPLE + 'croissant.svg', name: 'Butter Croissant', price: '3.50', oldPrice: '', note: 'Baked fresh every morning', badge: '' },
                { image: SAMPLE + 'berry-smoothie.svg', name: 'Berry Blast Smoothie', price: '6.25', oldPrice: '', note: 'Strawberry, blueberry, banana', badge: 'New' },
                { image: SAMPLE + 'avocado-toast.svg', name: 'Avocado Toast', price: '8.95', oldPrice: '', note: 'Sourdough, chili flakes, lime', badge: '' },
                { image: SAMPLE + 'blueberry-muffin.svg', name: 'Blueberry Muffin', price: '3.25', oldPrice: '4.25', note: 'Today only', badge: 'Sale' }
            ]
        },

        fields: [
            { key: 'heading', label: 'Heading', type: 'text', maxLength: 80 },
            { key: 'subheading', label: 'Subheading', type: 'text', maxLength: 120 },
            {
                key: 'products', label: 'Products', type: 'list', maxItems: 12,
                itemTitle: 'name', itemName: 'Product', addLabel: 'Add product',
                itemDefaults: { image: '', name: 'New product', price: '9.99', oldPrice: '', note: '', badge: '' },
                itemFields: [
                    { key: 'image', label: 'Photo', type: 'image' },
                    { key: 'name', label: 'Name', type: 'text', maxLength: 60 },
                    { key: 'price', label: 'Price', type: 'text', maxLength: 20, placeholder: '4.95', hint: 'Numbers get the currency symbol. You can also type text like “2 for $5”.' },
                    { key: 'oldPrice', label: 'Was (optional, shown crossed out)', type: 'text', maxLength: 20 },
                    { key: 'note', label: 'Short description', type: 'text', maxLength: 80 },
                    { key: 'badge', label: 'Badge (optional)', type: 'text', maxLength: 16, placeholder: 'New, Sale, Popular…' }
                ]
            },
            { key: 'currency', label: 'Currency symbol', type: 'text', maxLength: 4 },
            { key: 'perView', label: 'Products on screen at once', type: 'select', options: [['1', '1 (large)'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] },
            { key: 'seconds', label: 'Seconds per slide', type: 'range', min: 2, max: 15, step: 0.5, unit: ' s' },
            { key: 'motion', label: 'Transition', type: 'select', options: [['slide', 'Slide (one by one)'], ['fade', 'Fade (page by page)']] },
            { key: 'card', label: 'Card style', type: 'select', options: [['light', 'White cards'], ['dark', 'Dark cards'], ['glass', 'Frosted glass']] },
            { key: 'fit', label: 'Photo fit', type: 'select', options: [['cover', 'Fill (crop)'], ['contain', 'Fit whole photo']] }
        ],

        style: { position: 'center', scale: 1, weight: '700', animation: 'fade', shadow: 'soft', backdrop: 'none', inset: 4 },

        render: function (s, h) {
            var t = s.text;
            var items = (t.products || []).filter(function (p) { return p && (p.name || p.price || p.image); });
            var head = (t.heading ? '<div class="pl-heading" dir="auto">' + h.esc(t.heading) + '</div>' : '') +
                (t.subheading ? '<div class="pl-sub" dir="auto">' + h.esc(t.subheading) + '</div>' : '');
            if (!items.length) return '<div class="pl">' + head + '<div class="pl-empty">Add products in Text → Products</div></div>';

            var n = items.length, v = Math.min(+t.perView || 3, n);
            var hold = Math.max(1, +t.seconds || 4), move = Math.min(0.8, hold / 3);

            function card(p) {
                var src = h.img(p.image);
                return '<div class="pl-item"><div class="pl-card">' +
                    '<div class="pl-photo pl-' + h.esc(t.fit) + '">' +
                    (src ? '<img src="' + h.esc(src) + '" alt="" onerror="this.remove()">' : '<span class="pl-nophoto">No photo</span>') +
                    (p.badge ? '<span class="pl-badge" dir="auto">' + h.esc(p.badge) + '</span>' : '') + '</div>' +
                    '<div class="pl-body">' +
                    '<div class="pl-name" dir="auto">' + h.esc(p.name) + '</div>' +
                    (p.note ? '<div class="pl-note" dir="auto">' + h.esc(p.note) + '</div>' : '') +
                    '<div class="pl-prices"><span class="pl-price">' + h.esc(h.price(p.price, t.currency)) + '</span>' +
                    (p.oldPrice ? '<s class="pl-old">' + h.esc(h.price(p.oldPrice, t.currency)) + '</s>' : '') + '</div>' +
                    '</div></div></div>';
            }

            var css = '', track;
            var id = 'pl' + n + 'x' + v + 'h' + String(hold).replace('.', '_') + t.motion;

            if (n <= v) {
                // everything fits — no movement
                track = '<div class="pl-track pl-static" style="--v:' + v + '">' + items.map(card).join('') + '</div>';
            } else if (t.motion === 'fade') {
                var pages = Math.ceil(n / v), total = pages * (hold + move), html = '';
                css = keyframesFade(id, pages, hold, move);
                for (var pg = 0; pg < pages; pg++) {
                    var slice = items.slice(pg * v, pg * v + v);
                    while (slice.length < v) slice.push(null);   // keep card widths equal on the last page
                    var delay = -((total - pg * (hold + move)) % total);
                    html += '<div class="pl-page" style="--v:' + v + ';animation:' + id + ' ' + total + 's ' + delay.toFixed(2) + 's infinite ease-in-out">' +
                        slice.map(function (p) { return p ? card(p) : '<div class="pl-item"></div>'; }).join('') + '</div>';
                }
                track = '<div class="pl-pages">' + html + '</div>';
            } else {
                var loop = items.concat(items.slice(0, v));
                css = keyframesSlide(id, n, v, hold, move);
                track = '<div class="pl-track" style="--v:' + v + ';width:' + ((n + v) / v * 100).toFixed(4) + '%;' +
                    'animation:' + id + ' ' + (n * (hold + move)).toFixed(2) + 's infinite cubic-bezier(.65,0,.35,1)">' +
                    loop.map(card).join('') + '</div>';
            }

            return (css ? '<style>' + css + '</style>' : '') +
                '<div class="pl pl-card-' + h.esc(t.card) + (v === 1 ? ' pl-single' : '') + '" style="--n:' + v + '">' + head +
                '<div class="pl-viewport">' + track + '</div></div>';
        },

        css: [
            '.ov-price-list .pl { width: calc(var(--uw, 9px) * 88); max-width: 100%; }',
            '.ov-price-list .pl-heading { font-size: 1.2em; line-height: 1.05; letter-spacing: -.025em; }',
            '.ov-price-list .pl-sub { margin-top: .3em; font-size: .5em; font-weight: 400; opacity: .88; }',
            '.ov-price-list .pl-viewport { margin-top: .6em; overflow: hidden; border-radius: .3em; }',
            '.ov-price-list .pl-track { display: flex; will-change: transform; }',
            '.ov-price-list .pl-static { width: 100%; justify-content: center; }',
            '.ov-price-list .pl-static .pl-item { flex: 0 0 calc(100% / var(--v)); max-width: 9em; }',
            '.ov-price-list .pl-track:not(.pl-static) .pl-item { flex: 1 1 0; min-width: 0; }',
            '.ov-price-list .pl-pages { display: grid; }',
            '.ov-price-list .pl-page { grid-area: 1 / 1; display: flex; }',
            '.ov-price-list .pl-page .pl-item { flex: 1 1 0; min-width: 0; }',
            '.ov-price-list .pl-item { padding: 0 .18em; box-sizing: border-box; }',
            '.ov-price-list .pl-card { height: 100%; display: flex; flex-direction: column; overflow: hidden; border-radius: .32em; text-align: start; text-shadow: none; font-size: calc(1em * (1.3 - var(--n) * .13)); }',
            '.ov-price-list .pl-card-light .pl-card { background: #fff; color: #111; box-shadow: 0 .15em .6em rgba(0,0,0,.25); }',
            '.ov-price-list .pl-card-dark .pl-card { background: rgba(14,14,16,.82); color: #fff; box-shadow: 0 .15em .6em rgba(0,0,0,.3); }',
            '.ov-price-list .pl-card-glass .pl-card { background: rgba(255,255,255,.14); color: #fff; border: 1px solid rgba(255,255,255,.28); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }',
            '.ov-price-list .pl-photo { position: relative; aspect-ratio: 3 / 2; background: rgba(127,127,127,.15); display: grid; place-items: center; }',
            '.ov-price-list .pl-single .pl-photo { aspect-ratio: 16 / 9; }',
            '.ov-price-list .pl-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }',
            '.ov-price-list .pl-contain img { object-fit: contain; padding: 4%; box-sizing: border-box; }',
            '.ov-price-list .pl-nophoto { font-size: .3em; opacity: .5; }',
            '.ov-price-list .pl-badge { position: absolute; top: .45em; inset-inline-start: .45em; padding: .3em .7em; border-radius: 2em; background: var(--ov-accent); color: #fff; font-size: .36em; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }',
            '.ov-price-list .pl-body { padding: .45em .55em .55em; display: flex; flex-direction: column; gap: .12em; flex: 1; }',
            '.ov-price-list .pl-name { font-size: .64em; font-weight: 700; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
            '.ov-price-list .pl-note { font-size: .4em; font-weight: 400; opacity: .65; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
            '.ov-price-list .pl-prices { margin-top: auto; padding-top: .2em; display: flex; align-items: baseline; gap: .35em; }',
            '.ov-price-list .pl-price { font-size: .92em; font-weight: 800; letter-spacing: -.02em; color: var(--ov-accent); }',
            '.ov-price-list .pl-old { font-size: .46em; font-weight: 500; opacity: .5; }',
            '.ov-price-list .pl-empty { margin-top: .8em; font-size: .5em; opacity: .7; }',
            '@media (prefers-reduced-motion: reduce) { .ov-price-list .pl-track, .ov-price-list .pl-page { animation-duration: 0s !important; } }'
        ].join('\n')
    });

})();
