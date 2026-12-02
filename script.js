/* FOLIOFORM — portfolio website service by Compass Digital
   Vanilla JS + GSAP/ScrollTrigger (+ Lenis smooth scroll). Content is fully
   visible without JS; motion is layered on only when it is safe to do so. */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;

  /* ---------- Year ---------- */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Navigation ---------- */
  var nav = $('#nav');
  var toggle = $('#navToggle');
  var links = $('#navLinks');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (window.__lenis) open ? window.__lenis.stop() : window.__lenis.start();
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Build index: floating preview (fine pointers only) ---------- */
  var preview = $('.index__preview');
  if (preview && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var pImg = $('img', preview);
    var px = 0, py = 0, tx = 0, ty = 0, raf = null;
    var rows = $$('.index__row');
    rows.forEach(function (row) {
      var pre = new Image(); pre.src = row.getAttribute('data-img');
      row.addEventListener('mouseenter', function () {
        pImg.src = row.getAttribute('data-img');
        preview.classList.add('is-visible');
      });
      row.addEventListener('mouseleave', function () { preview.classList.remove('is-visible'); });
    });
    var loop = function () {
      px += (tx - px) * 0.16; py += (ty - py) * 0.16;
      preview.style.transform = 'translate(' + (px - 120) + 'px,' + (py - 148) + 'px)';
      raf = (Math.abs(tx - px) + Math.abs(ty - py) > 0.3) ? requestAnimationFrame(loop) : null;
    };
    $('.index').addEventListener('mousemove', function (e) {
      tx = e.clientX + 230; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  }

  /* ---------- Motion ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('motion');

  /* Smooth scrolling */
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* In-page anchors */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (nav.classList.contains('is-open')) setMenu(false);
      if (lenis) lenis.scrollTo(target, {
        duration: 1.4,
        onComplete: function () {
          /* Layout can shift if fonts/images finish mid-scroll: settle precisely */
          if (Math.abs(target.getBoundingClientRect().top) > 2) lenis.scrollTo(target, { duration: 0.6 });
        }
      });
      else target.scrollIntoView({ behavior: 'smooth' });
      if (id === '#main') target.setAttribute('tabindex', '-1');
    });
  });

  /* Make lazy images inside a scrolling mockup load before they slide into view */
  function primeImages(scope) {
    $$('img[loading="lazy"]', scope).forEach(function (img) { img.loading = 'eager'; });
  }

  /* ---------- Hero intro ---------- */
  var intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro
    .from('.hero__title .line > span', { yPercent: 110, duration: 1.3, stagger: 0.09 })
    .from('.hero .label, .hero__lede, .hero__ctas', { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08 }, '-=0.95')
    .from('.hero__stage .device', { y: 90, autoAlpha: 0, duration: 1.5, stagger: 0.14 }, '-=1.2')
    .from('.hero__stage > .frame-marks i', { scale: 0.3, autoAlpha: 0, duration: 0.9, stagger: 0.05 }, '-=1.1')
    .from('.hero__fig, .hero__scroll', { autoAlpha: 0, duration: 0.8 }, '-=0.6');

  /* Hero: scroll depth */
  $$('.hero__stage [data-depth]').forEach(function (el) {
    var d = parseFloat(el.getAttribute('data-depth')) || 1;
    gsap.to(el, {
      yPercent: -14 * d, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  });

  /* Hero: pointer depth (fine pointers) */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var movers = $$('.hero__stage [data-depth]').map(function (el) {
      var d = parseFloat(el.getAttribute('data-depth')) || 1;
      return { d: d, x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3.out' }), r: gsap.quickTo(el, 'rotation', { duration: 1.2, ease: 'power3.out' }) };
    });
    $('.hero').addEventListener('pointermove', function (e) {
      var nx = e.clientX / window.innerWidth - 0.5;
      movers.forEach(function (m) { m.x(nx * 22 * m.d); m.r(nx * 0.8 * m.d); });
    });
  }

  var mm = gsap.matchMedia();

  /* ---------- Desktop: pinned storytelling ---------- */
  mm.add('(min-width: 901px)', function () {
    root.classList.add('opp-pinned', 'prof-pinned');

    /* 2. Opportunity — three states swap while pinned */
    var states = $$('.opp__state');
    var steps = $$('.opp__step');
    var current = -1;
    function setStep(i) {
      if (i === current) return;
      current = i;
      steps.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
    }
    gsap.set(states[1], { autoAlpha: 0, y: 40 });
    gsap.set(states[2], { autoAlpha: 0, scale: 0.9 });
    var oppTl = gsap.timeline({
      scrollTrigger: {
        trigger: '.opp', start: 'top top', end: '+=230%', pin: true, scrub: 0.7,
        onUpdate: function (self) { setStep(Math.min(2, Math.floor(self.progress * 3.05))); }
      }
    });
    oppTl
      .to('.feed i:not(.feed__yours)', { y: -14, stagger: { each: 0.02, from: 'random' }, duration: 0.5 }, 0.4)
      .to(states[0], { autoAlpha: 0, y: -40, duration: 0.3 }, 0.9)
      .to(states[1], { autoAlpha: 1, y: 0, duration: 0.3 }, 1.05)
      .from('.cv span, .cv b', { scaleX: 0, transformOrigin: 'left center', stagger: 0.03, duration: 0.4 }, 1.1)
      .to(states[1], { autoAlpha: 0, y: -40, duration: 0.3 }, 1.9)
      .to(states[2], { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'power2.out' }, 2.05)
      .to({}, { duration: 0.6 });

    /* 3. Professions — horizontal travel */
    var track = $('.prof__track');
    var dist = function () { return Math.max(0, track.scrollWidth - document.documentElement.clientWidth); };
    gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: {
        trigger: '.prof', start: 'top top', end: function () { return '+=' + dist(); },
        pin: true, scrub: 0.7, invalidateOnRefresh: true
      }
    });

    /* 4. Concepts — each pinned while its site scrolls inside the device */
    $$('[data-concept]').forEach(function (c) {
      var screen = $('[data-scroll-screen]', c);
      var site = $('[data-scroll-site]', c);
      var travel = function () { return -Math.max(0, site.offsetHeight - screen.clientHeight); };
      ScrollTrigger.create({ trigger: c, start: 'top 180%', once: true, onEnter: function () { primeImages(c); } });
      var tl = gsap.timeline({
        scrollTrigger: { trigger: c, start: 'top top', end: '+=110%', pin: true, scrub: 0.8, invalidateOnRefresh: true }
      });
      tl.to(site, { y: travel, ease: 'none', duration: 1 }, 0.08);
      gsap.from($$('.concept__meta > *, .concept__dir > div', c), {
        y: 36, autoAlpha: 0, stagger: 0.07, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: c, start: 'top 65%' }
      });
      gsap.from($('.concept__device', c), {
        y: 110, autoAlpha: 0, scale: 0.94, duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: c, start: 'top 75%' }
      });
    });

    return function () { root.classList.remove('opp-pinned', 'prof-pinned'); };
  });

  /* ---------- Mobile: lighter, unpinned motion ---------- */
  mm.add('(max-width: 900px)', function () {
    $$('[data-concept]').forEach(function (c) {
      var screen = $('[data-scroll-screen]', c);
      var site = $('[data-scroll-site]', c);
      ScrollTrigger.create({ trigger: c, start: 'top 200%', once: true, onEnter: function () { primeImages(c); } });
      gsap.to(site, {
        y: function () { return -Math.max(0, site.offsetHeight - screen.clientHeight); }, ease: 'none',
        scrollTrigger: { trigger: screen, start: 'top 85%', end: 'bottom 15%', scrub: 0.6, invalidateOnRefresh: true }
      });
      gsap.from($('.concept__device', c), {
        y: 60, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: c, start: 'top 80%' }
      });
    });
    gsap.from('.opp__state', {
      y: 40, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'expo.out',
      scrollTrigger: { trigger: '.opp__screen', start: 'top 85%' }
    });
  });

  /* ---------- Shared reveals (created after pins so positions are correct) ---------- */
  $$('.opp .label, .opp .h2, .prof__head > *, .concepts__intro > *:not(.spot), .concepts__outro > *, .build__head > *, .process__head > *, .why__head > *, .why__item, .contact .label, .contact__title, .contact__lede, .contact__actions, .contact__details').forEach(function (el) {
    gsap.from(el, {
      y: 42, autoAlpha: 0, duration: 1.15, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });

  gsap.from('.index__row', {
    y: 30, autoAlpha: 0, stagger: 0.07, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '.index', start: 'top 80%' }
  });

  /* Nav skin over dark sections */
  ['.concepts', '.contact'].forEach(function (sel) {
    ScrollTrigger.create({
      trigger: sel, start: 'top 40px', end: sel === '.contact' ? 'max' : 'bottom 40px',
      toggleClass: { targets: nav, className: 'is-dark' }
    });
  });

  /* Spotlight breathes in as the stage opens */
  gsap.fromTo('.spot', { autoAlpha: 0, scale: 0.7 }, {
    autoAlpha: 1, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.concepts', start: 'top 90%', end: 'top 10%', scrub: true }
  });

  /* Process: line draws, steps light up */
  gsap.fromTo('.steps__line i', { scaleY: 0 }, {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.steps', start: 'top 65%', end: 'bottom 65%', scrub: true }
  });
  $$('.step').forEach(function (s) {
    ScrollTrigger.create({ trigger: s, start: 'top 66%', toggleClass: { targets: s, className: 'is-on' } });
    gsap.from(s, { x: 30, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 85%' } });
  });

  /* Why: photo parallax */
  gsap.fromTo('.why__photo img', { yPercent: -8, scale: 1.16 }, {
    yPercent: 8, scale: 1.16, ease: 'none',
    scrollTrigger: { trigger: '.why__photo', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  /* Contact: the stage frame closes around the invitation */
  gsap.fromTo('.contact .frame-marks', { scale: 1.12, autoAlpha: 0 }, {
    scale: 1, autoAlpha: 1, ease: 'none',
    scrollTrigger: { trigger: '.contact', start: 'top 85%', end: 'top 25%', scrub: true }
  });

  /* Recalculate once fonts and images have settled */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
