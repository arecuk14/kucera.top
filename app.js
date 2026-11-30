(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* theme */
  $$('input[name="theme"]').forEach(r => {
    r.checked = r.value === root.dataset.theme;
    r.addEventListener('change', () => {
      if (!r.checked) return;
      root.dataset.theme = r.value;
      try { localStorage.setItem('kucera-theme', r.value); } catch (e) {}
    });
  });

  /* mobile menu */
  const hdr = $('#hdr'), mb = hdr && $('.menu-btn', hdr);
  if (mb) {
    const set = o => { hdr.classList.toggle('open', o); mb.setAttribute('aria-expanded', String(o)); };
    mb.addEventListener('click', () => set(!hdr.classList.contains('open')));
    $$('.nav-links a', hdr).forEach(a => a.addEventListener('click', () => set(false)));
  }

  /* drawing frame with zone rulers + cursor readout */
  const frame = document.createElement('div');
  frame.className = 'frame';
  frame.setAttribute('aria-hidden', 'true');
  const band = (cls, labels) => {
    const d = document.createElement('div');
    d.className = 'fr ' + cls;
    labels.forEach(t => { const s = document.createElement('span'); s.textContent = t; d.appendChild(s); });
    const c = document.createElement('b'); c.className = 'cur'; d.appendChild(c);
    frame.appendChild(d);
    return c;
  };
  const nums = Array.from({ length: 12 }, (_, i) => i + 1), lets = ['A', 'B', 'C', 'D', 'E', 'F'];
  const cT = band('fr-t', nums), cB = band('fr-b', nums), cL = band('fr-l', lets), cR = band('fr-r', lets);
  const coord = document.createElement('div');
  coord.className = 'coord';
  frame.appendChild(coord);
  document.body.appendChild(frame);
  let mx = -1, my = -1, raf = 0;
  const pad = n => String(Math.max(0, Math.round(n))).padStart(4, '0');
  const paint = () => {
    raf = 0;
    const f = parseFloat(getComputedStyle(root).getPropertyValue('--frame')) || 0;
    cT.style.transform = cB.style.transform = `translateX(${mx}px)`;
    cL.style.transform = cR.style.transform = `translateY(${my - f}px)`;
    coord.textContent = `X ${pad(mx - f)}   Y ${pad(scrollY + my - f)}`;
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; frame.classList.add('track'); req(); }, { passive: true });
    addEventListener('scroll', () => { if (mx >= 0) req(); }, { passive: true });
    root.addEventListener('mouseleave', () => frame.classList.remove('track'));
  }

  /* live dimension over the name (px → mm @96 dpi) */
  const nw = $('.name-wrap'), dv = $('#dim-val');
  if (nw && dv) {
    const up = () => { dv.textContent = (nw.getBoundingClientRect().width * 25.4 / 96).toFixed(1).replace('.', ','); };
    up();
    if ('ResizeObserver' in window) new ResizeObserver(up).observe(nw);
    if (document.fonts) document.fonts.ready.then(up);
  }

  /* active nav item */
  const links = {};
  $$('.nav-links a[href^="#"]').forEach(a => { links[a.hash.slice(1)] = a; });
  if ('IntersectionObserver' in window && Object.keys(links).length) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        Object.values(links).forEach(a => a.classList.remove('on'));
        const a = links[e.target.id];
        if (a) a.classList.add('on');
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(links).forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* work timeline */
  /* positions are in months from 07/2024, fractional (0.5 = half a month) */
  const tog = (k, on) => $$(`[data-job="${k}"]`).forEach(x => x.classList.toggle('is-hl', on));
  const bindHl = el => {
    el.addEventListener('mouseenter', () => tog(el.dataset.job, true));
    el.addEventListener('mouseleave', () => tog(el.dataset.job, false));
  };
  $$('.job[data-job]').forEach(bindHl);
  const g = $('#gantt');
  if (g) {
    const S = 2024 * 12 + 6;
    const m = (y, mo) => y * 12 + (mo - 1) - S;
    const nowPos = () => {
      const d = new Date(), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return m(d.getFullYear(), d.getMonth() + 1) + (d.getDate() - 1 + d.getHours() / 24) / dim;
    };
    const rows = [
      { job: 'transporta', label: 'TRANSPORTA', spans: [], since: [m(2026, 10), '10/2026 – dosud'] },
      { job: 'jinova', label: 'JINOVA', spans: [[m(2025, 7) + .5, m(2025, 9), 'pol. 07/2025 – 08/2025'], [m(2026, 5) + .5, m(2026, 6), 'pol. 05/2026 – 05/2026'], [m(2026, 7), m(2026, 9), '07/2026 – 08/2026']] },
      { job: 'agrojilm', label: 'AGROJILM', spans: [[m(2024, 8) + .5, m(2024, 9), 'pol. 08/2024 – 08/2024'], [m(2025, 7), m(2025, 7) + .5, '07/2025 – pol. 07/2025']] },
      { job: 'delfi', label: 'DELFI REHAB', spans: [[m(2024, 7), m(2024, 8) + .5, '07/2024 – pol. 08/2024']] }
    ];
    const build = () => {
      const now = Math.max(m(2026, 10) + .05, nowPos());
      const N = Math.max(m(2026, 12) + 1, Math.floor(now) + 2);
      const pct = v => (v / N * 100).toFixed(3) + '%';
      const bar = (a, b, t, cls) => `<i class="g-bar${cls || ''}" style="left:${pct(a)};width:${pct(b - a)}" title="${t}"></i>`;
      let h = `<div class="g-head"><div></div><div class="g-scale" style="--n:${N}">`;
      for (let y = 2024; ; y++) {
        const a = Math.max(0, m(y, 1)), b = Math.min(N, m(y, 12) + 1);
        if (a >= N) break;
        h += `<div class="g-y" style="grid-column:${a + 1}/${b + 1}">${y}</div>`;
      }
      for (let i = 0; i < N; i++) h += `<div class="g-m" style="grid-column:${i + 1}">${((S + i) % 12) + 1}</div>`;
      h += '</div></div><div class="g-body">';
      rows.forEach(r => {
        let bars = r.spans.map(([a, b, t]) => bar(a, b, t)).join('');
        if (r.since) bars += bar(r.since[0], now, r.since[1], ' now');
        h += `<div class="g-row" data-job="${r.job}"><div class="g-label">${r.label}</div><div class="g-track" style="--n:${N}">${bars}</div></div>`;
      });
      h += `<div class="g-today" style="left:calc(var(--gl) + (100% - var(--gl)) * ${(now / N).toFixed(5)})"><span>dnes</span></div></div>`;
      g.innerHTML = h;
      $$('.g-row', g).forEach(row => {
        bindHl(row);
        row.addEventListener('click', () => {
          const t = $(`.job[data-job="${row.dataset.job}"]`);
          if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 120, behavior: 'smooth' });
        });
      });
    };
    build();
    setInterval(build, 60 * 60 * 1000);
  }

  /* PDF lightbox */
  const lb = $('#lb');
  if (!lb) return;
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const body = $('#lb-body'), titleEl = $('#lb-title'), zoomEl = $('#lb-zoom'), dl = $('#lb-dl'), closeBtn = $('#lb-close'), modeBtn = $('#lb-mode');
  let libPromise = null, doc = null, zoom = 1, fitScale = 1, gen = 0, lastFocus = null, bp = false;

  const loadLib = () => {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!libPromise) libPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = PDFJS + 'pdf.min.js';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(window.pdfjsLib); };
      s.onerror = () => { libPromise = null; rej(); };
      document.head.appendChild(s);
    });
    return libPromise;
  };
  const msg = t => { body.innerHTML = '<div class="lb-msg">' + t + '</div>'; };
  const render = () => {
    if (!doc) return;
    const my = ++gen, scale = fitScale * zoom, dpr = Math.min(window.devicePixelRatio || 1, 2);
    zoomEl.textContent = Math.round(zoom * 100) + ' %';
    const wrap = document.createElement('div');
    wrap.className = 'lb-pages' + (bp ? ' bp' : '');
    let chain = Promise.resolve();
    for (let n = 1; n <= doc.numPages; n++) {
      chain = chain.then(() => {
        if (my !== gen) return;
        return doc.getPage(n).then(page => {
          if (my !== gen) return;
          const vp = page.getViewport({ scale: scale * dpr });
          const c = document.createElement('canvas');
          c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
          c.style.width = Math.floor(vp.width / dpr) + 'px';
          c.style.height = Math.floor(vp.height / dpr) + 'px';
          wrap.appendChild(c);
          if (n === 1) { body.innerHTML = ''; body.appendChild(wrap); }
          return page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        });
      });
    }
  };
  const computeFit = () => doc.getPage(1).then(p => {
    const vp = p.getViewport({ scale: 1 });
    const avail = body.clientWidth - (window.innerWidth < 760 ? 24 : 56);
    fitScale = Math.max(0.2, avail / vp.width);
  });
  const open = (src, title) => {
    lastFocus = document.activeElement;
    titleEl.textContent = title;
    dl.href = src;
    dl.setAttribute('download', src.split('/').pop());
    lb.hidden = false;
    document.body.classList.add('lb-open');
    closeBtn.focus();
    doc = null; zoom = 1;
    msg('Načítám výkres…');
    loadLib()
      .then(lib => lib.getDocument(src).promise)
      .then(d => { doc = d; return computeFit(); })
      .then(render)
      .catch(() => {
        body.innerHTML = '<iframe src="' + src + '#view=FitH" title="' + title + '"></iframe>';
        zoomEl.textContent = '';
      });
  };
  const close = () => {
    gen++;
    lb.hidden = true;
    document.body.classList.remove('lb-open');
    body.innerHTML = '';
    if (doc) { doc.destroy(); doc = null; }
    if (lastFocus) lastFocus.focus();
  };
  const setZoom = z => { zoom = Math.min(4, Math.max(0.5, z)); render(); };

  $$('[data-pdf]').forEach(el => el.addEventListener('click', () => open(el.dataset.pdf, el.dataset.title)));
  closeBtn.addEventListener('click', close);
  modeBtn.addEventListener('click', () => {
    bp = !bp;
    modeBtn.setAttribute('aria-pressed', String(bp));
    modeBtn.textContent = bp ? 'Originál' : 'Blueprint';
    const w = $('.lb-pages', body);
    if (w) w.classList.toggle('bp', bp);
  });
  $$('[data-zoom]', lb).forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.zoom;
    if (a === 'in') setZoom(zoom * 1.25); else if (a === 'out') setZoom(zoom / 1.25); else setZoom(1);
  }));
  body.addEventListener('click', e => { if (e.target === body) close(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === '+' || e.key === '=') setZoom(zoom * 1.25);
    else if (e.key === '-') setZoom(zoom / 1.25);
    else if (e.key === 'Tab') {
      const f = $$('button, a[href]', lb), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  body.addEventListener('wheel', e => {
    if (!doc || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    setZoom(e.deltaY < 0 ? zoom * 1.1 : zoom / 1.1);
  }, { passive: false });
  let rt;
  addEventListener('resize', () => {
    if (lb.hidden || !doc) return;
    clearTimeout(rt);
    rt = setTimeout(() => computeFit().then(render), 200);
  });
})();
