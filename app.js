/* ============================================================
   Interações: progresso, reveal, contadores, carrossel, filtros.
   Sem dependências. ~150 linhas.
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
    top.classList.toggle('scrolled', h.scrollTop > 8);
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  /* ---------- reveal ---------- */
  const targets = document.querySelectorAll('.slide, .timeline li, .stack-group, .certs, .section-head, .contact-card');
  const showAll = () => targets.forEach(el => el.classList.add('reveal', 'in'));

  if (reduce || !('IntersectionObserver' in window) || location.search.includes('static')) {
    showAll();
  } else {
    targets.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        setTimeout(() => el.classList.add('in'), Math.min(i * 70, 280));
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    targets.forEach(el => io.observe(el));
  }

  /* ---------- contadores ---------- */
  const counters = document.querySelectorAll('[data-count]');
  const fmt = (v, dec) => v.toFixed(dec).replace('.', ',');

  const runCount = (el) => {
    const raw = parseFloat(el.dataset.count);
    const dec = String(el.dataset.count).includes('.') ? 1 : 0;
    const suffix = el.dataset.suffix || '';
    if (reduce) { el.textContent = fmt(raw, dec) + suffix; return; }
    const dur = 900, t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(raw * eased, dec) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = fmt(raw, dec) + suffix;
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { runCount(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(c => co.observe(c));
  } else {
    counters.forEach(runCount);
  }

  /* ---------- carrossel ---------- */
  const root = document.querySelector('[data-carousel]');
  if (root) {
    const track = root.querySelector('[data-track]');
    const slides = [...track.querySelectorAll('.slide')];
    const prev = root.querySelector('[data-prev]');
    const next = root.querySelector('[data-next]');
    const counter = root.querySelector('[data-counter]');
    const dotsBox = root.querySelector('[data-dots]');
    let index = 0;

    const step = () => {
      const s = slides.find(el => !el.hidden) || slides[0];
      const gap = parseFloat(getComputedStyle(track).columnGap || 16);
      return s.getBoundingClientRect().width + gap;
    };

    const visible = () => slides.filter(s => !s.hidden);

    const paint = () => {
      const vis = visible();
      if (!vis.length) { counter.textContent = '0 / 0'; return; }

      vis.forEach((s, i) => s.setAttribute('aria-label', `${i + 1} de ${vis.length}: ${s.querySelector('h3').textContent}`));

      // Espaçador à direita: permite alinhar o ÚLTIMO card à esquerda (senão o carrossel
      // trava antes do fim e o contador nunca chega em N / N).
      // Usa ::after com largura em px — padding no container encolheria os cards (flex-basis em %).
      const gap = parseFloat(getComputedStyle(track).columnGap || 16) || 16;
      const cardW = vis[0].getBoundingClientRect().width;
      const spacer = Math.max(0, Math.round(track.clientWidth - cardW - gap));
      const atual = parseFloat(getComputedStyle(track).getPropertyValue('--spacer')) || 0;
      if (Math.abs(atual - spacer) > 2) track.style.setProperty('--spacer', spacer + 'px');

      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const atEnd = track.scrollLeft >= maxScroll - 8;

      counter.textContent = `${Math.min(index + 1, vis.length)} / ${vis.length}`;
      prev.disabled = track.scrollLeft < 8;
      next.disabled = atEnd;
      dotsBox.querySelectorAll('button').forEach((b, i) => b.classList.toggle('is-active', i === index));
    };

    const go = (i) => {
      const vis = visible();
      index = Math.max(0, Math.min(i, vis.length - 1));
      track.scrollTo({ left: index * step(), behavior: reduce ? 'auto' : 'smooth' });
      paint();
    };

    const buildDots = () => {
      dotsBox.innerHTML = '';
      visible().forEach((_, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Ir para o projeto ${i + 1}`);
        b.addEventListener('click', () => go(i));
        dotsBox.appendChild(b);
      });
    };

    prev.addEventListener('click', () => go(index - 1));
    next.addEventListener('click', () => go(index + 1));

    track.addEventListener('scroll', () => {
      const vis = visible();
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const atEnd = track.scrollLeft >= maxScroll - 8;
      index = atEnd ? Math.max(0, vis.length - 1) : Math.round(track.scrollLeft / step());
      index = Math.min(index, Math.max(0, vis.length - 1));
      paint();
    }, { passive: true });

    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    });

    /* arrastar com o mouse */
    let down = false, startX = 0, startLeft = 0;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      down = true; startX = e.clientX; startLeft = track.scrollLeft;
      track.classList.add('dragging');
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      track.scrollLeft = startLeft - (e.clientX - startX);
    });
    addEventListener('pointerup', () => {
      down = false;
      track.classList.remove('dragging');
      go(Math.round(track.scrollLeft / step()));
    });

    /* filtros */
    root.querySelectorAll('[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        const f = btn.dataset.filter;
        root.querySelectorAll('[data-filter]').forEach(b => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        slides.forEach(s => {
          s.hidden = f !== 'todos' && !s.dataset.tags.split(' ').includes(f);
        });
        index = 0;
        track.scrollTo({ left: 0, behavior: 'auto' });
        buildDots();
        paint();
      });
    });

    buildDots();
    paint();
    addEventListener('resize', paint);
  }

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
