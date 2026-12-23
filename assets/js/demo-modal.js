(function () {
  'use strict';

  const modal = document.getElementById('demoModal');
  if (!modal) return;

  const panel = modal.querySelector('.demo-modal-panel');
  const closeBtn = modal.querySelector('button[data-demo-close]');
  const openTriggers = Array.from(document.querySelectorAll('[data-demo-open]'));
  const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  let lastFocus = null;
  let hideTimer = null;
  let focusTimer = null;

  function isOpen() {
    return !modal.hidden && modal.classList.contains('is-open');
  }

  function getFocusable() {
    return Array.from(modal.querySelectorAll(focusableSelector)).filter((el) => el.offsetParent !== null);
  }

  function openModal(trigger) {
    clearTimeout(hideTimer);
    clearTimeout(focusTimer);

    lastFocus = trigger || document.activeElement;

    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('is-open');
    document.body.classList.add('demo-modal-open');

    focusTimer = setTimeout(() => {
      const target = closeBtn || (panel && panel.querySelector(focusableSelector)) || panel;
      if (target) target.focus();
    }, 40);
  }

  function closeModal() {
    if (modal.hidden) return;

    modal.classList.remove('is-open');
    document.body.classList.remove('demo-modal-open');

    hideTimer = setTimeout(() => {
      modal.hidden = true;
      if (lastFocus && typeof lastFocus.focus === 'function') {
        lastFocus.focus();
      }
      lastFocus = null;
    }, 260);
  }

  openTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      openModal(trigger);
    });
  });

  modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-demo-close]')) {
      event.preventDefault();
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!isOpen()) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = getFocusable();
    if (!focusable.length) {
      event.preventDefault();
      if (panel) panel.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !modal.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !modal.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ---------------------------------------------------------
     Salin kredensial demo
     --------------------------------------------------------- */
  const copyButtons = Array.from(document.querySelectorAll('[data-copy]'));
  const toast = document.getElementById('copyToast');
  const copyTimers = new WeakMap();
  let toastTimer = null;
  let toastHideTimer = null;

  function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);

    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }

    document.body.removeChild(area);
    return ok;
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {
      // lanjut ke cara cadangan di bawah
    }
    return fallbackCopy(text);
  }

  function showToast(message, isError) {
    if (!toast) return;

    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);

    toast.textContent = message;
    toast.classList.toggle('is-error', Boolean(isError));
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add('is-visible');

    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      toastHideTimer = setTimeout(() => {
        toast.hidden = true;
      }, 260);
    }, 1900);
  }

  copyButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const code = button.querySelector('code');
      if (!code) return;

      const ok = await copyToClipboard(code.textContent.trim());

      if (!ok) {
        showToast('Gagal menyalin, salin manual ya.', true);
        return;
      }

      button.classList.add('is-copied');
      clearTimeout(copyTimers.get(button));
      copyTimers.set(button, setTimeout(() => {
        button.classList.remove('is-copied');
      }, 1600));

      showToast('Tersalin ke clipboard');
    });
  });
})();
