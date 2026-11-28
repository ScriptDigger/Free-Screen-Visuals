/* =====================================================================
   Free-Screen-Visuals — Core (view.js)
   ---------------------------------------------------------------------
   Builds the page, the hover toolbar and the settings panels, plays the
   selected YouTube video, renders the active overlay layout and keeps
   every user choice in cookies.

   The core never needs editing to add content:
     • videos  → scripts/embeded-links.js   (Data.embeded_links)
     • layouts → scripts/overlay-XX.js      (Data.overlays)
   See README.md for the layout contract.
   ===================================================================== */

(function () {
    'use strict';

    /* -----------------------------------------------------------------
       1. Constants & schemas
       ----------------------------------------------------------------- */

    var STATE_VERSION = 1;
    var COOKIE_NAME = 'fsv';
    var COOKIE_DAYS = 365;
    var COOKIE_CHUNK = 3000;      // characters per cookie (limit is ~4096)
    var COOKIE_MAX_CHUNKS = 15;
    var HIDE_DELAY = 350;         // ms before the toolbar hides on mouse leave
    var IDLE_DELAY = 2500;        // ms without mouse movement before the toolbar hides
    var IS_FILE = location.protocol === 'file:';
    var MAX_CUSTOM_VIDEOS = 6;

    var FONTS = {
        inter:     { label: 'Inter',            css: "'Inter', 'Vazirmatn', system-ui, sans-serif" },
        vazirmatn: { label: 'Vazirmatn (Arabic script)', css: "'Vazirmatn', 'Inter', system-ui, sans-serif" },
        grotesk:   { label: 'Space Grotesk',    css: "'Space Grotesk', 'Vazirmatn', system-ui, sans-serif" },
        playfair:  { label: 'Playfair Display', css: "'Playfair Display', 'Vazirmatn', Georgia, serif" },
        bebas:     { label: 'Bebas Neue',       css: "'Bebas Neue', 'Vazirmatn', Impact, sans-serif" },
        mono:      { label: 'JetBrains Mono',   css: "'JetBrains Mono', 'Vazirmatn', ui-monospace, monospace" },
        system:    { label: 'System UI',        css: "system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif" }
    };
    var GOOGLE_FONTS_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900' +
        '&family=Vazirmatn:wght@300;400;500;700;800;900&family=Space+Grotesk:wght@400;500;700' +
        '&family=Playfair+Display:wght@400;700;900&family=Bebas+Neue&family=JetBrains+Mono:wght@400;700&display=swap';

    function optionsOf(map) {
        return Object.keys(map).map(function (k) { return [k, map[k].label]; });
    }

    /* Style controls — values are stored per layout. */
    var STYLE_FIELDS = [
        { key: 'font', label: 'Font', type: 'select', options: optionsOf(FONTS) },
        { key: 'weight', label: 'Weight', type: 'select', options: [['300', 'Light'], ['400', 'Regular'], ['500', 'Medium'], ['700', 'Bold'], ['900', 'Black']] },
        { key: 'scale', label: 'Text size', type: 'range', min: 0.4, max: 3, step: 0.05, unit: '×' },
        { key: 'color', label: 'Text color', type: 'color' },
        { key: 'accent', label: 'Accent color', type: 'color' },
        { key: 'shadow', label: 'Shadow', type: 'select', options: [['none', 'None'], ['soft', 'Soft'], ['strong', 'Strong'], ['glow', 'Glow'], ['outline', 'Outline']] },
        { key: 'backdrop', label: 'Backdrop', type: 'select', options: [['none', 'None'], ['glass', 'Frosted glass'], ['dark', 'Dark card'], ['light', 'Light card']] },
        { key: 'position', label: 'Position', type: 'position' },
        { key: 'inset', label: 'Edge spacing', type: 'range', min: 0, max: 20, step: 0.5, unit: '%' },
        { key: 'animation', label: 'Animation', type: 'select', options: [['none', 'None'], ['fade', 'Fade in'], ['rise', 'Rise'], ['zoom', 'Zoom'], ['pulse', 'Pulse'], ['float', 'Float']] }
    ];
    var STYLE_DEFAULTS = {
        font: 'inter', weight: '700', scale: 1, color: '#ffffff', accent: '#10a37f',
        shadow: 'soft', backdrop: 'none', position: 'center', inset: 6, animation: 'fade'
    };

    /* Display controls — global. */
    var DISPLAY_FIELDS = [
        { key: 'width', label: 'Player width', type: 'range', min: 30, max: 100, step: 1, unit: '%' },
        { key: 'ratio', label: 'Aspect ratio', type: 'select', options: [['16:9', '16 : 9'], ['21:9', '21 : 9 (cinema)'], ['4:3', '4 : 3'], ['1:1', '1 : 1'], ['9:16', '9 : 16 (portrait)'], ['fill', 'Fill window']] },
        { key: 'fit', label: 'Video fit', type: 'select', options: [['contain', 'Contain — keep YouTube controls'], ['cover', 'Cover — crop, no controls']] },
        { key: 'dim', label: 'Darken video', type: 'range', min: 0, max: 0.85, step: 0.05, unit: '' },
        { key: 'muted', label: 'Start muted (needed for autoplay)', type: 'toggle' },
        { key: 'controls', label: 'Show YouTube controls', type: 'toggle' }
    ];
    var DISPLAY_DEFAULTS = { width: 86, ratio: '16:9', fit: 'contain', dim: 0.15, muted: true, controls: true, locale: 'auto' };

    var LOCALE_FIELD = {
        key: 'locale', label: 'Numbers & dates', type: 'select',
        options: [['auto', 'Browser default'], ['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['es-US', 'Spanish (US)'], ['fr-CA', 'French (Canada)'], ['de-DE', 'German'], ['fa-IR', 'Persian'], ['ar-EG', 'Arabic']]
    };

    var RATIOS = { '16:9': 16 / 9, '21:9': 21 / 9, '4:3': 4 / 3, '1:1': 1, '9:16': 9 / 16 };

    var ICONS = {
        channel: '<path d="M22 8.6a3 3 0 0 0-2.1-2.1C18 6 12 6 12 6s-6 0-7.9.5A3 3 0 0 0 2 8.6 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.4a3 3 0 0 0 2.1 2.1C6 18 12 18 12 18s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-3.4 31 31 0 0 0-.4-3.4Z"/><path d="m10 15 5-3-5-3z"/>',
        layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
        text: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
        style: '<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-2a2 2 0 0 0-1.5 3.3A1.6 1.6 0 0 1 12 22Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/>',
        background: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
        file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 18v-6M9 15l3 3 3-3"/>',
        fullscreen: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
        close: '<path d="M18 6 6 18M6 6l12 12"/>',
        more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
        trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
        upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
        edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>'
    };

    function icon(name) {
        return '<svg class="fsv-icon" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>';
    }

    /* -----------------------------------------------------------------
       2. Small utilities
       ----------------------------------------------------------------- */

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

    function clone(v) { return JSON.parse(JSON.stringify(v)); }

    function debounce(fn, ms) {
        var t;
        return function () { clearTimeout(t); t = setTimeout(fn, ms); };
    }

    function el(tag, className, html) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (html != null) node.innerHTML = html;
        return node;
    }

    /** Extracts an 11-character YouTube ID from an ID or any YouTube URL. */
    function parseYouTube(input) {
        if (!input) return null;
        var s = String(input).trim();
        if (/^[\w-]{11}$/.test(s)) return { id: s, start: 0 };
        var url;
        try { url = new URL(s.indexOf('://') === -1 ? 'https://' + s : s); } catch (e) { return null; }
        var host = url.hostname.replace(/^www\.|^m\./, '');
        var id = null;
        if (host === 'youtu.be') id = url.pathname.slice(1, 12);
        else if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
            id = url.searchParams.get('v');
            if (!id) {
                var m = url.pathname.match(/\/(?:embed|live|shorts|v)\/([\w-]{11})/);
                if (m) id = m[1];
            }
        }
        if (!id || !/^[\w-]{11}$/.test(id)) return null;
        var t = url.searchParams.get('t') || url.searchParams.get('start') || '0';
        var start = 0, tm = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
        if (tm) start = (+tm[1] || 0) * 3600 + (+tm[2] || 0) * 60 + (+tm[3] || 0);
        return { id: id, start: start };
    }

    /* -----------------------------------------------------------------
       3. Persistence — chunked cookies (localStorage only as fallback
          when the browser refuses cookies, e.g. pages opened via file://)
       ----------------------------------------------------------------- */

    var Store = {
        _readCookie: function (name) {
            var parts = document.cookie ? document.cookie.split('; ') : [];
            for (var i = 0; i < parts.length; i++) {
                var eq = parts[i].indexOf('=');
                if (parts[i].slice(0, eq) === name) return parts[i].slice(eq + 1);
            }
            return null;
        },
        _writeCookie: function (name, value, maxAge) {
            var secure = location.protocol === 'https:' ? '; Secure' : '';
            document.cookie = name + '=' + value + '; max-age=' + maxAge + '; path=/; SameSite=Lax' + secure;
        },
        load: function () {
            var raw = null;
            try {
                var count = parseInt(this._readCookie(COOKIE_NAME + '_n'), 10);
                if (count > 0 && count <= COOKIE_MAX_CHUNKS) {
                    var joined = '';
                    for (var i = 0; i < count; i++) {
                        var part = this._readCookie(COOKIE_NAME + '_' + i);
                        if (part == null) { joined = null; break; }
                        joined += part;
                    }
                    if (joined) raw = decodeURIComponent(joined);
                }
            } catch (e) { raw = null; }
            if (!raw) {
                try { raw = localStorage.getItem(COOKIE_NAME); } catch (e) { raw = null; }
            }
            if (!raw) return null;
            try { return JSON.parse(raw); } catch (e) { return null; }
        },
        save: function (data) {
            var json = JSON.stringify(data);
            var encoded = encodeURIComponent(json);
            var chunks = [];
            for (var i = 0; i < encoded.length; i += COOKIE_CHUNK) {
                // never split a %XX escape sequence
                var end = Math.min(i + COOKIE_CHUNK, encoded.length);
                while (end < encoded.length && encoded.lastIndexOf('%', end - 1) >= end - 2) end--;
                chunks.push(encoded.slice(i, end));
                i = end - COOKIE_CHUNK;
            }
            var ok = false;
            if (chunks.length <= COOKIE_MAX_CHUNKS) {
                try {
                    var maxAge = COOKIE_DAYS * 86400;
                    var previous = parseInt(this._readCookie(COOKIE_NAME + '_n'), 10) || 0;
                    for (var c = 0; c < chunks.length; c++) this._writeCookie(COOKIE_NAME + '_' + c, chunks[c], maxAge);
                    for (var d = chunks.length; d < previous; d++) this._writeCookie(COOKIE_NAME + '_' + d, '', 0);
                    this._writeCookie(COOKIE_NAME + '_n', String(chunks.length), maxAge);
                    ok = this._readCookie(COOKIE_NAME + '_n') === String(chunks.length);
                } catch (e) { ok = false; }
            }
            try {
                if (ok) localStorage.removeItem(COOKIE_NAME);
                else localStorage.setItem(COOKIE_NAME, json);
            } catch (e) { /* storage unavailable — settings last for this visit only */ }
            return ok;
        },
        clear: function () {
            var count = parseInt(this._readCookie(COOKIE_NAME + '_n'), 10) || 0;
            for (var i = 0; i < Math.max(count, COOKIE_MAX_CHUNKS); i++) this._writeCookie(COOKIE_NAME + '_' + i, '', 0);
            this._writeCookie(COOKIE_NAME + '_n', '', 0);
            try { localStorage.removeItem(COOKIE_NAME); } catch (e) { }
        }
    };

    /* -----------------------------------------------------------------
       3b. Image store — pictures uploaded from the user's computer
           Cookies are far too small for images, so uploaded files are
           resized, kept in the browser's IndexedDB, and settings only
           store a short reference such as "idb:k3f9a2".
       ----------------------------------------------------------------- */

    var ImageStore = (function () {
        var DB_NAME = 'fsv-images', STORE = 'images';
        var dbPromise = null, urls = {}, loading = {}, listeners = [];

        function open() {
            if (!dbPromise) {
                dbPromise = new Promise(function (resolve, reject) {
                    if (!window.indexedDB) { reject(new Error('IndexedDB is not available')); return; }
                    var req = indexedDB.open(DB_NAME, 1);
                    req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
                    req.onsuccess = function () { resolve(req.result); };
                    req.onerror = function () { reject(req.error); };
                });
            }
            return dbPromise;
        }

        function run(mode, work) {
            return open().then(function (db) {
                return new Promise(function (resolve, reject) {
                    var tx = db.transaction(STORE, mode), req = work(tx.objectStore(STORE));
                    tx.oncomplete = function () { resolve(req ? req.result : undefined); };
                    tx.onerror = tx.onabort = function () { reject(tx.error); };
                });
            });
        }

        /** Shrinks big photos (longest side 1600px) so storage stays small. Keeps SVG/GIF as-is. */
        function prepare(file) {
            if (!file || !/^image\//.test(file.type)) return Promise.reject(new Error('Please choose an image file.'));
            if (file.size > 25 * 1024 * 1024) return Promise.reject(new Error('That image is larger than 25 MB.'));
            if (/svg|gif/.test(file.type)) return Promise.resolve(file);
            return new Promise(function (resolve, reject) {
                var src = URL.createObjectURL(file), img = new Image();
                img.onload = function () {
                    var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
                    var canvas = document.createElement('canvas');
                    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
                    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                    URL.revokeObjectURL(src);
                    canvas.toBlob(function (blob) { blob ? resolve(blob) : resolve(file); }, 'image/webp', 0.86);
                };
                img.onerror = function () { URL.revokeObjectURL(src); reject(new Error('This image could not be read.')); };
                img.src = src;
            });
        }

        return {
            /** Saves a File and resolves with its reference ("idb:…"). */
            add: function (file) {
                return prepare(file).then(function (blob) {
                    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
                    return run('readwrite', function (s) { return s.put(blob, id); }).then(function () {
                        urls[id] = URL.createObjectURL(blob);
                        return 'idb:' + id;
                    });
                });
            },
            /** Returns a displayable URL for "idb:…" now, or '' while it loads (listeners fire when ready). */
            url: function (ref) {
                var id = String(ref).slice(4);
                if (urls[id]) return urls[id];
                if (!loading[id]) {
                    loading[id] = true;
                    run('readonly', function (s) { return s.get(id); }).then(function (blob) {
                        urls[id] = blob ? URL.createObjectURL(blob) : 'missing';
                        listeners.forEach(function (fn) { fn(); });
                    }).catch(function () { urls[id] = 'missing'; });
                }
                return '';
            },
            onReady: function (fn) { listeners.push(fn); },
            /** Raw blob of an uploaded image ("idb:…"), or null. */
            getBlob: function (ref) {
                return run('readonly', function (s) { return s.get(String(ref).slice(4)); }).catch(function () { return null; });
            },
            /** Stores a blob under a given reference (used when loading a settings file). */
            putBlob: function (ref, blob) {
                var id = String(ref).slice(4);
                return run('readwrite', function (s) { return s.put(blob, id); }).then(function () {
                    if (urls[id] && urls[id] !== 'missing') URL.revokeObjectURL(urls[id]);
                    urls[id] = URL.createObjectURL(blob);
                });
            },
            /** Deletes stored images that no setting refers to any more. */
            collect: function (usedRefs) {
                var used = {};
                usedRefs.forEach(function (r) { used[r.slice(4)] = true; });
                run('readonly', function (s) { return s.getAllKeys(); }).then(function (keys) {
                    var unused = (keys || []).filter(function (k) { return !used[k]; });
                    if (!unused.length) return;
                    return run('readwrite', function (s) { unused.forEach(function (k) { s.delete(k); }); return null; }).then(function () {
                        unused.forEach(function (k) { if (urls[k] && urls[k] !== 'missing') URL.revokeObjectURL(urls[k]); delete urls[k]; });
                    });
                }).catch(function () { /* storage unavailable */ });
            }
        };
    })();

    var IMAGE_REF = /^idb:[a-z0-9]+$/;

    /** Accepts http(s) URLs, relative paths, data:image URLs and uploaded-image references. */
    function isSafeImageValue(v) {
        if (typeof v !== 'string') return false;
        v = v.trim();
        if (!v) return true;
        if (IMAGE_REF.test(v)) return true;
        if (/^(https?:|data:image\/|blob:)/i.test(v)) return true;
        return !/^[a-z][a-z0-9+.-]*:/i.test(v);    // relative path, no other scheme
    }

    /** Turns a stored image value into something an <img src> can use ('' if not ready/invalid). */
    function resolveImage(v) {
        if (!v || !isSafeImageValue(v)) return '';
        v = String(v).trim();
        if (IMAGE_REF.test(v)) { var u = ImageStore.url(v); return u === 'missing' ? '' : u; }
        return v;
    }

    /* -----------------------------------------------------------------
       4. Registries — videos and layouts coming from the other files
       ----------------------------------------------------------------- */

    var videos = [];
    var layouts = [];

    function loadVideos() {
        var seen = {};
        (Data.embeded_links || []).forEach(function (v, i) {
            if (!v) return;
            var parsed = parseYouTube(v.youtube || v.youtubeId || v.url || v.link);
            if (!parsed) { console.warn('[FSV] Skipping video with invalid YouTube link:', v); return; }
            var id = String(v.id || parsed.id);
            if (seen[id]) id += '-' + i;
            seen[id] = true;
            videos.push({
                key: id,
                youtubeId: parsed.id,
                start: +v.start || parsed.start || 0,
                title: v.title || 'Untitled video',
                channel: v.channel || '',
                channelUrl: v.channelUrl || '',
                tags: Array.isArray(v.tags) ? v.tags : []
            });
        });
    }

    function loadLayouts() {
        var seen = {};
        (Data.overlays || []).forEach(function (layout) {
            if (!layout || !layout.id || typeof layout.render !== 'function') {
                console.warn('[FSV] Skipping invalid layout (needs id and render()):', layout);
                return;
            }
            if (seen[layout.id]) { console.warn('[FSV] Duplicate layout id:', layout.id); return; }
            seen[layout.id] = true;
            layout.fields = Array.isArray(layout.fields) ? layout.fields : [];
            layouts.push(layout);
            if (layout.css) {
                var style = document.createElement('style');
                style.setAttribute('data-layout', layout.id);
                style.textContent = layout.css;
                document.head.appendChild(style);
            }
        });
    }

    function findLayout(id) {
        for (var i = 0; i < layouts.length; i++) if (layouts[i].id === id) return layouts[i];
        return layouts[0] || null;
    }

    function allVideos() {
        return videos.concat(state.custom.map(function (c) {
            return { key: 'custom:' + c.id, youtubeId: c.id, start: c.start || 0, title: c.title || 'Custom video', channel: '', channelUrl: '', tags: ['Custom'], custom: true };
        }));
    }

    function currentVideo() {
        var list = allVideos();
        for (var i = 0; i < list.length; i++) if (list[i].key === state.videoId) return list[i];
        return list[0] || null;
    }

    /* -----------------------------------------------------------------
       5. State — defaults, validation, per-layout settings
       ----------------------------------------------------------------- */

    var state;

    function layoutTextDefaults(layout) {
        var d = typeof layout.defaults === 'function' ? layout.defaults() : (layout.defaults || {});
        return isPlainObject(d) ? clone(d) : {};
    }

    function layoutStyleDefaults(layout) {
        var s = Object.assign({}, STYLE_DEFAULTS, isPlainObject(layout.style) ? layout.style : {});
        return s;
    }

    /** Coerces a stored value to the field's type; returns fallback if invalid. */
    function cleanValue(field, value, fallback) {
        if (value === undefined || value === null) return fallback;
        switch (field.type) {
            case 'text': case 'textarea': case 'datetime': case 'time':
                return typeof value === 'string' ? value.slice(0, field.maxLength || 2000) : fallback;
            case 'number': case 'range':
                var n = Number(value);
                if (!isFinite(n)) return fallback;
                if (field.min != null) n = Math.max(field.min, n);
                if (field.max != null) n = Math.min(field.max, n);
                return n;
            case 'toggle':
                return typeof value === 'boolean' ? value : fallback;
            case 'color':
                return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
            case 'select':
                var opts = (field.options || []).map(function (o) { return String(Array.isArray(o) ? o[0] : o); });
                return opts.indexOf(String(value)) !== -1 ? String(value) : fallback;
            case 'position':
                return /^(top|middle|bottom)-(left|center|right)$|^center$/.test(value) ? value : fallback;
            case 'image':
                return typeof value === 'string' && value.length <= 2000 && isSafeImageValue(value) ? value.trim() : fallback;
            case 'list':
                if (!Array.isArray(value)) return fallback;
                return value.filter(isPlainObject).slice(0, field.maxItems || 20).map(function (item) {
                    return cleanGroup(field.itemFields || [], item, listItemDefaults(field));
                });
            default:
                return value;
        }
    }

    function listItemDefaults(field) {
        var d = typeof field.itemDefaults === 'function' ? field.itemDefaults() : field.itemDefaults;
        if (!isPlainObject(d)) {
            d = {};
            (field.itemFields || []).forEach(function (f) { d[f.key] = f.type === 'toggle' ? false : (f.type === 'number' || f.type === 'range' ? (f.min || 0) : ''); });
        }
        return clone(d);
    }

    function cleanGroup(fields, stored, defaults) {
        var out = {};
        stored = isPlainObject(stored) ? stored : {};
        fields.forEach(function (f) {
            if (f.type === 'action' || f.type === 'note') return;
            out[f.key] = cleanValue(f, stored[f.key], defaults[f.key]);
        });
        // keep defaults for keys a layout uses internally but does not expose as a field
        Object.keys(defaults).forEach(function (k) {
            if (!(k in out)) out[k] = stored[k] !== undefined && typeof stored[k] === typeof defaults[k] ? stored[k] : defaults[k];
        });
        return out;
    }

    function defaultState() {
        return {
            v: STATE_VERSION,
            videoId: videos[0] ? videos[0].key : '',
            layoutId: layouts[0] ? layouts[0].id : '',
            display: clone(DISPLAY_DEFAULTS),
            layouts: {},
            custom: []
        };
    }

    function sanitizeState(raw) {
        var s = defaultState();
        if (!isPlainObject(raw) || raw.v !== STATE_VERSION) return s;

        if (Array.isArray(raw.custom)) {
            s.custom = raw.custom.filter(function (c) {
                return isPlainObject(c) && /^[\w-]{11}$/.test(c.id);
            }).slice(0, MAX_CUSTOM_VIDEOS).map(function (c) {
                return { id: c.id, title: String(c.title || 'Custom video').slice(0, 120), start: +c.start || 0 };
            });
        }
        state = s; // allVideos() reads state.custom
        if (typeof raw.videoId === 'string' && allVideos().some(function (v) { return v.key === raw.videoId; })) s.videoId = raw.videoId;
        if (typeof raw.layoutId === 'string' && layouts.some(function (l) { return l.id === raw.layoutId; })) s.layoutId = raw.layoutId;

        s.display = cleanGroup(DISPLAY_FIELDS.concat([LOCALE_FIELD]), raw.display, DISPLAY_DEFAULTS);

        if (isPlainObject(raw.layouts)) {
            layouts.forEach(function (layout) {
                var stored = raw.layouts[layout.id];
                if (!isPlainObject(stored)) return;
                s.layouts[layout.id] = {
                    text: cleanGroup(layout.fields, stored.text, layoutTextDefaults(layout)),
                    style: cleanGroup(STYLE_FIELDS, stored.style, layoutStyleDefaults(layout))
                };
            });
        }
        return s;
    }

    /** Returns (and lazily creates) the settings of a layout. */
    function layoutSettings(layout) {
        if (!state.layouts[layout.id]) {
            state.layouts[layout.id] = {
                text: cleanGroup(layout.fields, {}, layoutTextDefaults(layout)),
                style: cleanGroup(STYLE_FIELDS, {}, layoutStyleDefaults(layout))
            };
        }
        return state.layouts[layout.id];
    }

    var persist = debounce(function () {
        Store.save(state);
        collectImages();
    }, 250);

    /** Removes uploaded images that are no longer used by any setting. */
    var collectImages = debounce(function () {
        var refs = JSON.stringify(state).match(/idb:[a-z0-9]+/g) || [];
        ImageStore.collect(refs);
    }, 3000);

    /* -----------------------------------------------------------------
       6. Helpers handed to every layout's render()
       ----------------------------------------------------------------- */

    function resolveLocale() {
        var l = state.display.locale;
        if (l && l !== 'auto') return l;
        return navigator.language || 'en-US';
    }

    function makeHelpers() {
        var locale = resolveLocale();
        var numberFormats = {};
        function nf(digits) {
            if (!numberFormats[digits]) {
                try { numberFormats[digits] = new Intl.NumberFormat(locale, { minimumIntegerDigits: digits, useGrouping: false }); }
                catch (e) { numberFormats[digits] = new Intl.NumberFormat('en-US', { minimumIntegerDigits: digits, useGrouping: false }); }
            }
            return numberFormats[digits];
        }
        return {
            locale: locale,
            /** HTML-escapes user text. Always use for text coming from settings. */
            esc: esc,
            /** Escapes and turns line breaks into <br>. */
            text: function (s) { return esc(s).replace(/\r?\n/g, '<br>'); },
            /** Splits text into trimmed, non-empty lines. */
            lines: function (s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); },
            /** Formats a number with the chosen locale's digits, zero-padded. */
            num: function (n, digits) { return nf(digits || 1).format(Math.floor(n)); },
            /** Splits the time left until targetMs into parts. */
            countdown: function (targetMs, nowMs) {
                var total = Math.max(0, Math.floor((targetMs - (nowMs || Date.now())) / 1000));
                return {
                    total: total, done: total === 0,
                    days: Math.floor(total / 86400),
                    hours: Math.floor(total % 86400 / 3600),
                    minutes: Math.floor(total % 3600 / 60),
                    seconds: total % 60
                };
            },
            /** Localized time, e.g. { seconds: true, hour12: false }. */
            time: function (date, opts) {
                opts = opts || {};
                var o = { hour: '2-digit', minute: '2-digit' };
                if (opts.seconds) o.second = '2-digit';
                if (opts.hour12 != null) o.hour12 = opts.hour12;
                try { return date.toLocaleTimeString(locale, o); } catch (e) { return date.toLocaleTimeString(); }
            },
            /** Localized date; style is 'full' | 'long' | 'medium' | 'short'. */
            date: function (date, style) {
                try { return date.toLocaleDateString(locale, { dateStyle: style || 'full' }); } catch (e) { return date.toDateString(); }
            },
            /** Parses a datetime-local string ("2026-12-31T23:59") to ms, or NaN. */
            parseDate: function (s) { return s ? new Date(s).getTime() : NaN; },
            /** Image value (URL, path or uploaded "idb:…") → src for <img>, or '' when empty/loading/invalid. */
            img: resolveImage,
            /** Formats a price: number-like text gets the currency symbol, other text is kept as typed. */
            price: function (value, symbol) {
                var s = String(value == null ? '' : value).trim();
                if (!s) return '';
                var n = Number(s.replace(/[,\s]/g, ''));
                if (!isFinite(n) || !/^[\d.,\s]+$/.test(s)) return s;
                var digits = Math.round(n * 100) % 100 === 0 && !/\.\d/.test(s) ? 0 : 2;
                var out;
                try { out = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: 2 }).format(n); }
                catch (e) { out = n.toFixed(digits); }
                return (symbol || '') + out;
            }
        };
    }

    /* -----------------------------------------------------------------
       7. DOM construction
       ----------------------------------------------------------------- */

    var ui = {};
    var openPanelName = null;
    var hideTimer = null;
    var lastOverlayHtml = '';

    function buildDom() {
        var fonts = document.createElement('link');
        fonts.rel = 'stylesheet';
        fonts.href = GOOGLE_FONTS_URL;
        document.head.appendChild(fonts);

        // YouTube refuses to play embeds without an HTTP Referer (Error 153).
        // Make sure the page never sends "no-referrer" to it.
        if (!document.querySelector('meta[name="referrer"]')) {
            var ref = document.createElement('meta');
            ref.name = 'referrer';
            ref.content = 'strict-origin-when-cross-origin';
            document.head.appendChild(ref);
        }

        document.body.classList.add('fsv-body');
        ui.app = el('div', 'fsv-app');

        ui.stage = el('div', 'fsv-stage');
        ui.screen = el('div', 'fsv-screen');
        ui.video = el('div', 'fsv-video');
        ui.dim = el('div', 'fsv-dim');
        ui.overlay = el('div', 'fsv-overlay');
        ui.overlayContent = el('div', 'fsv-overlay-content');
        ui.overlayBody = el('div', 'fsv-overlay-body');
        ui.overlayContent.appendChild(ui.overlayBody);
        ui.overlay.appendChild(ui.overlayContent);
        ui.screen.appendChild(ui.video);
        ui.screen.appendChild(ui.dim);
        ui.screen.appendChild(ui.overlay);
        ui.notice = el('div', 'fsv-notice');
        ui.notice.hidden = true;
        ui.screen.appendChild(ui.notice);

        // Thin strip along the top edge: mouse movement over the YouTube iframe
        // can't be detected, so moving here always brings the toolbar back.
        ui.hotzone = el('div', 'fsv-hotzone');

        ui.toolbar = el('div', 'fsv-toolbar');
        ui.toolbar.setAttribute('role', 'toolbar');
        ui.toolbar.innerHTML =
            '<a class="fsv-tool" data-tool="channel" target="_blank" rel="noopener noreferrer" title="Open the YouTube channel">' + icon('channel') + '<span>Channel</span></a>' +
            '<span class="fsv-tool-sep"></span>' +
            '<button class="fsv-tool" data-panel="layout" type="button" title="Choose a layout">' + icon('layout') + '<span>Layout</span></button>' +
            '<button class="fsv-tool" data-panel="text" type="button" title="Edit overlay text">' + icon('text') + '<span>Text</span></button>' +
            '<button class="fsv-tool" data-panel="style" type="button" title="Fonts, colors, position and animation">' + icon('style') + '<span>Style</span></button>' +
            '<button class="fsv-tool" data-panel="background" type="button" title="Background video and display">' + icon('background') + '<span>Background</span></button>' +
            '<button class="fsv-tool" data-panel="file" type="button" title="Save your setup to a file, or load one">' + icon('file') + '<span>Save</span></button>' +
            '<span class="fsv-tool-sep"></span>' +
            '<button class="fsv-tool fsv-tool-icon" data-tool="fullscreen" type="button" title="Fullscreen (F)">' + icon('fullscreen') + '</button>';

        ui.handle = el('button', 'fsv-handle', icon('more'));
        ui.handle.type = 'button';
        ui.handle.title = 'Show toolbar';

        ui.panel = el('div', 'fsv-panel');
        ui.panel.setAttribute('role', 'dialog');
        ui.panel.hidden = true;

        ui.stage.appendChild(ui.screen);
        ui.stage.appendChild(ui.hotzone);
        ui.stage.appendChild(ui.toolbar);
        ui.stage.appendChild(ui.handle);
        ui.stage.appendChild(ui.panel);

        ui.caption = el('div', 'fsv-caption');
        ui.captionText = el('div', 'fsv-caption-text');
        ui.editBtn = el('button', 'fsv-caption-btn', icon('edit') + '<span>Customize</span>');
        ui.editBtn.type = 'button';
        ui.caption.appendChild(ui.captionText);
        ui.caption.appendChild(ui.editBtn);

        ui.app.appendChild(ui.stage);
        ui.app.appendChild(ui.caption);
        // the player goes first; static page content (about, FAQ) stays below it
        document.body.insertBefore(ui.app, document.body.firstChild);
    }

    /* -----------------------------------------------------------------
       8. Toolbar & panel behaviour
       ----------------------------------------------------------------- */

    var idleTimer = null;

    function showToolbar() {
        clearTimeout(hideTimer);
        ui.stage.classList.add('is-active');
        ui.stage.classList.remove('is-idle');
    }

    function hideToolbar() {
        if (openPanelName) return;          // an open panel pins the toolbar
        ui.stage.classList.remove('is-active');
    }

    function scheduleHide() {
        clearTimeout(hideTimer);
        clearTimeout(idleTimer);
        if (openPanelName) return;
        hideTimer = setTimeout(hideToolbar, HIDE_DELAY);
    }

    /** Mouse moved over the stage: show the toolbar, hide it again after a pause. */
    function onActivity() {
        showToolbar();
        clearTimeout(idleTimer);
        idleTimer = setTimeout(function () {
            if (openPanelName || ui.toolbar.matches(':hover')) return;
            hideToolbar();
            ui.stage.classList.add('is-idle');   // also hides our cursor in fullscreen
        }, IDLE_DELAY);
    }

    function openPanel(name) {
        if (openPanelName === name) { closePanel(); return; }
        openPanelName = name;
        showToolbar();
        ui.stage.classList.add('has-panel');
        Array.prototype.forEach.call(ui.toolbar.querySelectorAll('[data-panel]'), function (b) {
            b.classList.toggle('is-open', b.getAttribute('data-panel') === name);
        });
        renderPanel();
        ui.panel.hidden = false;
        positionPanel();
    }

    function closePanel() {
        openPanelName = null;
        ui.panel.hidden = true;
        ui.stage.classList.remove('has-panel');
        Array.prototype.forEach.call(ui.toolbar.querySelectorAll('.is-open'), function (b) { b.classList.remove('is-open'); });
        if (!window.matchMedia('(hover: hover)').matches || !ui.stage.matches(':hover')) scheduleHide();
        else onActivity();   // restart the idle countdown
    }

    function positionPanel() {
        if (ui.panel.hidden) return;
        if (window.matchMedia('(max-width: 640px)').matches) {
            ui.panel.style.left = ui.panel.style.top = ui.panel.style.maxHeight = '';
            return;
        }
        var tb = ui.toolbar.getBoundingClientRect();
        var width = ui.panel.offsetWidth;
        var vw = document.documentElement.clientWidth, vh = window.innerHeight;
        var btn = ui.toolbar.querySelector('.is-open');
        var anchor = btn ? btn.getBoundingClientRect() : tb;
        var left = anchor.left + anchor.width / 2 - width / 2;
        left = Math.max(12, Math.min(left, vw - width - 12));
        var top = tb.bottom + 8;
        ui.panel.style.left = left + 'px';
        ui.panel.style.top = top + 'px';
        ui.panel.style.maxHeight = Math.max(220, vh - top - 12) + 'px';
    }

    function toggleFullscreen() {
        var doc = document;
        if (doc.fullscreenElement || doc.webkitFullscreenElement) {
            (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
        } else {
            var req = ui.stage.requestFullscreen || ui.stage.webkitRequestFullscreen;
            if (req) req.call(ui.stage);
        }
    }

    function bindToolbar() {
        // Hover behaviour is for real mice only; touch uses the handle button.
        function mouseOnly(fn) { return function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') fn(); }; }
        ui.stage.addEventListener('pointerenter', mouseOnly(onActivity));
        ui.stage.addEventListener('pointermove', mouseOnly(onActivity));
        ui.stage.addEventListener('pointerleave', mouseOnly(scheduleHide));
        ui.panel.addEventListener('pointerenter', mouseOnly(showToolbar));
        ui.toolbar.addEventListener('pointerenter', mouseOnly(function () { clearTimeout(idleTimer); }));
        ui.toolbar.addEventListener('pointerleave', mouseOnly(onActivity));

        ui.toolbar.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-panel],[data-tool]');
            if (!btn) return;
            var panel = btn.getAttribute('data-panel');
            if (panel) openPanel(panel);
            else if (btn.getAttribute('data-tool') === 'fullscreen') toggleFullscreen();
        });

        ui.handle.addEventListener('click', function () {
            if (ui.stage.classList.contains('is-active')) { closePanel(); ui.stage.classList.remove('is-active'); }
            else showToolbar();
        });
        ui.editBtn.addEventListener('click', function () { openPanel('layout'); });

        // close the panel when clicking anywhere outside it and the toolbar
        document.addEventListener('pointerdown', function (e) {
            if (!openPanelName) return;
            if (ui.panel.contains(e.target) || ui.toolbar.contains(e.target) || ui.editBtn.contains(e.target)) return;
            closePanel();
            if (!ui.stage.contains(e.target)) ui.stage.classList.remove('is-active');
        });

        document.addEventListener('keydown', function (e) {
            var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
            if (e.key === 'Escape' && openPanelName) { closePanel(); return; }
            if (!typing && (e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey) toggleFullscreen();
        });

        window.addEventListener('resize', positionPanel);
        document.addEventListener('fullscreenchange', function () { setTimeout(positionPanel, 50); });
    }

    /* -----------------------------------------------------------------
       9. Form builder — turns field schemas into controls
       ----------------------------------------------------------------- */

    var POSITIONS = ['top-left', 'top-center', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];

    /**
     * Builds one control.
     * @param field  schema ({ key, label, type, ... })
     * @param value  current value
     * @param onChange(value, {live})  called on edit; live=true while typing/dragging
     */
    function buildControl(field, value, onChange) {
        var row = el('div', 'fsv-field fsv-field-' + field.type);
        var id = 'fsv-f-' + field.key + '-' + Math.random().toString(36).slice(2, 7);
        var label = field.label ? '<label class="fsv-label" for="' + id + '">' + esc(field.label) + '</label>' : '';

        switch (field.type) {
            case 'note':
                row.innerHTML = '<p class="fsv-note">' + esc(field.text || field.label) + '</p>';
                return row;

            case 'action':
                var btn = el('button', 'fsv-btn fsv-btn-secondary', esc(field.label));
                btn.type = 'button';
                btn.addEventListener('click', function () { onChange(null, { action: true }); });
                row.appendChild(btn);
                return row;

            case 'image':
                return buildImageControl(field, value, onChange, row);

            case 'list':
                return buildListControl(field, value, onChange, row);

            case 'textarea':
                row.innerHTML = label + '<textarea class="fsv-input" id="' + id + '" rows="' + (field.rows || 3) + '" dir="auto"></textarea>';
                break;
            case 'select':
                row.innerHTML = label + '<select class="fsv-input" id="' + id + '">' + field.options.map(function (o) {
                    var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
                    return '<option value="' + esc(v) + '">' + esc(t) + '</option>';
                }).join('') + '</select>';
                break;
            case 'range':
                row.innerHTML = '<div class="fsv-label-row">' + label + '<output class="fsv-range-value"></output></div>' +
                    '<input class="fsv-range" type="range" id="' + id + '" min="' + field.min + '" max="' + field.max + '" step="' + (field.step || 1) + '">';
                break;
            case 'color':
                row.innerHTML = label + '<div class="fsv-color"><input type="color" id="' + id + '"><input class="fsv-input fsv-color-hex" type="text" maxlength="7" spellcheck="false"></div>';
                break;
            case 'toggle':
                row.innerHTML = '<label class="fsv-toggle"><span>' + esc(field.label) + '</span><input type="checkbox" id="' + id + '"><i></i></label>';
                break;
            case 'position':
                row.innerHTML = label + '<div class="fsv-position" id="' + id + '">' + POSITIONS.map(function (p) {
                    return '<button type="button" data-pos="' + p + '" title="' + p.replace('-', ' ') + '"><i></i></button>';
                }).join('') + '</div>';
                break;
            case 'datetime':
                row.innerHTML = label + '<input class="fsv-input" type="datetime-local" id="' + id + '">';
                break;
            case 'time':
                row.innerHTML = label + '<input class="fsv-input" type="time" id="' + id + '">';
                break;
            case 'number':
                row.innerHTML = label + '<input class="fsv-input" type="number" id="' + id + '"' +
                    (field.min != null ? ' min="' + field.min + '"' : '') + (field.max != null ? ' max="' + field.max + '"' : '') +
                    ' step="' + (field.step || 1) + '">';
                break;
            default: // text
                row.innerHTML = label + '<input class="fsv-input" type="text" id="' + id + '" dir="auto"' +
                    (field.placeholder ? ' placeholder="' + esc(field.placeholder) + '"' : '') + '>';
        }

        var input = row.querySelector('#' + id);
        if (field.maxLength && 'maxLength' in input) input.maxLength = field.maxLength;

        if (field.type === 'toggle') {
            input.checked = !!value;
            input.addEventListener('change', function () { onChange(input.checked, {}); });
        } else if (field.type === 'position') {
            var mark = function (v) {
                Array.prototype.forEach.call(input.children, function (b) { b.classList.toggle('is-on', b.getAttribute('data-pos') === v); });
            };
            mark(value);
            input.addEventListener('click', function (e) {
                var b = e.target.closest('[data-pos]');
                if (!b) return;
                mark(b.getAttribute('data-pos'));
                onChange(b.getAttribute('data-pos'), {});
            });
        } else if (field.type === 'range') {
            var out = row.querySelector('output');
            var show = function (v) {
                var dec = field.step < 1 ? (field.step < 0.1 ? 2 : 1) : 0;
                out.textContent = field.unit === '' ? Math.round(v * 100) + '%' : (+v).toFixed(dec) + (field.unit || '');
            };
            input.value = value; show(value);
            input.addEventListener('input', function () { show(input.value); onChange(+input.value, { live: true }); });
        } else if (field.type === 'color') {
            var hex = row.querySelector('.fsv-color-hex');
            input.value = value; hex.value = value;
            input.addEventListener('input', function () { hex.value = input.value; onChange(input.value, { live: true }); });
            hex.addEventListener('input', function () {
                var v = hex.value.trim();
                if (v[0] !== '#') v = '#' + v;
                if (/^#[0-9a-f]{6}$/i.test(v)) { input.value = v; onChange(v.toLowerCase(), { live: true }); }
            });
        } else {
            input.value = value == null ? '' : value;
            var evt = field.type === 'select' ? 'change' : 'input';
            input.addEventListener(evt, function () {
                var v = input.value;
                if (field.type === 'number') { v = Number(v); if (!isFinite(v)) return; }
                onChange(v, { live: evt === 'input' });
            });
        }
        if (field.hint) row.appendChild(el('p', 'fsv-hint', esc(field.hint)));
        return row;
    }

    /** Image picker: upload from the computer (stored on this device) or paste a URL. */
    function buildImageControl(field, value, onChange, row) {
        row.innerHTML =
            (field.label ? '<div class="fsv-label">' + esc(field.label) + '</div>' : '') +
            '<div class="fsv-image">' +
            '<div class="fsv-image-preview"><img alt=""><span>No image</span></div>' +
            '<div class="fsv-image-actions">' +
            '<button type="button" class="fsv-btn fsv-btn-secondary" data-upload>' + icon('upload') + 'Upload image</button>' +
            '<button type="button" class="fsv-btn fsv-btn-ghost" data-clear>Remove</button>' +
            '<input type="file" accept="image/*" hidden>' +
            '</div></div>' +
            '<input class="fsv-input fsv-image-url" type="text" placeholder="…or paste an image URL" spellcheck="false">' +
            '<p class="fsv-hint fsv-image-msg"></p>';
        var img = row.querySelector('img'), file = row.querySelector('input[type=file]');
        var urlInput = row.querySelector('.fsv-image-url'), msg = row.querySelector('.fsv-image-msg');
        var uploadBtn = row.querySelector('[data-upload]'), clearBtn = row.querySelector('[data-clear]');
        var current = value || '';

        function show(v) {
            current = v || '';
            var isUpload = IMAGE_REF.test(current);
            urlInput.value = isUpload ? '' : current;
            urlInput.placeholder = isUpload ? 'Uploaded from this device' : '…or paste an image URL';
            clearBtn.hidden = !current;
            var src = resolveImage(current);
            row.classList.toggle('has-image', !!src);
            if (src) img.src = src; else img.removeAttribute('src');
            if (isUpload && !src) setTimeout(function () { if (current === v) show(v); }, 300); // still loading
        }
        img.onerror = function () { row.classList.remove('has-image'); };
        uploadBtn.addEventListener('click', function () { file.click(); });
        file.addEventListener('change', function () {
            var f = file.files && file.files[0];
            file.value = '';
            if (!f) return;
            msg.textContent = 'Saving…';
            uploadBtn.disabled = true;
            ImageStore.add(f).then(function (ref) {
                msg.textContent = 'Saved in this browser — it stays on this device.';
                show(ref);
                onChange(ref, {});
            }).catch(function (err) {
                msg.textContent = err && err.message ? err.message : 'The image could not be saved.';
            }).then(function () { uploadBtn.disabled = false; });
        });
        clearBtn.addEventListener('click', function () { msg.textContent = ''; show(''); onChange('', {}); });
        urlInput.addEventListener('change', function () {
            var v = urlInput.value.trim();
            if (!isSafeImageValue(v)) { msg.textContent = 'Use an https:// link or a path like images/logo.png'; return; }
            msg.textContent = '';
            show(v);
            onChange(v, {});
        });
        if (field.hint) row.appendChild(el('p', 'fsv-hint', esc(field.hint)));
        show(current);
        return row;
    }

    /** Repeating group of fields (e.g. products): add, remove, reorder, collapse. */
    function buildListControl(field, value, onChange, row) {
        var items = Array.isArray(value) ? value : [];
        var max = field.maxItems || 20;
        row.innerHTML = (field.label ? '<div class="fsv-label">' + esc(field.label) + '</div>' : '') +
            '<div class="fsv-list"></div>' +
            '<button type="button" class="fsv-btn fsv-btn-secondary fsv-btn-block fsv-list-add">+ ' + esc(field.addLabel || 'Add item') + '</button>';
        var list = row.querySelector('.fsv-list'), addBtn = row.querySelector('.fsv-list-add');
        var openIndex = -1;

        function title(item, i) {
            var t = field.itemTitle ? String(item[field.itemTitle] || '').trim() : '';
            return (i + 1) + '. ' + (t || (field.itemName || 'Item'));
        }
        function changed(live) { onChange(items, { live: !!live, inPlace: true }); }
        function draw() {
            list.innerHTML = '';
            items.forEach(function (item, i) {
                var card = el('details', 'fsv-list-item');
                if (i === openIndex) card.open = true;
                card.innerHTML = '<summary><span class="fsv-list-title" dir="auto"></span>' +
                    '<span class="fsv-list-tools">' +
                    '<button type="button" data-act="up" title="Move up"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
                    '<button type="button" data-act="down" title="Move down"' + (i === items.length - 1 ? ' disabled' : '') + '>↓</button>' +
                    '<button type="button" data-act="del" title="Remove">' + icon('trash') + '</button></span></summary>';
                var titleEl = card.querySelector('.fsv-list-title');
                titleEl.textContent = title(item, i);
                card.appendChild(buildForm(field.itemFields || [], item, function (f, meta) {
                    titleEl.textContent = title(item, i);
                    changed(meta.live);
                }));
                card.addEventListener('toggle', function () { if (card.open) openIndex = i; else if (openIndex === i) openIndex = -1; });
                card.querySelector('.fsv-list-tools').addEventListener('click', function (e) {
                    var b = e.target.closest('[data-act]');
                    if (!b) return;
                    e.preventDefault();
                    var act = b.getAttribute('data-act');
                    if (act === 'del') { items.splice(i, 1); openIndex = -1; }
                    else {
                        var j = act === 'up' ? i - 1 : i + 1;
                        if (j < 0 || j >= items.length) return;
                        var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
                        openIndex = openIndex === i ? j : openIndex;
                    }
                    draw(); changed();
                });
                list.appendChild(card);
            });
            if (!items.length) list.appendChild(el('p', 'fsv-note', 'Nothing here yet.'));
            addBtn.disabled = items.length >= max;
            addBtn.textContent = items.length >= max ? 'Maximum ' + max + ' items' : '+ ' + (field.addLabel || 'Add item');
        }
        addBtn.addEventListener('click', function () {
            if (items.length >= max) return;
            items.push(listItemDefaults(field));
            openIndex = items.length - 1;
            draw(); changed();
        });
        if (field.hint) row.appendChild(el('p', 'fsv-hint', esc(field.hint)));
        draw();
        return row;
    }

    /** Builds a group of controls bound to an object; rebuilds conditional rows. */
    function buildForm(fields, target, onAfterChange) {
        var wrap = el('div', 'fsv-form');
        function visible(f) {
            if (typeof f.showIf === 'function') return !!f.showIf(target);
            if (isPlainObject(f.showIf)) return Object.keys(f.showIf).every(function (k) {
                var want = f.showIf[k];
                return Array.isArray(want) ? want.indexOf(target[k]) !== -1 : target[k] === want;
            });
            return true;
        }
        var rows = fields.map(function (f) {
            var row = buildControl(f, target[f.key], function (value, meta) {
                if (meta.action) {
                    var patch = typeof f.action === 'function' ? f.action(Object.assign({}, target)) : null;
                    if (isPlainObject(patch)) Object.assign(target, patch);
                } else if (meta.inPlace) {
                    target[f.key] = value;              // list edited in place (already clean)
                } else {
                    target[f.key] = cleanValue(f, value, target[f.key]);
                }
                rows.forEach(function (r) { r.row.hidden = !visible(r.field); });
                onAfterChange(f, meta);
            });
            row.hidden = !visible(f);
            wrap.appendChild(row);
            return { field: f, row: row };
        });
        return wrap;
    }

    /* -----------------------------------------------------------------
       10. Panels
       ----------------------------------------------------------------- */

    function panelShell(title, subtitle) {
        ui.panel.innerHTML =
            '<div class="fsv-panel-head"><div><div class="fsv-panel-title">' + esc(title) + '</div>' +
            (subtitle ? '<div class="fsv-panel-sub">' + esc(subtitle) + '</div>' : '') + '</div>' +
            '<button class="fsv-icon-btn" type="button" data-close title="Close (Esc)">' + icon('close') + '</button></div>' +
            '<div class="fsv-panel-body"></div>';
        ui.panel.querySelector('[data-close]').addEventListener('click', closePanel);
        return ui.panel.querySelector('.fsv-panel-body');
    }

    function section(body, title) {
        var s = el('section', 'fsv-section');
        if (title) s.appendChild(el('h3', 'fsv-section-title', esc(title)));
        body.appendChild(s);
        return s;
    }

    function footer(body, label, onClick) {
        var f = el('div', 'fsv-panel-foot');
        var b = el('button', 'fsv-btn fsv-btn-ghost', esc(label));
        b.type = 'button';
        b.addEventListener('click', onClick);
        f.appendChild(b);
        body.appendChild(f);
    }

    function renderPanel() {
        var name = openPanelName;
        var layout = findLayout(state.layoutId);
        var settings = layout ? layoutSettings(layout) : null;
        var body;

        if (name === 'layout') {
            body = panelShell('Layout', 'How the overlay is arranged on the video');
            var grid = el('div', 'fsv-layout-grid');
            layouts.forEach(function (l) {
                var card = el('button', 'fsv-layout-card' + (l.id === state.layoutId ? ' is-on' : ''),
                    '<span class="fsv-layout-icon">' + esc(l.icon || '▦') + '</span>' +
                    '<span class="fsv-layout-name">' + esc(l.name || l.id) + '</span>' +
                    '<span class="fsv-layout-desc">' + esc(l.description || '') + '</span>');
                card.type = 'button';
                card.addEventListener('click', function () {
                    state.layoutId = l.id;
                    persist();
                    renderOverlay(true);
                    renderCaption();
                    renderPanel();
                });
                grid.appendChild(card);
            });
            body.appendChild(grid);
            var toText = el('button', 'fsv-btn fsv-btn-primary fsv-btn-block', 'Edit text for this layout');
            toText.type = 'button';
            toText.addEventListener('click', function () { openPanel('text'); });
            body.appendChild(toText);
        }

        else if (name === 'text') {
            body = panelShell('Text', layout ? (layout.name || layout.id) + ' layout' : '');
            if (!layout) { body.appendChild(el('p', 'fsv-note', 'No layouts are loaded.')); return; }
            if (layout.fields.length) {
                section(body).appendChild(buildForm(layout.fields, settings.text, function (f, meta) {
                    persist();
                    renderOverlay(false);
                }));
            } else {
                body.appendChild(el('p', 'fsv-note', 'This layout has no editable text.'));
            }
            section(body, 'Language').appendChild(buildForm([LOCALE_FIELD], state.display, function () {
                persist(); renderOverlay(false);
            }));
            footer(body, 'Reset text to defaults', function () {
                settings.text = cleanGroup(layout.fields, {}, layoutTextDefaults(layout));
                persist(); renderOverlay(true); renderPanel();
            });
        }

        else if (name === 'style') {
            body = panelShell('Style', 'Saved separately for the ' + (layout ? layout.name || layout.id : '') + ' layout');
            if (!layout) return;
            section(body).appendChild(buildForm(STYLE_FIELDS, settings.style, function (f, meta) {
                persist();
                renderOverlay(f.key === 'animation');
            }));
            footer(body, 'Reset style to defaults', function () {
                settings.style = cleanGroup(STYLE_FIELDS, {}, layoutStyleDefaults(layout));
                persist(); renderOverlay(true); renderPanel();
            });
        }

        else if (name === 'background') {
            body = panelShell('Background', 'Video and player display');
            var listSec = section(body, 'Videos');
            var list = el('div', 'fsv-video-list');
            allVideos().forEach(function (v) {
                var item = el('div', 'fsv-video-item' + (v.key === state.videoId ? ' is-on' : ''));
                item.innerHTML =
                    '<button type="button" class="fsv-video-pick">' +
                    '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + esc(v.youtubeId) + '/mqdefault.jpg">' +
                    '<span class="fsv-video-meta"><span class="fsv-video-title" dir="auto">' + esc(v.title) + '</span>' +
                    '<span class="fsv-video-sub">' + esc([v.channel].concat(v.tags).filter(Boolean).join(' · ')) + '</span></span></button>' +
                    (v.custom ? '<button type="button" class="fsv-icon-btn fsv-video-remove" title="Remove">' + icon('trash') + '</button>' : '');
                item.querySelector('.fsv-video-pick').addEventListener('click', function () {
                    state.videoId = v.key;
                    persist(); loadVideo(); renderCaption(); renderPanel();
                });
                var rm = item.querySelector('.fsv-video-remove');
                if (rm) rm.addEventListener('click', function () {
                    state.custom = state.custom.filter(function (c) { return 'custom:' + c.id !== v.key; });
                    if (state.videoId === v.key) { state.videoId = videos[0] ? videos[0].key : ''; loadVideo(); renderCaption(); }
                    persist(); renderPanel();
                });
                list.appendChild(item);
            });
            if (!allVideos().length) list.appendChild(el('p', 'fsv-note', 'Add videos in scripts/embeded-links.js or paste a link below.'));
            listSec.appendChild(list);

            var add = el('form', 'fsv-add-video',
                '<input class="fsv-input" type="text" placeholder="Paste a YouTube link or ID" aria-label="YouTube link">' +
                '<button class="fsv-btn fsv-btn-primary" type="submit">Add</button>');
            var addInput = add.querySelector('input');
            add.addEventListener('submit', function (e) {
                e.preventDefault();
                var parsed = parseYouTube(addInput.value);
                if (!parsed) { addInput.classList.add('is-invalid'); addInput.focus(); return; }
                state.custom = state.custom.filter(function (c) { return c.id !== parsed.id; });
                state.custom.unshift({ id: parsed.id, title: 'YouTube · ' + parsed.id, start: parsed.start });
                state.custom = state.custom.slice(0, MAX_CUSTOM_VIDEOS);
                state.videoId = 'custom:' + parsed.id;
                persist(); loadVideo(); renderCaption(); renderPanel();
            });
            addInput.addEventListener('input', function () { addInput.classList.remove('is-invalid'); });
            listSec.appendChild(add);

            section(body, 'Display').appendChild(buildForm(DISPLAY_FIELDS, state.display, function (f, meta) {
                persist();
                applyDisplay();
                if (f.key === 'muted' || f.key === 'controls' || f.key === 'fit') loadVideo();
            }));
        }

        else if (name === 'file') {
            body = panelShell('Save & load', 'Keep your whole setup in a file');
            var sec = section(body);
            sec.innerHTML =
                '<p class="fsv-note">Settings are saved in this browser automatically. Save them to a file to keep a backup, ' +
                'or to set up another TV or computer in one step. Uploaded photos and logos are included.</p>' +
                '<div class="fsv-file-actions">' +
                '<button type="button" class="fsv-btn fsv-btn-primary" data-export>' + icon('file') + 'Save to file</button>' +
                '<button type="button" class="fsv-btn fsv-btn-secondary" data-import>Load from file</button>' +
                '<input type="file" accept=".json,application/json" hidden></div>' +
                '<p class="fsv-hint fsv-file-msg" aria-live="polite"></p>';
            var msg = sec.querySelector('.fsv-file-msg'), input = sec.querySelector('input[type=file]');
            var exportBtn = sec.querySelector('[data-export]');
            exportBtn.addEventListener('click', function () {
                exportBtn.disabled = true;
                msg.textContent = 'Preparing file…';
                exportSettings().then(function (info) {
                    msg.textContent = 'Saved “' + info.name + '”' + (info.images ? ' with ' + info.images + ' image' + (info.images > 1 ? 's' : '') : '') + '.';
                }).catch(function (err) {
                    msg.textContent = 'Could not create the file: ' + (err && err.message || err);
                }).then(function () { exportBtn.disabled = false; });
            });
            sec.querySelector('[data-import]').addEventListener('click', function () { input.click(); });
            input.addEventListener('change', function () {
                var f = input.files && input.files[0];
                input.value = '';
                if (!f) return;
                msg.textContent = 'Loading…';
                importSettings(f).then(function () {
                    renderPanel();
                    var m = ui.panel.querySelector('.fsv-file-msg');
                    if (m) m.textContent = 'Settings loaded from “' + f.name + '”.';
                }).catch(function (err) {
                    msg.textContent = err && err.message ? err.message : 'This file could not be loaded.';
                });
            });
            footer(body, 'Reset all settings', function () {
                if (!confirm('Reset every layout, text, photo and display setting in this browser?')) return;
                Store.clear();
                state = defaultState();
                Data.user_data = state;
                persist();
                applyDisplay(); loadVideo(); renderOverlay(true); renderCaption(); renderPanel();
            });
        }
        positionPanel();
    }

    /* -----------------------------------------------------------------
       10b. Settings file — export / import (JSON, images embedded)
       ----------------------------------------------------------------- */

    var FILE_APP = 'free-screen-visuals';

    function blobToDataUrl(blob) {
        return new Promise(function (resolve, reject) {
            var r = new FileReader();
            r.onload = function () { resolve(r.result); };
            r.onerror = function () { reject(r.error); };
            r.readAsDataURL(blob);
        });
    }

    function dataUrlToBlob(url) {
        var m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(url);
        if (!m || !/^image\//.test(m[1] || '')) throw new Error('bad image');
        var raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
        var bytes = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        return new Blob([bytes], { type: m[1] });
    }

    /** Downloads every setting plus uploaded images as one .json file. */
    function exportSettings() {
        var refs = (JSON.stringify(state).match(/idb:[a-z0-9]+/g) || []).filter(function (r, i, a) { return a.indexOf(r) === i; });
        return Promise.all(refs.map(function (ref) {
            return ImageStore.getBlob(ref).then(function (blob) { return blob ? blobToDataUrl(blob).then(function (d) { return [ref, d]; }) : null; });
        })).then(function (pairs) {
            var images = {};
            pairs.forEach(function (p) { if (p) images[p[0]] = p[1]; });
            var payload = { app: FILE_APP, kind: 'settings', version: STATE_VERSION, savedAt: new Date().toISOString(), state: state, images: images };
            var d = new Date(), pad = function (n) { return String(n).padStart(2, '0'); };
            var name = 'free-screen-visuals-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
            var url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
            var a = document.createElement('a');
            a.href = url; a.download = name;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
            return { name: name, images: Object.keys(images).length };
        });
    }

    /** Reads a settings file, restores its images, validates and applies it. */
    function importSettings(file) {
        if (file.size > 60 * 1024 * 1024) return Promise.reject(new Error('That file is too large to be a settings file.'));
        return file.text().then(function (text) {
            var data;
            try { data = JSON.parse(text); } catch (e) { throw new Error('This is not a Free Screen Visuals settings file.'); }
            if (!isPlainObject(data) || data.app !== FILE_APP || !isPlainObject(data.state)) throw new Error('This is not a Free Screen Visuals settings file.');
            if (data.version !== STATE_VERSION) throw new Error('This settings file is from a different version of the app.');
            var images = isPlainObject(data.images) ? data.images : {};
            var jobs = Object.keys(images).filter(function (ref) { return IMAGE_REF.test(ref) && typeof images[ref] === 'string'; }).map(function (ref) {
                try { return ImageStore.putBlob(ref, dataUrlToBlob(images[ref])); } catch (e) { return Promise.resolve(); }
            });
            return Promise.all(jobs).then(function () {
                state = sanitizeState(data.state);
                Data.user_data = state;
                Store.save(state);
                applyDisplay(); loadVideo(); renderOverlay(true); renderCaption();
            });
        });
    }

    /* -----------------------------------------------------------------
       11. Video player
       ----------------------------------------------------------------- */

    var currentEmbed = '';

    function embedUrl(v) {
        var d = state.display;
        var showControls = d.controls && d.fit !== 'cover';
        var p = new URLSearchParams({
            autoplay: '1', mute: d.muted ? '1' : '0', loop: '1', playlist: v.youtubeId,
            controls: showControls ? '1' : '0', rel: '0', playsinline: '1', modestbranding: '1', iv_load_policy: '3'
        });
        if (v.start) p.set('start', String(v.start));
        if (!IS_FILE) {
            p.set('origin', location.origin);
            p.set('widget_referrer', location.href.split('#')[0]);
        }
        return 'https://www.youtube.com/embed/' + encodeURIComponent(v.youtubeId) + '?' + p.toString();
    }

    function loadVideo() {
        var v = currentVideo();
        if (!v) {
            ui.video.innerHTML = '<div class="fsv-empty">No video selected</div>';
            currentEmbed = '';
            updateChannelLink(null);
            return;
        }
        var src = embedUrl(v);
        if (src !== currentEmbed) {
            currentEmbed = src;
            ui.video.innerHTML = '';
            var iframe = document.createElement('iframe');
            iframe.src = src;
            iframe.title = v.title;
            iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.setAttribute('allowfullscreen', '');
            iframe.setAttribute('frameborder', '0');
            ui.video.appendChild(iframe);
        }
        updateChannelLink(v);
        renderFileNotice(v);
        fitVideo();
    }

    /**
     * Pages opened straight from disk (file://) send no HTTP Referer, so YouTube
     * answers with "Error 153". Explain how to fix it instead of a broken player.
     */
    function renderFileNotice(v) {
        if (!IS_FILE) { ui.notice.hidden = true; return; }
        ui.notice.hidden = false;
        ui.notice.innerHTML =
            '<div class="fsv-notice-card">' +
            '<div class="fsv-notice-title">YouTube needs this page to be served by a web server</div>' +
            '<p>The page was opened as a file (<code>file://</code>), so the browser sends no HTTP Referer and YouTube blocks playback with <b>Error 153</b>.</p>' +
            '<ol><li>Windows: double-click <code>start-server.bat</code><br>macOS / Linux: run <code>./start-server.sh</code></li>' +
            '<li>Open <code>http://localhost:8000</code></li></ol>' +
            '<p class="fsv-notice-alt">Or upload the folder to any web host (GitHub Pages, Netlify…).</p>' +
            '<div class="fsv-notice-actions">' +
            (v ? '<a class="fsv-btn fsv-btn-secondary" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' + encodeURIComponent(v.youtubeId) + '">Watch on YouTube</a>' : '') +
            '<button type="button" class="fsv-btn fsv-btn-ghost" data-dismiss>Hide this message</button></div></div>';
        ui.notice.querySelector('[data-dismiss]').addEventListener('click', function () { ui.notice.hidden = true; });
    }

    function updateChannelLink(v) {
        var a = ui.toolbar.querySelector('[data-tool="channel"]');
        if (!v) { a.removeAttribute('href'); a.classList.add('is-disabled'); return; }
        a.classList.remove('is-disabled');
        a.href = v.channelUrl || 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.youtubeId);
        a.title = v.channel ? 'Open ' + v.channel + ' on YouTube' : 'Open on YouTube';
        a.querySelector('span').textContent = v.channel ? 'Channel' : 'YouTube';
    }

    /** In "cover" mode the 16:9 iframe is scaled to fill the screen and cropped. */
    function fitVideo() {
        var iframe = ui.video.querySelector('iframe');
        var w = ui.screen.clientWidth, h = ui.screen.clientHeight;
        ui.screen.style.setProperty('--u', (Math.min(w, h) / 100) + 'px');
        ui.screen.style.setProperty('--uw', (w / 100) + 'px');
        ui.stage.classList.toggle('is-compact', w < 640);
        if (!iframe) return;
        if (state.display.fit === 'cover' && w && h) {
            var vr = 16 / 9, iw, ih;
            if (w / h > vr) { iw = w; ih = w / vr; } else { ih = h; iw = h * vr; }
            iframe.style.width = Math.ceil(iw) + 'px';
            iframe.style.height = Math.ceil(ih) + 'px';
            iframe.classList.add('is-cover');
        } else {
            iframe.style.width = iframe.style.height = '';
            iframe.classList.remove('is-cover');
        }
    }

    function applyDisplay() {
        var d = state.display;
        var fill = d.ratio === 'fill';
        ui.app.classList.toggle('is-fill', fill);
        ui.stage.style.setProperty('--fsv-width', d.width);
        ui.stage.style.setProperty('--fsv-ratio', fill ? 'auto' : String(RATIOS[d.ratio] || 16 / 9));
        ui.stage.style.setProperty('--fsv-ratio-num', String(RATIOS[d.ratio] || 16 / 9));
        ui.dim.style.opacity = d.dim;
        requestAnimationFrame(function () { fitVideo(); positionPanel(); });
    }

    /* -----------------------------------------------------------------
       12. Overlay rendering
       ----------------------------------------------------------------- */

    var ANIM_CLASSES = ['none', 'fade', 'rise', 'zoom', 'pulse', 'float'];

    function applyOverlayStyle(style, restartAnimation) {
        var o = ui.overlay, c = ui.overlayContent;
        o.style.setProperty('--ov-font', (FONTS[style.font] || FONTS.inter).css);
        o.style.setProperty('--ov-weight', style.weight);
        o.style.setProperty('--ov-scale', style.scale);
        o.style.setProperty('--ov-color', style.color);
        o.style.setProperty('--ov-accent', style.accent);
        o.style.setProperty('--ov-inset', style.inset + '%');
        o.className = 'fsv-overlay ov-pos-' + style.position + ' ov-shadow-' + style.shadow;
        var cls = 'fsv-overlay-content ov-card-' + style.backdrop;
        if (restartAnimation) {
            c.className = cls;
            void c.offsetWidth; // reflow so the animation restarts
        }
        c.className = cls + ' ov-anim-' + (ANIM_CLASSES.indexOf(style.animation) !== -1 ? style.animation : 'none');
    }

    function renderOverlay(restartAnimation) {
        var layout = findLayout(state.layoutId);
        if (!layout) { ui.overlayBody.innerHTML = ''; return; }
        var s = layoutSettings(layout);
        applyOverlayStyle(s.style, restartAnimation);
        var html = '';
        try {
            html = layout.render({
                text: s.text, style: s.style, display: state.display,
                video: currentVideo(), now: new Date()
            }, makeHelpers()) || '';
        } catch (err) {
            console.error('[FSV] Layout "' + layout.id + '" failed to render:', err);
            html = '';
        }
        if (restartAnimation || html !== lastOverlayHtml) {
            ui.overlayBody.className = 'fsv-overlay-body ov-' + layout.id;
            ui.overlayBody.innerHTML = html;
            lastOverlayHtml = html;
        }
    }

    function startTicker() {
        function tick() {
            var layout = findLayout(state.layoutId);
            if (layout && layout.live) renderOverlay(false);
            setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
        }
        tick();
    }

    function renderCaption() {
        var v = currentVideo(), l = findLayout(state.layoutId);
        ui.captionText.innerHTML =
            '<span class="fsv-dot"></span><span class="fsv-caption-title" dir="auto">' + esc(v ? v.title : 'No video') + '</span>' +
            (l ? '<span class="fsv-caption-chip">' + esc(l.name || l.id) + '</span>' : '');
    }

    /* -----------------------------------------------------------------
       13. Boot
       ----------------------------------------------------------------- */

    function init() {
        loadVideos();
        loadLayouts();
        state = sanitizeState(Store.load());
        Data.user_data = state;

        buildDom();
        bindToolbar();
        applyDisplay();
        loadVideo();
        renderOverlay(true);
        renderCaption();
        startTicker();
        ImageStore.onReady(debounce(function () { renderOverlay(false); }, 50));

        if ('ResizeObserver' in window) new ResizeObserver(fitVideo).observe(ui.screen);
        else window.addEventListener('resize', fitVideo);

        Store.save(state);
    }

    // Small public API for debugging and future extensions.
    window.FSV = {
        get state() { return state; },
        parseYouTube: parseYouTube,
        refresh: function () { applyDisplay(); loadVideo(); renderOverlay(true); renderCaption(); if (openPanelName) renderPanel(); },
        save: function () { Store.save(state); },
        reset: function () { Store.clear(); state = defaultState(); Data.user_data = state; this.refresh(); }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
