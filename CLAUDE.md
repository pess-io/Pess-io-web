# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The Pessio marketing site: a single-page, dependency-free HTML/CSS/JS static site for an independent project management consultancy (CAPEX and operations ramp-up for pharma and food manufacturers). No framework, no build tooling, no package manager — this is intentional (see "Constraints" below), not an oversight.

## Commands

There is no build/lint/test tooling in this repo. Development is:

```
python3 -m http.server 8000   # serve the folder, then open localhost:8000
```

Any static file server works equally well (`npx serve`, VS Code Live Server, etc.) — `index.html` also opens correctly directly from the filesystem.

To regenerate the favicon/OG raster assets from the vector logo mark, see the Pillow script referenced in `README.md`.

## Architecture

Everything lives in three files plus assets:

- **`index.html`** — the entire page, in section order (hero → market-context strip → positioning statement → who-this-is-for → services → why-pessio → about → contact → footer). All copy is final/approved — see "Copy is locked" below.
- **`css/styles.css`** — design tokens as CSS custom properties on `:root` (`--ink`, `--paper`, `--signal`, etc. — see the file header), then styles grouped in the same order as the page sections, then a shared motion block, then the scene-enhancement block, then responsive breakpoints, then a `prefers-reduced-motion` override at the bottom that must win against everything above it.
- **`js/main.js`** — one IIFE, one `init*` function per concern (page-load entrance, scroll reveal, scroll-scrub scenes, nav scroll state, active-nav tracking, count-up, mobile menu, contact form), all wired up from a single `DOMContentLoaded` listener at the bottom. No external dependencies.

### The motion system (the part that's easy to break by touching one file only)

Two layers work together, and both have to stay accessible on their own:

**1. Reveal-once motion (all non-scene sections)**

- **Page load**: `js/main.js` adds `.loaded` to `<body>` on a double `requestAnimationFrame`. CSS elements with `.reveal-onload` (hero content) are hidden (opacity, translateY, and a blur/scale-in) until `body.loaded` is present, then transition in with a per-element `transition-delay` set by `data-onload-order="N"` in the HTML.
- **Scroll reveal**: any element with class `.reveal` starts hidden in CSS (opacity 0, translateY + scale-down + blur) and is switched to `.in-view` once by an `IntersectionObserver` in `initScrollReveal()` — it stops observing after the first reveal, so this never re-triggers.
- **Active nav tracking**: `initActiveNavTracking()` watches every `main section[id]` with an `IntersectionObserver` keyed to the vertical center of the viewport (`rootMargin: '-45% 0px -50% 0px'`) and toggles `.active` on whichever nav link (desktop or mobile) matches the section currently there.

**2. Scroll-scrub scenes (hero, positioning, services only)** — the showcase-style pinned sections. `initScrollScenes()` computes a 0–1 scroll progress per `*-scene` wrapper (`sceneProgress()`) and writes it to `--p` on the scene element; `styles.css` consumes it for transforms/opacity. Two derived helpers build on that: `setCumulativeProgress()` gives the positioning statement's `.line` spans a dedicated slice of the scroll range each, ramping 0→1 and *staying* at 1 once passed (so revealed text stays lit); `setPanelProgress()` cross-fades the services `.service-panel`s so only one peaks at a time. **This is a progressive enhancement, not the baseline** — the HTML for all three sections is a plain, fully-legible, normal-flow section by default, and the pinning/scrubbing CSS only activates behind `html.scenes-active` (added by JS unless `prefers-reduced-motion` is set) *and* a `min-width: 861px` media query in `styles.css`. Never make content depend on a scene actually running — mobile and reduced-motion visitors must see the exact same words with no pinning at all.

Both layers are neutralized under `prefers-reduced-motion: reduce`: JS skips `initScrollScenes()` entirely and animates count-ups straight to their final value; CSS forces full opacity / no transform / no blur on `.reveal`/`.reveal-onload`, forces every `.line` and `.service-panel` fully visible, and the scene-enhancement block simply never matches (no `scenes-active` class was added). When changing any animation, update the reduced-motion path in the same change, not as a follow-up.

Count-up stats (`.count-up`) are fully data-driven (`data-count-to`, `data-decimals`, `data-prefix`, `data-suffix`) — add a new animated stat by adding those attributes, not by writing new JS.

### Contact form

`#contact-form` posts to a Formspree endpoint hardcoded in `index.html`'s `action` attribute. `js/main.js`'s `initContactForm()` checks whether that endpoint still contains the placeholder `YOUR_FORM_ID`; if so, it builds a `mailto:` link from the filled-in fields instead of submitting, so the form works end-to-end before a real backend is wired up. Keep this fallback behavior if you change the backend — don't make submission fail silently when unconfigured. The hidden `_gotcha` field is a honeypot: any non-empty value there means treat the submission as spam and stop, without hitting the network.

## Constraints (do not change without checking first)

- **No framework, no build step.** The site must keep working by opening `index.html` directly or serving the folder as static files. Don't add bundlers, npm dependencies, or a JS framework.
- **Copy is locked.** All visible page text was approved separately and is reproduced verbatim from the project brief. Don't reword, shorten, or "improve" copy in `index.html` — treat wording changes as content decisions, not code cleanup.
- **Design tokens are locked.** The ink/paper/signal-orange palette and type scale in `css/styles.css` (`:root`) are the approved brand system — don't introduce new colors or swap the type pairing (Space Grotesk for headings/nav/buttons/eyebrows, Inter for body) without checking first.
- **The logo mark is an exact vector.** The SVG path (in `index.html`'s inline `<svg>` instances and in `assets/favicon.svg`) must stay byte-identical everywhere it's reused (nav, footer, favicon) — don't redraw or simplify it.
- **One page.** No CMS, no additional routes/pages, no analytics/tracking scripts, unless explicitly asked for.
