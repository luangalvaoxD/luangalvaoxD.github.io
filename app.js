/* ============================================================
   Interações — progresso, reveal, contadores, spotlight nos
   cartões, modal de projeto e copiar e-mail.
   Sem dependências.
   ============================================================ */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- barra de progresso + topbar ---------- */
  const bar = document.getElementById('progressBar');
  const top = document.querySelector('.top');
  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    if (top) top.classList.toggle('scrolled', h.scrollTop > 8);
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  /* ---------- reveal ---------- */
  const targets = document.querySelectorAll('.card, .timeline li, .panel, .stack-group, .section-head, .contact-card, .stats, .more-repos, .about-copy, .principles li');
  const showAll = () => targets.forEach(el => el.classList.add('reveal', 'in'));

  if (reduce || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    targets.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        setTimeout(() => el.classList.add('in'), Math.min(i * 60, 240));
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
    targets.forEach(el => io.observe(el));
  }

  /* ---------- contadores ---------- */
  const runCount = (el) => {
    const raw = parseFloat(el.dataset.count);
    if (Number.isNaN(raw)) return;
    if (reduce) { el.textContent = String(raw); return; }
    const dur = 850, t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(raw * eased));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = String(raw);
    };
    requestAnimationFrame(tick);
  };

  const counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { runCount(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(c => co.observe(c));
  }

  /* ---------- spotlight que segue o cursor ---------- */
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  /* ---------- modal de projeto ---------- */
  const dialog = document.querySelector('.modal');
  const body = dialog && dialog.querySelector('[data-modal-body]');
  let lastFocus = null;

  const openModal = (id, trigger) => {
    const tpl = document.getElementById(id);
    if (!dialog || !body || !tpl) return;
    lastFocus = trigger || null;
    body.replaceChildren(tpl.content.cloneNode(true));
    dialog.querySelector('.modal-inner').scrollTop = 0;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  };

  document.querySelectorAll('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.modal, btn));
  });
  if (dialog) {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close]')) closeModal();
    });
    dialog.addEventListener('close', () => { document.body.style.overflow = ''; });
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dialog && dialog.open) closeModal();
  });

  /* ---------- copiar e-mail ---------- */
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      const label = btn.querySelector('.copy-label');
      try {
        await navigator.clipboard.writeText(text);
        btn.classList.add('is-done');
        label.textContent = 'copiado';
        setTimeout(() => { btn.classList.remove('is-done'); label.textContent = 'copiar'; }, 1800);
      } catch {
        label.textContent = 'selecione';
      }
    });
  });

  /* ---------- nav ativa ---------- */
  const links = [...document.querySelectorAll('.nav a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => navIo.observe(s));
  }
})();
