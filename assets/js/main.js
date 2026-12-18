(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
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
  // safety net: never leave content hidden
  setTimeout(() => revealEls.forEach((el) => el.classList.add('in')), 2600);

  /* ---------------------------------------------------------
     Nav: scrolled state, progress bar, mobile menu, scroll spy
     --------------------------------------------------------- */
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

  // scroll spy for nav links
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

  /* ---------------------------------------------------------
     Portfolio filter
     --------------------------------------------------------- */
  const filterBtns = $$('.filter');
  const projectCards = $$('#projects .project');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      projectCards.forEach((card) => {
        const show = filter === 'all' || card.dataset.cat === filter;
        card.hidden = !show;
        if (show) {
          card.classList.add('in');
          card.style.setProperty('--delay', '0ms');
        }
      });
    });
  });

  /* ---------------------------------------------------------
     Lightbox gallery
     --------------------------------------------------------- */
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbTag = $('#lbTag');
  const lbTitle = $('#lbTitle');
  const lbCaption = $('#lbCaption');
  const lbIndex = $('#lbIndex');
  const lbTotal = $('#lbTotal');
  const lbThumbs = $('#lbThumbs');
  const lbClose = $('.lb-close', lb);

  let items = [];       // { src, title, caption, tag }
  let current = 0;
  let lastFocused = null;
  let closeTimer = null;
  let touchStartX = null;

  function collect(group) {
    const seen = new Set();
    const list = [];
    $$('[data-lightbox="' + group + '"]').forEach((el) => {
      const src = el.dataset.src;
      if (!src || seen.has(src)) return;
      seen.add(src);
      list.push({
        src,
        title: el.dataset.title || '',
        caption: el.dataset.caption || '',
        tag: el.dataset.tag || '',
      });
    });
    return list;
  }

  function preload(i) {
    if (!items.length) return;
    const item = items[(i + items.length) % items.length];
    const im = new Image();
    im.src = item.src;
  }

  function renderThumbs() {
    if (!lbThumbs) return;
    lbThumbs.innerHTML = '';
    items.forEach((item, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Tampilkan gambar ' + (i + 1) + ': ' + item.title);
      if (i === current) b.classList.add('active');
      const im = document.createElement('img');
      im.src = item.src;
      im.alt = '';
      b.appendChild(im);
      b.addEventListener('click', () => show(i));
      lbThumbs.appendChild(b);
    });
  }

  function show(i) {
    if (!items.length) return;
    current = (i + items.length) % items.length;
    const item = items[current];

    lbImg.classList.remove('shown');
    const reveal = () => requestAnimationFrame(() => lbImg.classList.add('shown'));
    lbImg.onload = reveal;
    lbImg.src = item.src;
    lbImg.alt = item.title;
    if (lbImg.complete && lbImg.naturalWidth) reveal();

    lbTag.textContent = item.tag || 'Karya';
    lbTitle.textContent = item.title;
    lbCaption.textContent = item.caption;
    lbIndex.textContent = String(current + 1);
    lbTotal.textContent = String(items.length);
    lb.classList.toggle('is-phone', /android/i.test(item.tag) || /android/i.test(item.src));

    $$('button', lbThumbs).forEach((b, idx) => b.classList.toggle('active', idx === current));
    preload(current + 1);
    preload(current - 1);
  }

  function openLightbox(group, src) {
    const list = collect(group);
    if (!list.length) return;
    items = list;
    let idx = items.findIndex((it) => it.src === src);
    if (idx < 0) idx = 0;
    current = idx;

    lastFocused = document.activeElement;
    clearTimeout(closeTimer);
    renderThumbs();
    lb.hidden = false;
    // force a reflow so the fade-in transition plays
    void lb.offsetWidth;
    lb.classList.add('open');
    document.body.classList.add('lb-lock');
    show(current);
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (lb.hidden) return;
    lb.classList.remove('open');
    document.body.classList.remove('lb-lock');
    closeTimer = setTimeout(() => {
      lb.hidden = true;
      lbImg.removeAttribute('src');
    }, 290);
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox]');
    if (trigger) {
      e.preventDefault();
      openLightbox(trigger.dataset.lightbox, trigger.dataset.src);
      return;
    }
    if (!lb.hidden && e.target.closest('[data-lb-close]')) {
      e.preventDefault();
      closeLightbox();
    }
  });

  const lbPrev = $('#lbPrev');
  const lbNext = $('#lbNext');
  if (lbPrev) lbPrev.addEventListener('click', () => show(current - 1));
  if (lbNext) lbNext.addEventListener('click', () => show(current + 1));

  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLightbox();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(current - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(current + 1);
    } else if (e.key === 'Tab') {
      // keep keyboard focus inside the dialog
      const focusables = $$('button:not([disabled])', lb).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // swipe on touch devices
  lb.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const dx = (e.changedTouches[0] ? e.changedTouches[0].clientX : touchStartX) - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 48) show(dx < 0 ? current + 1 : current - 1);
  }, { passive: true });

  /* ---------------------------------------------------------
     Contact brief form → POST ke Worker (inbox).
     Kalau data-endpoint di form masih kosong / gagal, pakai mailto.
     --------------------------------------------------------- */
  const form = $('#briefForm');
  if (form) {
    const note = $('#formNote');
    const defaultNote = note ? note.textContent.trim() : '';
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitLabel = submitBtn ? submitBtn.innerHTML : '';
    const endpoint = (form.dataset.endpoint || '').trim();
    const nama = $('#f-nama');
    const kontak = $('#f-kontak');
    const jenis = $('#f-jenis');
    const pesan = $('#f-pesan');
    const www = $('#f-www');
    const WA_URL = 'https://wa.me/6285696575792';
    const EMAIL = 'admin@iamiqbal.web.id';

    // service cards: pre-select project type and focus the message field
    $$('[data-prefill]').forEach((link) => {
      link.addEventListener('click', () => {
        if (!jenis) return;
        const wanted = link.dataset.prefill;
        Array.from(jenis.options).forEach((opt) => { opt.selected = opt.value === wanted; });
        setTimeout(() => { if (pesan) pesan.focus({ preventScroll: true }); }, 650);
      });
    });

    const setNote = (text, kind) => {
      if (!note) return;
      note.classList.remove('ok', 'err');
      if (kind) note.classList.add(kind);
      note.textContent = text;
    };

    [nama, pesan, kontak].forEach((field) => {
      if (!field) return;
      field.addEventListener('input', () => {
        field.classList.remove('invalid');
        if (note) { note.classList.remove('ok', 'err'); note.textContent = defaultNote; }
      });
    });

    const resetSubmit = () => {
      if (!submitBtn) return;
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitLabel;
    };

    const fallbackMailto = () => {
      const subject = 'Brief proyek ' + jenis.value + ' — ' + nama.value.trim();
      const lines = [
        'Halo,',
        '',
        'Saya ' + nama.value.trim() + ' ingin mendiskusikan proyek berikut.',
        '',
        'Jenis proyek : ' + jenis.value,
      ];
      if (kontak && kontak.value.trim()) lines.push('Kontak       : ' + kontak.value.trim());
      lines.push('Kebutuhan    : ' + pesan.value.trim(), '', 'Terima kasih.');
      setNote('Aplikasi email Anda sedang dibuka. Jika tidak muncul, kirim langsung ke ' + EMAIL + '.', 'ok');
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    };

    const showSendError = (message) => {
      if (!note) return;
      setNote('', 'err');
      note.append(document.createTextNode((message ? message + ' ' : '') + 'Coba lagi sebentar lagi, atau kirim lewat '));
      const a = document.createElement('a');
      a.href = WA_URL; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'WhatsApp';
      note.append(a, document.createTextNode('.'));
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      [nama, pesan].forEach((field) => {
        if (!field) return;
        const empty = !field.value.trim();
        field.classList.toggle('invalid', empty);
        if (empty && ok) { field.focus(); ok = false; }
      });
      if (!ok) {
        setNote('Mohon lengkapi nama dan ceritakan singkat kebutuhan Anda terlebih dahulu.', 'err');
        return;
      }

      // belum ada endpoint → tetap pakai email seperti sebelumnya
      if (!endpoint) { fallbackMailto(); return; }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Mengirim…'; }
      setNote('Mengirim brief…', null);

      fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          nama: nama.value.trim(),
          jenis: jenis.value,
          pesan: pesan.value.trim(),
          kontak: kontak ? kontak.value.trim() : '',
          www: www ? www.value : '',
          sumber: location.hostname || 'lokal',
        }),
      })
        .then((res) => res.json().catch(() => ({})).then((data) => ({ res, data })))
        .then(({ res, data }) => {
          if (!res.ok || !data || data.ok !== true) {
            throw new Error((data && data.error) || 'Brief belum terkirim.');
          }
          form.reset();
          resetSubmit();
          const first = $('#f-nama');
          if (first) first.focus({ preventScroll: true });
          setNote('Terima kasih! Brief Anda sudah masuk ke inbox saya. Balasan biasanya dalam 24 jam pada hari kerja.', 'ok');
        })
        .catch((err) => {
          resetSubmit();
          showSendError(err && err.message ? err.message : '');
        });
    });
  }

  /* ---------------------------------------------------------
     Current year
     --------------------------------------------------------- */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
