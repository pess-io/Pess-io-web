# Pessio

Marketing website for **Pessio** — independent project management for pharma and food manufacturers (CAPEX and operations ramp-up), founded by Yannick Pessers, Tilburg, Netherlands.

Live at [pess.io](https://pess.io).

## Stack

Plain, dependency-free HTML/CSS/JS. No framework, no build step, no package manager. Open `index.html` directly in a browser, or deploy the folder as-is to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages).

## Structure

```
/
index.html          One-page site: nav, hero, market context, positioning,
                     audience, services, why-pessio, about, contact, footer
css/styles.css       Design tokens + all styling
js/main.js           Page-load entrance, scroll reveal, scroll-scrub scene
                     engine, nav scroll state, count-up stats, mobile menu,
                     contact form
assets/              Favicons, touch icon, OG share image, web manifest
robots.txt
sitemap.xml
```

## Design

Ink/paper palette with a single signal-orange accent, Space Grotesk for display type paired with Inter for body copy — see the `:root` tokens at the top of `css/styles.css`.

Three sections are built as pinned, scroll-scrubbed "scenes" (hero, the positioning statement, and services) for a showcase-style scroll experience on desktop: each pins in place for extra scroll distance while its content transforms, driven by a small scroll-progress engine in `js/main.js` (`initScrollScenes`) that writes `--p` / `--lp` CSS custom properties consumed by `styles.css`. This is a progressive enhancement — the HTML baseline for all three is a plain, fully-legible, normal-flow section, and the pinning/scrubbing CSS only engages behind `html.scenes-active` (added by JS unless the visitor prefers reduced motion) *and* a `min-width: 861px` media query, so mobile and reduced-motion visitors always get the plain, fully accessible version.

## Local development

No build step. Serve the folder with any static file server, e.g.:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Contact form

The form in `#contact` posts to [Formspree](https://formspree.io). To go live:

1. Create a Formspree form and copy its endpoint ID.
2. In `index.html`, replace `YOUR_FORM_ID` in the `<form action="https://formspree.io/f/YOUR_FORM_ID">` attribute with your real ID.

Until that's configured, submitting the form falls back to opening a pre-filled `mailto:yannick@pess.io` in the visitor's email client, so the form works end to end either way. A visible `mailto:yannick@pess.io` link is also kept below the form as a permanent fallback.

## Regenerating the favicon / OG image

`assets/favicon.svg` is the source of truth for the logo mark (exact vector path, do not redraw). The raster assets (`favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `og-image.png`) were generated from that same path with a small Pillow script; regenerate them if the mark or brand colors ever change.

## Deployment checklist

- Update `sitemap.xml` / canonical + Open Graph URLs if the domain changes from `pess.io`.
- Confirm the Formspree endpoint is live (see above).
- Run a Lighthouse pass (targets: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 on mobile).
