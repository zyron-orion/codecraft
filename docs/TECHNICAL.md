# مستندات فنی — CODECRAFT

نسخه ۱.۰.۰ · Windows 10/11 x64 · Electron 33 + React 18 + TypeScript 5

---

## ۱. معماری کلی

```
┌──────────────────────────────────────────────┐  Electron main (Node)
│ electron/main.cjs                            │  · پنجره بدون قاب
│  · BrowserWindow + preload (contextBridge)   │  · دیالوگ فایل، چاپ، کلیپ‌بورد
│  · IPC handlers (whitelisted)                │  · خواندن/نوشتن پایگاه داده
│  · CSP سخت‌گیرانه در حالت تولید               │  · اجازه دوربین (فقط media)
└───────────────▲──────────────────────────────┘
                │ window.cc.*  (IPC)
┌───────────────┴──────────────────────────────┐
│ Renderer (Chromium)                          │
│  React pages ── store.tsx (settings, toast)  │
│      │                                       │
│      ├── lib/payloads.ts   ساخت/اعتبارسنجی QR│
│      ├── lib/barcode.ts    فرمت‌ها و check    │
│      ├── lib/render.ts     رندر QR/بارکد      │
│      ├── lib/export.ts     PNG/SVG/PDF/چاپ    │
│      ├── lib/scanner.ts    zxing              │
│      ├── lib/db.ts         SQLite (sql.js)    │
│      └── lib/templates.ts  قالب‌ها            │
└──────────────────────────────────────────────┘
```

منطق تولید، اعتبارسنجی، ذخیره‌سازی و خروجی کاملاً از لایه نمایش جدا است؛ صفحات فقط state و فراخوانی این ماژول‌ها را انجام می‌دهند.

---

## ۲. سطح IPC

| کانال | جهت | کار |
| --- | --- | --- |
| `app:info` | invoke | نسخه‌ها، مسیر داده/دانلود/تصاویر |
| `app:open-path` / `app:open-external` | invoke | بازکردن پوشه یا لینک http(s) با اعتبارسنجی |
| `win:minimize` / `win:toggle-maximize` / `win:close` / `win:is-maximized` | invoke | کنترل پنجره بدون قاب |
| `dialog:save-file` / `dialog:open-file` / `dialog:open-dir` | invoke | دیالوگ‌های بومی |
| `file:write-binary` / `file:read-binary` / `file:read-text` | invoke | فقط مسیر مطلق؛ نوشتن با ساخت پوشه |
| `db:load` / `db:save` / `db:size` | invoke | بایت‌های SQLite (base64) با نوشتن اتمی (`tmp` + `rename`) |
| `clipboard:write-image` | invoke | کپی تصویر PNG |
| `print:html` | invoke | چاپ HTML در پنجره مخفی با `webPreferences.javascript=false` |
| `backup:create` / `backup:restore` | invoke | فایل `.ccbackup` |

تنظیمات امنیتی renderer: `contextIsolation: true`، `nodeIntegration: false`، `sandbox: false` (برای preload)، `setWindowOpenHandler` مسدود و `will-navigate` محدود به باندل خودی.

**CSP تولید:**
`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`

اجازه دوربین فقط برای origin خود برنامه و فقط `media`؛ درخواست‌های دیگر رد می‌شوند.

---

## ۳. مدل داده (SQLite)

```sql
settings(key TEXT PRIMARY KEY, value TEXT)          -- JSON
codes(id TEXT PK, kind, format, name, content, payload, barcode_text,
      style, thumb, favorite, tags, source, created_at, updated_at)
scans(id TEXT PK, format, content, created_at)
templates(id TEXT PK, name, style, created_at)
```

- `payload` برای QR: JSON کامل فرم (برای بازگرداندن دقیق حالت ویرایشگر).
- `style` : JSON پیکربندی طراحی (رنگ‌ها، شکل‌ها، لوگو، margin، ECL، اندازه).
- `thumb` : PNG بندانگشتی ۱۶۸ پیکسلی به‌صورت data URL تا کتابخانه بدون رندر مجدد سریع باشد.
- ایندکس‌ها روی `codes.updated_at`، `codes.kind` و `scans.created_at`.
- نوشتن روی دیسک با debounce ۵۰۰ms و flush نهایی هنگام بستن پنجره (`beforeunload`).

موتور SQLite از `sql.js` (asm.js) استفاده می‌کند: بدون کامپایل بومی، با فایل واقعی `.db` که با هر ابزار SQLite قابل بازکردن است.

---

## ۴. موتورهای تولید و اسکن

| کار | کتابخانه | نکته |
| --- | --- | --- |
| QR (سبک‌دهی، لوگو، گرادیان) | `qr-code-styling` 1.8 | `errorCorrectionLevel` و `margin` مستقیماً از تنظیمات |
| بارکد (۱۰ فرمت) | `bwip-js` 4.5 | `barcolor`/`backgroundcolor`؛ برای پس‌زمینه شفاف، آلفای پیکسل‌های سفید صفر می‌شود |
| اسکن | `@zxing/browser` 0.1.5 + `@zxing/library` 0.21 | hints شامل QR/DataMatrix/PDF417/Aztec/Code128/39/EAN/UPC/ITF/Codabar و TRY_HARDER |
| PDF | `jsPDF` 2.5 | برگه برچسب با شبکه cols×rows و برش تصویر |
| ZIP | `JSZip` 3.10 | فشرده‌سازی DEFLATE |
| CSV / XLSX | `PapaParse` / `SheetJS` | فقط داده؛ `cellFormula:false`, `cellHTML:false` |

رقم کنترلی: پیاده‌سازی GS1 mod-10 (وزن‌های ۳ و ۱ از راست) برای EAN-13/8، UPC-A/E و ITF-14؛ UPC-E با الگوریتم گسترش به UPC-A برای محاسبه رقم کنترلی.

---

## ۵. گردش خروجی

`ExportTarget{kind, content, style, formatId, showText}` → `renderTargetBlob()` (PNG/SVG/JPEG) یا رستر ۱۰۲۴ پیکسلی برای PDF → `saveBlob()`:

- در Electron: دیالوگ بومی → `file:write-binary` (base64) → نوشتن اتمی.
- در مرورگر (حالت توسعه): `Blob` + لینک دانلود.

SVG از `getRawData('svg')` خود کتابخانه می‌آید (برداری واقعی، بدون رستر جاسازی‌شده). برای بارکد، `bwip-js.toSVG()` استفاده می‌شود.

---

## ۶. رابط کاربری

- `styles.css` یک سیستم طراحی کامل با توکن‌های CSS برای دو تم (`[data-theme=dark|light]`).
- پوسته «atelier»: مستهد افقی (لوگو، ناوبری متنی با آندرلاین طلایی، جست‌وجو/تاریخچه/زبان/تم،
  کنترل پنجره در سمت راست) و به‌جای سایدبار قبلی استفاده می‌شود.
- استودیو دو بخش دارد: بازرس (inspector) با سه تب «محتوا / طراحی / خروجی» و بدنه‌ای که خودش اسکرول
  می‌شود تا دکمه طلایی «تولید کد» همیشه در دید بماند؛ و یک کارت «میزکار» شامل پلیت پیش‌نمایش با
  سایه پلینث، پنل مشخصات زنده (فرمت، اندازه، ECL، حاشیه، خروجی)، نوار قالب‌ها و قفسه کدهای اخیر.
- RTL/LTR واقعی: `dir` روی `<html>` از زبان تنظیمات می‌آید؛ مستهد عمداً LTR است تا کنترل پنجره در
  سمت راست بماند، ولی برچسب‌ها و متن‌ها فارسی و راست‌چین هستند.
- تایپوگرافی سه‌گانه: Vazirmatn برای رابط فارسی، Cormorant Garamond برای نمایش لاتین/اعداد،
  JetBrains Mono برای برچسب‌های ریز فنی (همه بومی بسته‌بندی شده، بدون CDN).
- آیکون‌ها: lucide-react.
- تمام دکمه‌ها رفتار واقعی دارند؛ حالت خالی/خطا/بارگذاری طراحی شده است.

---

## ۷. عملکرد

- رندر QR با اندازه ۷۲۰ پیکسل برای پیش‌نمایش و مقیاس CSS به اندازه کارت (بدون رندر مجدد در تغییر اندازه پنجره).
- تولید گروهی به‌صورت حلقه async با `await` دوره‌ای (هر ۶ ردیف) تا UI قفل نشود؛ امکان لغو با یک پرچم.
- کتابخانه با صفحه‌بندی تدریجی (۶۰ رکورد در هر بار).
- باندل تولیدی ~۳.۸MB (شامل sql.js asm، xlsx، jsPDF) — برای دسکتاپ آفلاین مناسب است.

---

## ۸. تست‌های انجام‌شده

| تست | روش | نتیجه |
| --- | --- | --- |
| تولید و بازخوانی ۹ فرمت بارکد | رندر با bwip-js و اسکن خروجی با zxing در همان نشست | EAN-13، EAN-8، UPC-A، Code 128، Code 39، ITF، Codabar، PDF417، Data Matrix ✓ |
| UPC-E | تولید ✓ / بازخوانی با zxing ✗ (محدودیت کتابخانه) | مستند شد |
| اعتبارسنجی رقم کنترلی | EAN-13 با رقم اشتباه | خطا با نمایش رقم صحیح ✓ |
| اسکن QR از تصویر | خروجی خود برنامه → `decodeImageFile` | متن و نوع `QR_CODE` ✓ |
| تولید → ذخیره → کتابخانه | هارنس E2E روی Electron | ۱ کارت در استودیو و کتابخانه ✓ |
| خروجی PNG | دیالوگ استاب‌شده | فایل ۱۶.۹KB نوشته شد ✓ |
| تولید گروهی CSV | ۴ ردیف، خروجی ZIP | `CODECRAFT-batch-*.zip` ۲۹.۸KB با ۴ تصویر ✓ |
| CSP تولید | بارگذاری باندل با همان هدر CSP | بدون خطای کنسول، QR رندر شد ✓ |
| اجرای بسته نهایی | `win-unpacked` و `Portable.exe` | پنجره با عنوان CODECRAFT بالا آمد ✓ |
| تم روشن/تاریک، RTL/LTR | بررسی تصویری هر صفحه | ✓ |

---

## ۹. ساخت نسخه نهایی

```powershell
npm run build                     # dist/
npx electron-builder --win --dir  # release/win-unpacked
# برندسازی exe (تنها روی سیستم‌هایی که اجازه symlink ندارند لازم است):
# rcedit را از github.com/electron/rcedit/releases دانلود کنید
rcedit-x64.exe release\win-unpacked\CODECRAFT.exe --set-icon build\icon.ico ...
npx electron-builder --win nsis portable --prepackaged release\win-unpacked
```

**نکته محیطی:** در ویندوز بدون دسترسی ادمین/Developer Mode، استخراج `winCodeSign` (که شامل symlinkهای macOS است) شکست می‌خورد. به همین دلیل `win.signAndEditExecutable=false` تنظیم شده و آیکون/متادیتا با `rcedit` روی خروجی `--dir` اعمال و سپس نصب‌کننده از همان پوشه ساخته می‌شود. این کار فقط روی زمان ساخت اثر دارد و روی محصول نهایی اثری ندارد.

---

## ۱۰. مسیر توسعه بعدی

- جایگزینی پوسته Electron با Tauri 2 (منطق `src/lib` بدون تغییر) در صورت نصب Rust/MSVC.
- اصلاح ردیف‌های نامعتبر در تولید گروهی (ویرایش درجا + تولید مجدد همان ردیف‌ها).
- امضای دیجیتال EV برای حذف هشدار SmartScreen.
- پشتیبانی از تاریخچه نسخه‌ها برای هر کد (undo).
