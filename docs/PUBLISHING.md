# انتشار پروژه روی گیت‌هاب

این فایل مراحل دقیق push، ساخت ریلیز و انتشار نسخه را برای این مخزن توضیح می‌دهد.
همه دستورها از پوشه پروژه (`D:\اپلیکیشن`) اجرا می‌شوند.

---

## ۰. وضعیت فعلی مخزن

- مخزن محلی ساخته شده، شاخه اصلی `main` است.
- یک کامیت اولیه و تگ `v1.0.0` (annotated) ساخته شده است.
- `.gitignore` آماده است: `node_modules/`، `dist/`، `release/` و فایل‌های موقت commit نمی‌شوند.
- `package-lock.json` برای `npm ci` در CI اضافه شده است.
- ورک‌فلوها: `.github/workflows/ci.yml` (تست بیلد) و `.github/workflows/release.yml` (انتشار).

---

## ۱. ساخت مخزن روی گیت‌هاب

از رابط وب: **New repository** → نام `codecraft` → **Public** یا **Private** → بدون README/`.gitignore`
(چون از قبل داریم) → Create.

یا با GitHub CLI:

```powershell
gh auth login
gh repo create codecraft --public --source . --remote origin --push
```

اگر از رابط وب ساخته‌اید:

```powershell
git remote add origin https://github.com/<USERNAME>/codecraft.git
git push -u origin main
git push origin --tags
```

> اگر هویت کامیت را می‌خواهید به نام خودتان باشد:
> ```powershell
> git config user.name "Your Name"
> git config user.email "you@example.com"
> git commit --amend --reset-author --no-edit
> git tag -f -a v1.0.0 -m "CODECRAFT 1.0.0"
> ```

---

## ۲. انتشار نسخه (Release)

با push کردن تگ، ورک‌فلوی `Release` روی `windows-latest` اجرا می‌شود و:

1. `npm ci` و `npm run typecheck` و `npm run build`
2. ساخت نصب‌کننده NSIS و نسخه پرتابل با `electron-builder`
3. ساخت `SHA256SUMS.txt`
4. ساخت GitHub Release با یادداشت‌های خودکار و پیوست فایل‌ها

```powershell
git tag v1.1.0            # اگر تگ را از دست داده‌اید
git push origin v1.1.0
```

اگر می‌خواهید بدون تگ هم یک نسخه بسازید: تب **Actions** → workflow «Release» →
**Run workflow** و نام تگ موجود را وارد کنید.

### آپلود دستی (بدون CI)

اگر نمی‌خواهید منتظر بیلد بمانید، فایل‌های ساخته‌شده محلی را به Release اضافه کنید:

```powershell
# ساخت محلی (روی این سیستم به دلیل نبود دسترسی symlink از اسکریپت استفاده کنید)
powershell -ExecutionPolicy Bypass -File scripts\build-release.ps1
```

سپس در صفحه Releases → **Draft a new release** → تگ `v1.0.0` → آپلود:

- `release\CODECRAFT-Setup-1.1.0.exe`
- `release\CODECRAFT-Portable-1.1.0.exe`
- `release\CODECRAFT-Setup-1.1.0.exe.blockmap` (اختیاری)
- `SHA256SUMS.txt` (با `Get-FileHash` بسازید)

---

## ۳. نسخه‌های بعدی

```powershell
npm version patch          # 1.1.0 → 1.1.1 (package.json + تگ محلی)
git push --follow-tags
```

برای تغییرات بزرگ‌تر `minor` و برای ناسازگاری `major`. عنوان تگ باید با `v` شروع شود تا ورک‌فلو
اجرا شود.

---

## ۴. امضای دیجیتال (اختیاری، حذف هشدار SmartScreen)

یک گواهی Code Signing (EV یا OV) تهیه کنید و در **Settings → Secrets and variables → Actions**:

| Secret | مقدار |
| --- | --- |
| `CSC_LINK` | محتوای base64 فایل `.pfx` یا لینک آن |
| `CSC_KEY_PASSWORD` | رمز فایل pfx |

سپس در ورک‌فلو `signAndEditExecutable=true` را حفظ کنید (همین حالا فعال است) و خط
`CSC_IDENTITY_AUTO_DISCOVERY: 'false'` را حذف کنید تا electron-builder امضا کند.

---

## ۵. تنظیمات پیشنهادی مخزن

- **About**: description کوتاه + topics: `qr-code`, `barcode`, `electron`, `react`, `typescript`,
  `windows`, `desktop-app`, `offline`, `persian`
- **Releases**: تگ `v1.1.0` را به‌عنوان latest نگه دارید
- **Issues**: قالب گزارش باگ در `CONTRIBUTING.md` توضیح داده شده است
- **Actions**: دسترسی پیش‌فرض `GITHUB_TOKEN` کافی است (ورک‌فلو `contents: write` را خودش اعلام می‌کند)
- **Social preview**: از `docs/screenshots/studio-dark.png` استفاده کنید

---

## ۶. چک‌لیست قبل از انتشار عمومی

- [ ] `npm run typecheck` و `npm run build` بدون خطا
- [ ] `npm start` اجرا و هر پنج صفحه بررسی شود
- [ ] نسخه نصب‌شدنی روی یک ویندوز تمیز نصب و اجرا شود
- [ ] حذف برنامه از Settings → Apps بدون باقی‌مانده
- [ ] `CHANGELOG.md` و شماره نسخه هم‌خوان باشند
- [ ] اسکرین‌شات‌های README به‌روز باشند
- [ ] فایل `.ccbackup` بازیابی شود
- [ ] محدودیت‌های شناخته‌شده (UPC-E و امضای دیجیتال) در README ذکر شده باشند
