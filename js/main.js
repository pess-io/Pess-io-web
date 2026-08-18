/* ==========================================================================
   Pessio — main.js
   Vanilla JS, no dependencies. Drives: page-load entrance, scroll reveal,
   hero parallax/fade, nav scroll state, count-up stats, mobile menu, and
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
     Nav scroll state + hero parallax/fade
     -------------------------------------------------------------------- */
  function initScrollEffects() {
    var header = document.getElementById('site-header');
    var hero = document.querySelector('.hero');
    var ticking = false;

    function update() {
      ticking = false;

      if (header) {
        header.classList.toggle('scrolled', window.scrollY > 8);
      }

      if (hero && !prefersReducedMotion) {
        var scrollY = window.scrollY;
        var parallax = -Math.min(scrollY * 0.16, 90);
        var heroHeight = hero.offsetHeight || 1;
        var fade = Math.min(Math.max(scrollY / (heroHeight * 0.7), 0), 1);
        hero.style.setProperty('--hero-parallax', parallax.toFixed(2));
        hero.style.setProperty('--hero-fade', fade.toFixed(3));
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
    initPageLoadEntrance();
    initScrollReveal();
    initScrollEffects();
    initCountUp();
    initActiveNavTracking();
    initMobileMenu();
    initContactForm();
  });
})();
