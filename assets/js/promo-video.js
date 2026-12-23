(function () {
  'use strict';

  const stages = Array.from(document.querySelectorAll('[data-promo-video]'));
  if (!stages.length) return;

  const mobileQuery = window.matchMedia('(max-width: 640px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  stages.forEach((stage) => {
    const landscape = stage.querySelector('.promo-video-landscape');
    const portrait = stage.querySelector('.promo-video-portrait');
    if (!landscape || !portrait) return;

    let isVisible = false;

    function activeVideo() {
      return mobileQuery.matches ? portrait : landscape;
    }

    function inactiveVideo() {
      return mobileQuery.matches ? landscape : portrait;
    }

    function tryPlay(video) {
      if (reduceMotion.matches || !isVisible) return;
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch(() => {});
      }
    }

    function syncTime(target, time) {
      if (!time) return;
      if (target.readyState >= 1) {
        try { target.currentTime = time; } catch (err) {}
        return;
      }
      target.addEventListener('loadedmetadata', () => {
        try { target.currentTime = time; } catch (err) {}
      }, { once: true });
    }

    function handleBreakpoint() {
      const active = activeVideo();
      const inactive = inactiveVideo();
      const wasPlaying = !inactive.paused && !inactive.ended;

      if (!inactive.paused) inactive.pause();

      if (wasPlaying && isVisible) {
        active.muted = inactive.muted;
        active.volume = inactive.volume;
        syncTime(active, inactive.currentTime);
        tryPlay(active);
      }
    }

    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', handleBreakpoint);
    } else if (typeof mobileQuery.addListener === 'function') {
      mobileQuery.addListener(handleBreakpoint);
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          const active = activeVideo();
          if (isVisible) {
            tryPlay(active);
          } else if (!active.paused) {
            active.pause();
          }
        });
      }, { threshold: 0.25 });
      observer.observe(stage);
    } else {
      isVisible = true;
      tryPlay(activeVideo());
    }
  });
})();
