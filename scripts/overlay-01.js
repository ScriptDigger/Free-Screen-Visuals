/* =====================================================================
   Layout 01 — Countdown
   Big countdown to a date & time, or a simple minutes timer.
   ===================================================================== */

(function () {

    function localInputValue(date) {
        var pad = function (n) { return String(n).padStart(2, '0'); };
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
            'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
    }

    Data.overlays.push({
        id: 'countdown',
        name: 'Countdown',
        icon: '⏱',
        description: 'Large timer to a date or for N minutes.',
        live: true, // re-render every second

        defaults: function () {
            var target = new Date(Date.now() + 24 * 3600 * 1000);
            target.setMinutes(0, 0, 0);
            return {
                mode: 'datetime',
                target: localInputValue(target),
                minutes: 10,
                timerStart: Date.now(),
                title: 'Starting soon',
                subtitle: '',
                doneText: "We're live!",
                showLabels: true,
                labels: 'Days, Hours, Minutes, Seconds'
            };
        },

        fields: [
            { key: 'mode', label: 'Count down to', type: 'select', options: [['datetime', 'A date & time'], ['timer', 'A number of minutes']] },
            { key: 'target', label: 'Date & time', type: 'datetime', showIf: { mode: 'datetime' } },
            { key: 'minutes', label: 'Minutes', type: 'number', min: 1, max: 1440, step: 1, showIf: { mode: 'timer' } },
            {
                key: 'restart', label: 'Start / restart timer', type: 'action', showIf: { mode: 'timer' },
                action: function () { return { timerStart: Date.now() }; }
            },
            { key: 'title', label: 'Title (above)', type: 'text', maxLength: 120 },
            { key: 'subtitle', label: 'Subtitle (below)', type: 'text', maxLength: 160 },
            { key: 'doneText', label: 'Text when finished', type: 'text', maxLength: 120 },
            { key: 'showLabels', label: 'Show unit labels', type: 'toggle' },
            { key: 'labels', label: 'Unit labels', type: 'text', maxLength: 80, hint: 'Comma separated: days, hours, minutes, seconds', showIf: { showLabels: true } }
        ],

        style: { position: 'center', scale: 1, weight: '700', animation: 'fade' },

        render: function (s, h) {
            var t = s.text;
            var target = t.mode === 'timer'
                ? (+t.timerStart || Date.now()) + (+t.minutes || 0) * 60000
                : h.parseDate(t.target);

            var head = t.title ? '<div class="cd-title" dir="auto">' + h.esc(t.title) + '</div>' : '';
            var foot = t.subtitle ? '<div class="cd-sub" dir="auto">' + h.esc(t.subtitle) + '</div>' : '';

            if (!isFinite(target)) {
                return head + '<div class="cd-hint">Set a date in Text → Date & time</div>' + foot;
            }

            var c = h.countdown(target, s.now.getTime());
            if (c.done) {
                return '<div class="cd-done" dir="auto">' + h.esc(t.doneText || '00:00') + '</div>' + foot;
            }

            var labels = String(t.labels || '').split(/[,،]/).map(function (x) { return x.trim(); });
            var units = [];
            if (c.days > 0) units.push([c.days, labels[0]]);
            if (c.days > 0 || c.hours > 0) units.push([c.hours, labels[1]]);
            units.push([c.minutes, labels[2]], [c.seconds, labels[3]]);

            var digits = units.map(function (u, i) {
                return (i ? '<span class="cd-sep">:</span>' : '') +
                    '<span class="cd-unit"><span class="cd-num">' + h.num(u[0], 2) + '</span>' +
                    (t.showLabels && u[1] ? '<span class="cd-lbl">' + h.esc(u[1]) + '</span>' : '') + '</span>';
            }).join('');

            return head + '<div class="cd-digits" dir="ltr">' + digits + '</div>' + foot;
        },

        css: [
            '.ov-countdown .cd-title { font-size: .8em; font-weight: 500; opacity: .92; margin-bottom: .35em; letter-spacing: -.01em; }',
            '.ov-countdown .cd-digits { display: inline-flex; align-items: flex-start; gap: .12em; font-variant-numeric: tabular-nums; }',
            '.ov-countdown .cd-unit { display: inline-flex; flex-direction: column; align-items: center; }',
            '.ov-countdown .cd-num { font-size: 3.4em; line-height: 1; letter-spacing: -.03em; }',
            '.ov-countdown .cd-sep { font-size: 3.4em; line-height: .95; opacity: .55; color: var(--ov-accent); }',
            '.ov-countdown .cd-lbl { margin-top: .5em; font-size: .36em; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; opacity: .75; }',
            '.ov-countdown .cd-sub { margin-top: .6em; font-size: .62em; font-weight: 400; opacity: .85; }',
            '.ov-countdown .cd-done { font-size: 2.6em; line-height: 1.05; letter-spacing: -.02em; }',
            '.ov-countdown .cd-hint { font-size: .6em; opacity: .7; }'
        ].join('\n')
    });

})();
