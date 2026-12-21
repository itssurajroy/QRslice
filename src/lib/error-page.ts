/**
 * Last-resort HTML error page, rendered by the server when React
 * itself cannot boot. It must stay dependency-free (no fonts, no
 * images, no scripts beyond reload) but still look like QRslice:
 * same pale violet ground, white card, ink text and primary action
 * as the React ErrorView in components/states/StateViews.
 */
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load | QRslice</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <style>
      * { box-sizing: border-box; }
      body { font: 15px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; background: #f4f1ff; color: #17142b; display: grid; place-items: center; min-height: 100dvh; margin: 0; padding: 1rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; background: #fff; border: 1px solid #e4deff; border-radius: 1.5rem; padding: 2rem 1.5rem; box-shadow: 0 12px 32px -16px rgba(23,20,43,.18); }
      .motif { width: 4.5rem; height: 4.5rem; margin: 0 auto 1rem; }
      .eyebrow { display: inline-block; background: #eeeafe; color: #4328d9; border-radius: 999px; padding: .25rem .75rem; font-size: .72rem; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
      h1 { font-size: 1.6rem; line-height: 1.15; letter-spacing: -.02em; margin: .75rem 0 .5rem; }
      p { color: #4b4566; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: .6rem; justify-content: center; flex-wrap: wrap; }
      a, button { min-height: 2.75rem; display: inline-flex; align-items: center; justify-content: center; padding: .65rem 1.25rem; border-radius: 999px; font: inherit; font-weight: 800; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      a:focus-visible, button:focus-visible { outline: 3px solid rgba(87,56,245,.45); outline-offset: 2px; }
      .primary { background: #5738f5; color: #fff; }
      .primary:hover { background: #4328d9; }
      .secondary { background: #fff; color: #4328d9; border-color: #ddd3ff; }
      .secondary:hover { background: #eeeafe; }
      .report { display: inline-flex; margin-top: 1rem; color: #4328d9; font-weight: 700; }
    </style>
  </head>
  <body>
    <main class="card">
      <svg class="motif" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <rect x="0" y="0" width="16" height="16" rx="2.4" fill="#f7f5ff"/>
        <rect x="0.6" y="0.6" width="7" height="7" rx="1.6" fill="#17142b"/><rect x="1.6" y="1.6" width="5" height="5" rx="1.1" fill="#fff"/><rect x="2.6" y="2.6" width="3" height="3" rx="0.8" fill="#5738f5"/>
        <rect x="8.4" y="0.6" width="7" height="7" rx="1.6" fill="#17142b"/><rect x="9.4" y="1.6" width="5" height="5" rx="1.1" fill="#fff"/><rect x="10.4" y="2.6" width="3" height="3" rx="0.8" fill="#5738f5"/>
        <rect x="0.6" y="8.4" width="7" height="7" rx="1.6" fill="#17142b"/><rect x="1.6" y="9.4" width="5" height="5" rx="1.1" fill="#fff"/><rect x="2.6" y="10.4" width="3" height="3" rx="0.8" fill="#5738f5"/>
        <rect x="9" y="9" width="1" height="1" fill="#17142b"/><rect x="11" y="10" width="1" height="1" fill="#17142b"/><rect x="10" y="12" width="1" height="1" fill="#17142b"/><rect x="13" y="13" width="2" height="2" rx="0.5" fill="#d946ef"/>
      </svg>
      <span class="eyebrow">Something went wrong</span>
      <h1>This page didn't load.</h1>
      <p>That is on us, not you. Try again in a moment, or head back home.</p>
      <div class="actions">
        <button class="primary" type="button" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
      <a class="report" href="/contact">Report this</a>
    </main>
  </body>
</html>`;
}
