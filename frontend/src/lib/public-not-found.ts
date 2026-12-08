import { themeBootstrap } from "@/lib/theme";

// A complete response before Next can stream headers. Content is static.
export const publicNotFoundHtml = `<!doctype html>
<html lang="en-NG">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Property unavailable | Kof’a</title>
  <script>${themeBootstrap}</script>
  <link rel="stylesheet" href="/assets/theme.css">
  <style>
    body { margin: 0; background: rgb(var(--canvas)); color: rgb(var(--ink)); font: 1rem/1.5 system-ui, sans-serif; }
    main { width: min(100% - 2.5rem, 75rem); margin-inline: auto; padding-block: 2rem; }
    h1 { font-size: clamp(1.9rem, 6vw, 2.5rem); letter-spacing: -0.035em; line-height: 1.12; margin: 2rem 0 1rem; }
    p { color: rgb(var(--muted)); }
    a { display: inline-flex; align-items: center; min-height: 44px; color: rgb(var(--primary)); }
    img { width: 120px; height: auto; }
    a:focus-visible { outline: 2px solid rgb(var(--primary)); outline-offset: 4px; }
  </style>
</head>
<body>
  <main id="main-content">
    <a href="/" aria-label="Kof’a home"><img src="/assets/kofa-logo.svg" alt="Kof’a"></a>
    <h1>This doorway leads elsewhere.</h1>
    <p>We couldn’t find that page.</p>
    <a href="/properties">Explore properties</a>
  </main>
</body>
</html>`;
