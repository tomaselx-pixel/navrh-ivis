(() => {
  'use strict';

  // Mobile navigation toggle
  const burger = document.querySelector('.burger');
  const mobnav = document.getElementById('mobnav');
  if (burger && mobnav) {
    const setOpen = (open) => {
      mobnav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => setOpen(!mobnav.classList.contains('is-open')));
    mobnav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobnav.classList.contains('is-open')) setOpen(false);
    });
  }

  // Hero Blueprint -> Photo Scroll Reveal
  const hero = document.getElementById('hero');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rulerFill = document.querySelector('.ruler__fill');
  const stageLabel = document.getElementById('hero-stage-label');
  const stepEls = document.querySelectorAll('.ruler__steps span');

  if (hero) {
    // Initialize stroke lengths for smooth arrival line-draw
    hero.querySelectorAll('.bp-line').forEach((el, idx) => {
      const len = Math.ceil(el.getTotalLength ? el.getTotalLength() : 220);
      el.style.setProperty('--len', String(len));
      el.style.setProperty('--d', ((idx % 18) * 0.045).toFixed(3) + 's');
    });
    requestAnimationFrame(() => hero.classList.add('is-ready'));

    const applyProgress = (p) => {
      const cl = Math.max(0, Math.min(1, p));
      if (rulerFill) rulerFill.style.width = (cl * 100).toFixed(1) + '%';

      // Update stage pill & ruler steps
      const stageIdx = cl < 0.25 ? 0 : cl < 0.78 ? 1 : 2;
      const stageNames = ['01 / Technický výkres', '02 / Konstrukce a materiály', '03 / Hotová kuchyň'];
      if (stageLabel) stageLabel.textContent = stageNames[stageIdx];
      stepEls.forEach((s, i) => s.classList.toggle('is-active', i === stageIdx));

      // Reveal 7 architectural regions smoothly in sequence across p in [0.06, 0.92]
      hero.querySelectorAll('.hero__svg').forEach(svg => {
        const masks = svg.querySelectorAll('.reveal-poly');
        const total = masks.length;
        masks.forEach((poly, i) => {
          const start = 0.05 + (i / total) * 0.72;
          const span = 0.20;
          const local = Math.max(0, Math.min(1, (cl - start) / span));
          // Smoothstep easing
          const eased = local * local * (3 - 2 * local);
          poly.setAttribute('fill-opacity', eased.toFixed(3));
        });

        // Blueprint lines fade smoothly from 1.0 -> 0.14 as photo completes
        const bpGroup = svg.querySelector('.bp-lines');
        if (bpGroup) {
          const lineOp = cl < 0.55 ? 1 - cl * 0.38 : Math.max(0.08, 0.79 - (cl - 0.55) * 1.6);
          bpGroup.setAttribute('opacity', lineOp.toFixed(3));
        }

        // Architectural callout tags fade out gently after 65%
        const tagGroup = svg.querySelector('.bp-tags');
        if (tagGroup) {
          const tagOp = Math.max(0, 1 - Math.max(0, cl - 0.38) * 2.4);
          tagGroup.setAttribute('opacity', tagOp.toFixed(3));
        }

        // Subtle ceiling spotlight glow appears as photo completes (80% -> 100%)
        const glowGroup = svg.querySelector('.spot-glows');
        if (glowGroup) {
          const gOp = Math.max(0, Math.min(1, (cl - 0.72) / 0.24));
          glowGroup.setAttribute('opacity', gOp.toFixed(3));
        }
      });
    };

    if (reduced) {
      applyProgress(1);
    } else {
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          const rect = hero.getBoundingClientRect();
          const hdr = 76;
          const travel = Math.max(1, hero.offsetHeight - (window.innerHeight - hdr));
          const progress = Math.max(0, Math.min(1, (hdr - rect.top) / travel));
          applyProgress(progress);
        });
      };
      // Expose helper for QA inspection at exact progress if needed
      window.__setHeroProgress = applyProgress;
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      onScroll();
    }
  }

  // Gallery category filter
  const filterBtns = document.querySelectorAll('.fbtn');
  const galItems = Array.from(document.querySelectorAll('.gal__item'));
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat;
      filterBtns.forEach(b => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      galItems.forEach(item => {
        const show = cat === 'all' || item.dataset.cat === cat;
        item.classList.toggle('is-hidden', !show);
      });
    });
  });

  // Accessible Lightbox
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  let activeList = [];
  let activeIdx = 0;
  let lastTrigger = null;

  const showLb = (idx) => {
    if (!activeList.length) return;
    activeIdx = (idx + activeList.length) % activeList.length;
    const item = activeList[activeIdx];
    lbImg.src = item.dataset.full;
    lbImg.alt = item.dataset.alt || '';
    lbCap.textContent = item.dataset.title || '';
  };

  const openLb = (item) => {
    activeList = galItems.filter(el => !el.classList.contains('is-hidden'));
    lastTrigger = item;
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    showLb(activeList.indexOf(item));
    lbClose.focus();
  };

  const closeLb = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  };

  galItems.forEach(item => item.addEventListener('click', () => openLb(item)));
  if (lbClose) lbClose.addEventListener('click', closeLb);
  if (lbPrev) lbPrev.addEventListener('click', () => showLb(activeIdx - 1));
  if (lbNext) lbNext.addEventListener('click', () => showLb(activeIdx + 1));
  if (lb) {
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    window.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') showLb(activeIdx - 1);
      if (e.key === 'ArrowRight') showLb(activeIdx + 1);
    });
  }

  // Demo Inquiry Form (validates locally, sends NOTHING)
  const form = document.getElementById('poptavka-form');
  const resetBtn = document.getElementById('form-reset');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      const name = form.querySelector('#f-name');
      const contact = form.querySelector('#f-contact');
      const msg = form.querySelector('#f-msg');

      const setErr = (id, text) => {
        const el = form.querySelector('#err-' + id);
        if (el) el.textContent = text;
        if (text) valid = false;
      };

      setErr('name', name.value.trim().length < 2 ? 'Zadejte prosím své jméno.' : '');
      const cv = contact.value.trim();
      setErr('contact', cv.length < 5 ? 'Uveďte prosím telefon nebo e-mail.' : '');
      setErr('msg', msg.value.trim().length < 8 ? 'Napište prosím stručně, co poptáváte.' : '');

      if (valid) {
        form.classList.add('is-sent');
        const ok = form.querySelector('.form__ok');
        if (ok) ok.focus();
      }
    });
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.classList.remove('is-sent');
        form.reset();
        form.querySelector('#f-name')?.focus();
      });
    }
  }
})();
