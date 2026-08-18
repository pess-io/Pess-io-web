/* ==========================================================================
   Pessio — main.js
   Vanilla JS, no dependencies. Drives: page-load entrance, scroll reveal,
   the pinned scroll-scrub scenes (hero / positioning / services), nav
   scroll state + active-link tracking, count-up stats, mobile menu, and
   the contact form. Everything here is inert under prefers-reduced-motion.
   ========================================================================== */

(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------------
     Page-load entrance
     -------------------------------------------------------------------- */
  function initPageLoadEntrance() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.body.classList.add('loaded');
      });
    });
  }

  /* ---------------------------------------------------------------------
     Scroll reveal — reveals each .reveal element once, then stops watching it
     -------------------------------------------------------------------- */
  function initScrollReveal() {
    var targets = document.querySelectorAll('.reveal');
    if (!targets.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------------------------------------------------------------
     Scroll-scrub scenes — hero (pin + scale/fade), positioning (line-by-
     line reveal), services (cross-fading panel switcher). Each tall
     ".*-scene" wrapper pins a child for extra scroll distance (CSS,
     gated behind html.scenes-active + a min-width media query); this
     loop just computes 0-1 progress per scene and writes it to CSS
     custom properties that styles.css consumes. Skipped entirely under
     reduced motion, so the custom properties simply stay unset and the
     (also skipped) pinning CSS never engages.
     -------------------------------------------------------------------- */
  function sceneProgress(el, viewportH) {
    var rect = el.getBoundingClientRect();
    var total = rect.height - viewportH;
    if (total <= 0) return 1;
    return Math.min(Math.max(-rect.top / total, 0), 1);
  }

  // Cumulative reveal: each item gets its own slice of the scroll range,
  // ramps 0-1 across that slice, and stays at 1 once passed. Used for the
  // positioning statement's lines, which should stay lit once read.
  function setCumulativeProgress(items, p) {
    var n = items.length;
    items.forEach(function (item, i) {
      var start = i / n;
      var end = (i + 1) / n;
      var lp = (p - start) / (end - start);
      lp = Math.min(Math.max(lp, 0), 1);
      item.style.setProperty('--lp', lp.toFixed(3));
    });
  }

  // Cross-fade: each item peaks at 1 in the center of its own slice and
  // fades back to 0 for its neighbors' slices. Used for the services
  // panel switcher, where only one panel should read as "active".
  function setCrossfadeProgress(items, p) {
    var n = items.length;
    var activeIndex = Math.min(Math.floor(p * n), n - 1);
    items.forEach(function (item, i) {
      var center = (i + 0.5) / n;
      var span = 1 / n;
      var dist = (p - center) / span; // signed: negative = not yet active, positive = past
      var lp = Math.min(Math.max(1 - Math.abs(dist) * 1.5, 0), 1);
      // Slide the not-yet-active panel up from below and the past panel up
      // and away, rather than leaving both pinned in the same spot — keeps
      // overlapping text from reading as a pixel-stacked blur mid-crossfade.
      var dy = Math.max(Math.min(-dist * 40, 40), -40);
      item.style.setProperty('--lp', lp.toFixed(3));
      item.style.setProperty('--dy', dy.toFixed(1));
    });
    return activeIndex;
  }

  function initScrollScenes() {
    if (prefersReducedMotion) return;

    var heroScene = document.querySelector('.hero-scene');
    var linesScene = document.querySelector('.positioning-scene');
    var lineItems = linesScene ? Array.prototype.slice.call(linesScene.querySelectorAll('.line')) : [];
    var panelsScene = document.querySelector('.services-scene');
    var panelItems = panelsScene ? Array.prototype.slice.call(panelsScene.querySelectorAll('.service-panel')) : [];
    var dots = panelsScene ? Array.prototype.slice.call(panelsScene.querySelectorAll('.service-dot')) : [];

    if (!heroScene && !linesScene && !panelsScene) return;

    var ticking = false;

    function update() {
      ticking = false;
      var vh = window.innerHeight;

      if (heroScene) {
        heroScene.style.setProperty('--p', sceneProgress(heroScene, vh).toFixed(3));
      }
      if (linesScene && lineItems.length) {
        setCumulativeProgress(lineItems, sceneProgress(linesScene, vh));
      }
      if (panelsScene && panelItems.length) {
        var activeIndex = setCrossfadeProgress(panelItems, sceneProgress(panelsScene, vh));
        dots.forEach(function (dot, i) {
          dot.setAttribute('data-active', i === activeIndex ? 'true' : 'false');
        });
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }

  /* ---------------------------------------------------------------------
     Nav scroll state (transparent -> solid past 8px)
     -------------------------------------------------------------------- */
  function initNavScrollState() {
    var header = document.getElementById('site-header');
    if (!header) return;
    var ticking = false;

    function update() {
      ticking = false;
      header.classList.toggle('scrolled', window.scrollY > 8);
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------------------------------------------------------------
     Count-up utility — driven entirely by data attributes so any element
     can opt in: data-count-to, data-decimals, data-prefix, data-suffix.
     -------------------------------------------------------------------- */
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function animateCountUp(el) {
    var target = parseFloat(el.getAttribute('data-count-to'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var duration = 1300;

    if (isNaN(target)) return;

    if (prefersReducedMotion) {
      el.textContent = prefix + target.toFixed(decimals) + suffix;
      return;
    }

    var start = null;

    function frame(timestamp) {
      if (start === null) start = timestamp;
      var elapsed = timestamp - start;
      var progress = Math.min(elapsed / duration, 1);
      var eased = easeOutCubic(progress);
      var value = target * eased;
      el.textContent = prefix + value.toFixed(decimals) + suffix;
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        el.textContent = prefix + target.toFixed(decimals) + suffix;
      }
    }

    requestAnimationFrame(frame);
  }

  function initCountUp() {
    var targets = document.querySelectorAll('.count-up');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach(animateCountUp);
      return;
    }

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCountUp(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    targets.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------------------------------------------------------------
     Active nav-link tracking — highlights the nav link for whichever
     section currently sits at the vertical center of the viewport.
     -------------------------------------------------------------------- */
  function initActiveNavTracking() {
    var sections = document.querySelectorAll('main section[id]');
    var navLinks = document.querySelectorAll('.nav-links a, .mobile-menu-links a');
    if (!sections.length || !navLinks.length || !('IntersectionObserver' in window)) return;

    var linksByHash = {};
    navLinks.forEach(function (link) {
      var hash = link.getAttribute('href');
      if (!linksByHash[hash]) linksByHash[hash] = [];
      linksByHash[hash].push(link);
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var links = linksByHash['#' + entry.target.id];
        if (!links) return;
        links.forEach(function (link) { link.classList.toggle('active', entry.isIntersecting); });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ---------------------------------------------------------------------
     Mobile menu
     -------------------------------------------------------------------- */
  function initMobileMenu() {
    var toggle = document.getElementById('menu-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    function closeMenu() {
      toggle.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
    }

    function openMenu() {
      toggle.setAttribute('aria-expanded', 'true');
      menu.classList.add('open');
    }

    toggle.addEventListener('click', function () {
      var isOpen = toggle.getAttribute('aria-expanded') === 'true';
      if (isOpen) closeMenu(); else openMenu();
    });

    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------------------------------------------------------------------
     Contact form — posts to the configured form backend (Formspree by
     default). If no backend has been configured yet, falls back to
     opening a pre-filled mailto: so the form still works end to end.
     -------------------------------------------------------------------- */
  function initContactForm() {
    var form = document.getElementById('contact-form');
    var status = document.getElementById('form-status');
    if (!form) return;

    var FALLBACK_EMAIL = 'yannick@pess.io';

    function isBackendConfigured() {
      return form.action.indexOf('YOUR_FORM_ID') === -1;
    }

    function setStatus(message, state) {
      if (!status) return;
      status.textContent = message;
      status.setAttribute('data-state', state || '');
    }

    function buildMailto(data) {
      var subject = 'New enquiry from ' + (data.name || 'website contact form');
      var bodyLines = [
        'Name: ' + (data.name || ''),
        'Email: ' + (data.email || ''),
        'Company: ' + (data.company || ''),
        '',
        data.message || ''
      ];
      var params = 'subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyLines.join('\n'));
      return 'mailto:' + FALLBACK_EMAIL + '?' + params;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Honeypot: if filled, silently treat as spam and stop here.
      var honeypot = form.querySelector('[name="_gotcha"]');
      if (honeypot && honeypot.value) {
        setStatus('Thanks — we\'ll be in touch.', 'success');
        form.reset();
        return;
      }

      var data = {
        name: form.querySelector('#cf-name').value.trim(),
        email: form.querySelector('#cf-email').value.trim(),
        company: form.querySelector('#cf-company').value.trim(),
        message: form.querySelector('#cf-message').value.trim()
      };

      if (!data.name || !data.email || !data.message) {
        setStatus('Please fill in your name, email, and message.', 'error');
        return;
      }

      if (!isBackendConfigured()) {
        setStatus('Opening your email client to send this…', '');
        window.location.href = buildMailto(data);
        return;
      }

      setStatus('Sending…', '');

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
          if (response.ok) {
            setStatus('Thanks — your message is on its way. We\'ll be in touch shortly.', 'success');
            form.reset();
          } else {
            throw new Error('Form submission failed');
          }
        })
        .catch(function () {
          setStatus('Something went wrong sending that. Please email ' + FALLBACK_EMAIL + ' directly.', 'error');
        });
    });
  }

  /* ---------------------------------------------------------------------
     Boot
     -------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    if (!prefersReducedMotion) {
      document.documentElement.classList.add('scenes-active');
    }

    initPageLoadEntrance();
    initScrollReveal();
    initScrollScenes();
    initNavScrollState();
    initCountUp();
    initActiveNavTracking();
    initMobileMenu();
    initContactForm();
  });
})();
