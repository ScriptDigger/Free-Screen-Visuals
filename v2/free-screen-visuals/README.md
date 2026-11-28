# Free-Screen-Visuals

پخش‌کننده‌ی ماژولار ویدئوی YouTube به‌عنوان پس‌زمینه، با Overlay قابل شخصی‌سازی و ذخیره‌ی تنظیمات در Cookie.

## ساختار فایل‌ها

```
index.html               ← بدون تغییر؛ فقط فایل‌ها را بارگذاری می‌کند
style/style.css          ← ظاهر رابط کاربری و پایه‌ی Overlay
scripts/embeded-links.js ← لیست ویدئوها (Data.embeded_links)
scripts/overlay-01.js    ← Countdown
scripts/overlay-02.js    ← Center text
scripts/overlay-03.js    ← Title (lower third)
scripts/overlay-04.js    ← Info panel
scripts/overlay-05.js    ← Clock
scripts/overlay-06.js    ← Logo (تصویر لوگو + عنوان؛ تا وقتی تصویری تنظیم نشده Placeholder نشان می‌دهد)
images/                  ← فایل‌های لوگوی خودتان را اینجا بگذارید
start-server.bat / .sh   ← اجرای وب‌سرور محلی
scripts/view.js          ← هسته: Toolbar، پنل‌ها، پخش ویدئو، رندر Overlay، Cookie
```

## اجرا

صفحه را حتماً از طریق وب‌سرور باز کنید، نه با دوبار کلیک روی `index.html`:

- Windows: روی `start-server.bat` دوبار کلیک کنید.
- macOS / Linux: `./start-server.sh`
- سپس `http://localhost:8000` (خودکار باز می‌شود). هر دو اسکریپت به Python نیاز دارند.

یا پوشه را روی هر هاستی (GitHub Pages، Netlify، …) آپلود کنید.

**چرا؟ Error 153:** YouTube فقط وقتی پخش می‌کند که مرورگر هدر HTTP Referer بفرستد. صفحه‌ای که با `file://` باز شده Referer ندارد و راهی برای اضافه کردنش نیست. برنامه در این حالت پیام راهنما نشان می‌دهد. روی http/https، برنامه `referrerpolicy` و پارامترهای `origin` و `widget_referrer` را خودش تنظیم می‌کند. اگر روی هاست هم خطای 153 دیدید، بررسی کنید سرور هدر `Referrer-Policy: no-referrer` نفرستد.

Chrome برای `file://` کوکی هم ذخیره نمی‌کند (برنامه آن موقع از localStorage استفاده می‌کند).

## اضافه کردن ویدئو

در `scripts/embeded-links.js` یک آیتم اضافه کنید:

```js
{ id: 'rain', title: 'Rain on window', youtube: 'https://youtu.be/XXXXXXXXXXX',
  channel: 'Channel name', channelUrl: 'https://www.youtube.com/@handle', start: 0, tags: ['Rain'] }
```

`youtube` می‌تواند شناسه‌ی ۱۱ حرفی یا هر نوع لینک YouTube باشد. کاربر هم می‌تواند از پنل Background لینک دلخواه اضافه کند (تا ۶ لینک، در Cookie).

## اضافه کردن Layout جدید

۱. فایل `scripts/overlay-06.js` را بسازید.
۲. یک خط `<script src="scripts/overlay-06.js"></script>` قبل از `view.js` به `index.html` اضافه کنید.
هسته نیازی به تغییر ندارد.

```js
Data.overlays.push({
    id: 'quote',                 // یکتا؛ کلاس .ov-quote روی خروجی قرار می‌گیرد
    name: 'Quote',
    icon: '❝',
    description: 'A centered quote.',
    live: false,                 // true = هر ثانیه دوباره رندر شود (ساعت، شمارش معکوس)

    defaults: { quote: 'Stay curious.', author: '' },   // یا تابعی که شیء برمی‌گرداند

    fields: [                    // کنترل‌های پنل Text به‌صورت خودکار ساخته می‌شوند
        { key: 'quote', label: 'Quote', type: 'textarea', maxLength: 300 },
        { key: 'author', label: 'Author', type: 'text' }
    ],

    style: { position: 'center', scale: 1.1 },          // پیش‌فرض‌های پنل Style برای این Layout

    css: '.ov-quote .q { font-size: 2em; }',            // CSS اختصاصی (خودکار تزریق می‌شود)

    render: function (s, h) {
        // s.text, s.style, s.display, s.video, s.now
        // h.esc, h.text, h.lines, h.num, h.countdown, h.time, h.date, h.parseDate
        return '<div class="q" dir="auto">' + h.text(s.text.quote) + '</div>';
    }
});
```

انواع field: `text`, `textarea`, `number`, `range`, `select`, `toggle`, `color`, `datetime`, `time`, `position`, `action`, `note`.
`showIf` می‌تواند شیء (`{ mode: 'timer' }`) یا تابع باشد. همیشه متن کاربر را با `h.esc` یا `h.text` درج کنید.

## Cookie

- نام: `fsv_n` + `fsv_0..n` (در صورت بزرگ بودن، داده چند تکه می‌شود؛ مخصوصاً برای متن فارسی).
- انقضا: ۳۶۵ روز، `SameSite=Lax`، و `Secure` روی https.
- داده‌ی نامعتبر یا نسخه‌ی قدیمی ← بارگذاری پیش‌فرض‌ها. هر مقدار جداگانه با schema اعتبارسنجی می‌شود.
- متن و Style برای هر Layout جداگانه ذخیره می‌شوند.

## میان‌برها

- `Esc` بستن پنل · `F` تمام‌صفحه
- Toolbar بعد از ۲٫۵ ثانیه بی‌حرکتی موس مخفی می‌شود (در تمام‌صفحه نشانگر موس هم مخفی می‌شود). برای برگرداندنش موس را به لبه‌ی بالای تصویر ببرید. وقتی پنل باز است مخفی نمی‌شود.
- در موبایل دکمه‌ی `•••` گوشه‌ی تصویر جای Hover را می‌گیرد.
- از کنسول: `FSV.state`, `FSV.reset()`

## انتشار روی GitHub Pages و SEO

آدرس `https://free-screen-visuals.github.io/` فقط وقتی کار می‌کند که:
۱. یک حساب یا Organization گیت‌هاب با نام دقیق **free-screen-visuals** داشته باشید،
۲. داخل آن یک Repository با نام **free-screen-visuals.github.io** بسازید و همه‌ی فایل‌های این پوشه را در ریشه‌اش بگذارید،
۳. در Settings → Pages، شاخه‌ی `main` و پوشه‌ی `/ (root)` را انتخاب کنید.

اگر آدرس دیگری استفاده کردید، `free-screen-visuals.github.io` را در `index.html`، `sitemap.xml`، `robots.txt` و `media/youtube-upload.txt` با آدرس جدید جایگزین کنید.

فایل‌های SEO:
- `index.html` — عنوان و توضیحات، canonical، Open Graph و Twitter Card، داده‌ی ساختاریافته (WebApplication، VideoObject، HowTo، FAQ)، و یک بخش معرفی و FAQ واقعی به انگلیسی و فارسی زیر پلیر که گوگل می‌تواند بخواند.
- `robots.txt`، `sitemap.xml` (با اطلاعات ویدئو)، `site.webmanifest` (نصب به‌صورت اپ روی گوشی و تلویزیون)
- `favicon.svg`، آیکون‌های PNG، `og-image.png` (تصویر پیش‌نمایش هنگام اشتراک لینک)
- `.nojekyll` — برای GitHub Pages
- `media/intro.mp4` + `media/intro-poster.jpg` — ویدئوی معرفی
- `media/youtube-upload.txt` — عنوان، توضیحات، تگ و فصل‌بندی آماده برای آپلود ویدئو در یوتیوب

بعد از انتشار:
۱. سایت را در Google Search Console اضافه کنید (تگ تأیید را جای کامنت داخل `<head>` بگذارید) و `sitemap.xml` را ثبت کنید.
۲. ویدئو را در یوتیوب آپلود کنید؛ بیشترین بازدید از جست‌وجوی یوتیوب می‌آید.
۳. لینک سایت را در About مخزن گیت‌هاب، شبکه‌های اجتماعی و انجمن‌های مرتبط (Reddit r/smarttv، r/digitalsignage، گروه‌های استریمرها) بگذارید. لینک از سایت‌های دیگر مهم‌ترین عامل رتبه در گوگل است.
