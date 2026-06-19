(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sticky nav background on scroll */
  const nav = document.getElementById('nav');
  const onScroll = () => {
    nav.classList.toggle('is-scrolled', window.scrollY > 60);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Hero scroll-scrubbed frame sequence (canvas, not <video>, so scrubbing never
     waits on video-decoder seeks — each scroll step is just an instant image draw) */
  const heroScroll = document.querySelector('.hero-scroll');
  const heroCanvas = document.getElementById('heroCanvas');
  if (heroScroll && heroCanvas) {
    const ctx = heroCanvas.getContext('2d');
    const frameCount = 36;
    const frames = [];
    let currentFrameIndex = -1;

    const frameSrc = (n) => `assets/frames/frame-${String(n).padStart(3, '0')}.jpg`;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = heroCanvas.getBoundingClientRect();
      heroCanvas.width = Math.round(rect.width * dpr);
      heroCanvas.height = Math.round(rect.height * dpr);
    };

    const drawFrame = (img) => {
      if (!img || !img.complete || !img.naturalWidth) return;
      const cw = heroCanvas.width, ch = heroCanvas.height;
      const ir = img.naturalWidth / img.naturalHeight;
      const cr = cw / ch;
      let sx, sy, sw, sh;
      if (ir > cr) {
        sh = img.naturalHeight; sw = sh * cr; sx = (img.naturalWidth - sw) / 2; sy = 0;
      } else {
        sw = img.naturalWidth; sh = sw / cr; sx = 0; sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    };

    resizeCanvas();
    window.addEventListener('resize', () => {
      resizeCanvas();
      drawFrame(frames[Math.max(currentFrameIndex, 0)]);
    });

    for (let n = 1; n <= frameCount; n++) {
      const img = new Image();
      if (n === 1) {
        img.onload = () => { currentFrameIndex = 0; drawFrame(img); };
      }
      img.src = frameSrc(n);
      frames[n - 1] = img;
    }

    if (!reduceMotion) {
      let ticking = false;
      const scrubToScroll = () => {
        ticking = false;
        const rect = heroScroll.getBoundingClientRect();
        const scrollable = rect.height - window.innerHeight;
        const progress = scrollable > 0 ? Math.min(Math.max(-rect.top / scrollable, 0), 1) : 0;
        const index = Math.round(progress * (frameCount - 1));
        if (index !== currentFrameIndex && frames[index]) {
          currentFrameIndex = index;
          drawFrame(frames[index]);
        }
      };
      window.addEventListener('scroll', () => {
        if (!ticking) {
          requestAnimationFrame(scrubToScroll);
          ticking = true;
        }
      }, { passive: true });
      scrubToScroll();
    }
  }

  /* Mobile menu */
  const navToggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuClose = document.getElementById('menuClose');

  const openMenu = () => {
    mobileMenu.hidden = false;
    requestAnimationFrame(() => mobileMenu.classList.add('is-open'));
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };
  const closeMenu = () => {
    mobileMenu.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(() => { mobileMenu.hidden = true; }, 350);
  };

  navToggle.addEventListener('click', () => {
    const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
    isOpen ? closeMenu() : openMenu();
  });
  menuClose?.addEventListener('click', closeMenu);
  mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') closeMenu();
  });

  /* Scroll reveal */
  const revealEls = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  }

  /* Animated stat counters */
  const statEls = document.querySelectorAll('.stat__num[data-count]');
  const animateCount = (el) => {
    const target = parseInt(el.dataset.count, 10);
    if (reduceMotion) { el.textContent = target.toLocaleString('de-DE'); return; }
    const duration = 1200;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const value = Math.floor(progress * target);
      el.textContent = value.toLocaleString('de-DE');
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target.toLocaleString('de-DE');
    };
    requestAnimationFrame(tick);
  };
  if (statEls.length) {
    const statIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          statIo.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    statEls.forEach((el) => statIo.observe(el));
  }

  /* FAQ accordion */
  document.querySelectorAll('.accordion__item').forEach((item) => {
    const trigger = item.querySelector('.accordion__trigger');
    const panel = item.querySelector('.accordion__panel');
    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      document.querySelectorAll('.accordion__item.is-open').forEach((open) => {
        if (open !== item) {
          open.classList.remove('is-open');
          open.querySelector('.accordion__trigger').setAttribute('aria-expanded', 'false');
          open.querySelector('.accordion__panel').style.maxHeight = null;
        }
      });
      item.classList.toggle('is-open', !isOpen);
      trigger.setAttribute('aria-expanded', String(!isOpen));
      panel.style.maxHeight = isOpen ? null : panel.scrollHeight + 'px';
    });
  });

  /* Booking form (front-end only demo) */
  const bookingForm = document.getElementById('bookingForm');
  const formSuccess = document.getElementById('formSuccess');
  bookingForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!bookingForm.checkValidity()) {
      bookingForm.reportValidity();
      return;
    }
    formSuccess.hidden = false;
    formSuccess.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    bookingForm.reset();
  });

  /* Footer year */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
