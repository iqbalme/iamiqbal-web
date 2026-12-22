(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* reveal on scroll */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }
  setTimeout(() => revealEls.forEach((el) => el.classList.add('in')), 2600);

  /* nav scrolled state + progress */
  const nav = $('#nav');
  const progress = $('#progress');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || document.documentElement.scrollTop;
      if (nav) nav.classList.toggle('scrolled', y > 24);
      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* mobile menu */
  const menuBtn = $('.menu-btn');
  const navlinks = $('#navlinks');
  function setMenu(open) {
    if (!menuBtn || !navlinks) return;
    navlinks.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  }
  if (menuBtn && navlinks) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setMenu(!navlinks.classList.contains('open'));
    });
    navlinks.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('click', (e) => {
      if (navlinks.classList.contains('open') && !e.target.closest('#navlinks') && !e.target.closest('.menu-btn')) setMenu(false);
    });
  }

  /* scroll spy */
  const spyLinks = $$('#navlinks a[href^="#"]');
  const spyMap = new Map();
  spyLinks.forEach((a) => {
    const sec = document.getElementById(a.getAttribute('href').slice(1));
    if (sec) spyMap.set(sec, a);
  });
  if ('IntersectionObserver' in window && spyMap.size) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          spyLinks.forEach((a) => a.classList.remove('active'));
          const link = spyMap.get(e.target);
          if (link) link.classList.add('active');
        }
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    spyMap.forEach((_, sec) => spy.observe(sec));
  }

  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
