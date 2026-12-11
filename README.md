# اقرأ — refactored build

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies to install.

## Structure

```
index.html          markup only (no inline <style>, no inline <script>, no onclick=)
css/style.css       all styling, including the three themes (default dark / light / green)
js/app.js           all behaviour
screenshots/        phone (360px, 320px) and desktop (1440px) screenshots
```

## Running it

- Locally: open `index.html` directly in a browser, or serve the folder.
- GitHub Pages: upload these files to the repository root, keeping the `css/` and `js/` folders. The paths are relative (`css/style.css`, `js/app.js`), so Pages serves it unchanged.

The app still needs a network connection for the Quran text (`api.quran.com`) and the recitation audio (`cdn.islamic.network`), exactly as before.

## What changed

Nothing about the content: every surah name, verse, label, dhikr phrase and the 15-day khatma plan are byte-identical to the previous version, and the verse text still comes from the same API with the same fields.

- Split into `index.html` + `css/style.css` + `js/app.js`.
- Inline styles and inline `onclick=` handlers removed; the same CSS now lives in the stylesheet and the handlers are attached in `app.js`.
- Position is remembered in `localStorage`: the last surah or khatma day opens again on reload, at the same scroll position. Font size is remembered too.
- Phone: viewport meta, every button/tap target at least 44x44, no horizontal scrolling at 320px or 360px, title on its own row on narrow screens, juz/hizb bar stays visible while scrolling.
- Accessibility: real `<button>` elements, visible focus ring, `aria-label` on the icon-only buttons, `aria-pressed` on the khatma days, the closed menu is no longer focusable, `Escape` closes the menu, `prefers-reduced-motion` respected.
- Colours: text on accent colours is now a per-theme token (`--on-accent`) so the light and green themes stay legible, and form controls follow the active theme.
- Loading and error states: if the API call fails the reader shows a retry button instead of staying on "جاري التحميل...".

## Known, left as-is on purpose

- The background video source `2711127-uhd_3840_2160_24.mp4.mp4` is not in the repository, so the browser silently skips it. Add the file next to `index.html` and it plays again.
- The "ختمات كاملة" counter only changes in `finishKhatmaDay()`, which nothing calls. That was already the case before; behaviour was kept identical.
- `<audio id="tapSound">` is never played by the script. It was kept, with `preload="none"` so it no longer downloads an unused file on every page load.
