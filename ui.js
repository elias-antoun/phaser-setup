/* Interactions for the guide, ported to plain CSS and JS from ui lab by Yash Bavadiya
   (https://github.com/xevrion/ui-lab, MIT, see LICENSES/ui-lab-MIT.txt).

   Everything here enhances markup that already works: index.html is the whole guide, and each
   feature below stands alone, so one failing never takes the page or another feature with it. */
(() => {
  'use strict';

  const SITE = 'https://elias-antoun.github.io/phaser-setup/';
  const STILL = matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = matchMedia('(hover: hover) and (pointer: fine)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'html') n.innerHTML = v; // only ever literal markup from this file
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter((k) => k != null));
    return n;
  }
  const icon = (paths, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${paths}</svg>`;
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'checkbox');

  function goTo(node) {
    const d = node.closest('details');
    if (d) d.open = true;
    node.scrollIntoView({ block: 'start' });
    if (node.classList.contains('step')) { node.classList.remove('arrived'); void node.offsetWidth; node.classList.add('arrived'); }
  }
  function copyText(text) {
    const old = () => {
      const t = el('textarea', { class: 'ui-sr' }); t.value = text; document.body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok ? Promise.resolve() : Promise.reject(new Error('copy blocked'));
    };
    return navigator.clipboard?.writeText ? navigator.clipboard.writeText(text).catch(old) : old();
  }

  // The pill travels like an inchworm: the edge facing the move leaves and lands first.
  function movePill(pill, left, right, axis = ['left', 'right']) {
    const goingBack = left < (pill._a ?? left);
    const [lead, trail] = STILL.matches || pill._a === undefined ? ['0s', '0s'] : ['0.18s', '0.36s'];
    pill.style.transitionDuration = goingBack ? `${lead}, ${trail}` : `${trail}, ${lead}`;
    pill.style[axis[0]] = `${left}px`; pill.style[axis[1]] = `${right}px`;
    pill._a = left;
  }

  function dressCopy(b) {
    b.replaceChildren(el('span', { style: 'display:grid', html: icon('<rect class="back" x="4" y="4" width="11" height="11" rx="2.5"/><rect class="sheet" x="8.5" y="8.5" width="11" height="11" rx="2.5" fill="var(--code-bg)"/><path class="check" d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/>') }), el('span', { class: 'copy-label' }, 'Copy'));
  }

  // ---------- features ----------
  const features = {
    dotGrid() {
      const hero = $('.hero'), canvas = el('canvas', { class: 'dots', 'aria-hidden': 'true' }), ctx = canvas.getContext('2d');
      hero.prepend(canvas); hero.classList.add('has-dots');
      const GAP = 22, FIELD = 96, PUSH = 9, STIFF = 170, DAMP = 18;
      let dots = [], w = 0, h = 0, px = -1e4, py = -1e4, rings = [], raf = 0, last = 0, seen = true;
      const layout = () => {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        w = hero.clientWidth; h = hero.clientHeight;
        canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        dots = [];
        for (let y = (h % GAP) / 2; y < h; y += GAP) for (let x = (w % GAP) / 2; x < w; x += GAP) dots.push({ x, y, dx: 0, dy: 0, vx: 0, vy: 0 });
        draw();
      };
      const draw = () => {
        ctx.clearRect(0, 0, w, h);
        for (const d of dots) {
          const e = Math.min(Math.hypot(d.dx, d.dy) / PUSH, 1);
          ctx.fillStyle = e > 0.05 ? `rgba(255, 140, 124, ${0.16 + e * 0.6})` : 'rgba(237, 242, 249, 0.13)';
          const r = 1.1 + e * 0.9;
          ctx.fillRect(d.x + d.dx - r, d.y + d.dy - r, r * 2, r * 2);
        }
      };
      const tick = (t) => {
        const dt = Math.min((t - last) / 1000 || 0.016, 0.033); last = t;
        rings = rings.filter((r) => (r.r += 620 * dt) < w);
        let busy = rings.length > 0;
        for (const d of dots) {
          let tx = 0, ty = 0;
          const ax = d.x - px, ay = d.y - py, dist = Math.hypot(ax, ay);
          if (dist < FIELD && dist > 0) { const f = (1 - dist / FIELD) ** 2 * PUSH / dist; tx = ax * f; ty = ay * f; }
          for (const r of rings) {
            const bx = d.x - r.x, by = d.y - r.y, bd = Math.hypot(bx, by), off = Math.abs(bd - r.r);
            if (off < 24 && bd > 0) { const f = (1 - off / 24) * 11 * Math.max(0, 1 - r.r / 700) / bd; tx += bx * f; ty += by * f; }
          }
          d.vx += ((tx - d.dx) * STIFF - d.vx * DAMP) * dt; d.vy += ((ty - d.dy) * STIFF - d.vy * DAMP) * dt;
          d.dx += d.vx * dt; d.dy += d.vy * dt;
          if (Math.abs(d.vx) + Math.abs(d.vy) > 0.05) busy = true;
        }
        draw();
        raf = busy && seen ? requestAnimationFrame(tick) : 0;
      };
      const wake = () => { if (!raf && seen && !STILL.matches) { last = performance.now(); raf = requestAnimationFrame(tick); } };
      layout();
      new ResizeObserver(layout).observe(hero);
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(hero);
      hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = hero.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; wake(); });
      hero.addEventListener('pointerleave', () => { px = py = -1e4; wake(); });
      hero.addEventListener('pointerdown', (e) => { if (e.target.closest('a')) return; const r = hero.getBoundingClientRect(); rings = [...rings.slice(-2), { x: e.clientX - r.left, y: e.clientY - r.top, r: 0 }]; wake(); });
    },

    navPill() {
      const inner = $('.subnav-inner'), pill = el('span', { class: 'pill', 'aria-hidden': 'true' });
      inner.append(pill); inner.classList.add('has-pill');
      let now;
      const place = () => {
        const a = $('a[aria-current="true"]', inner);
        if (!a) return;
        pill.style.top = `${a.offsetTop}px`; pill.style.height = `${a.offsetHeight}px`;
        movePill(pill, a.offsetLeft, inner.scrollWidth - a.offsetLeft - a.offsetWidth - (inner.scrollWidth - inner.clientWidth));
        // On a phone the row scrolls, so keep the current section in view.
        if (a !== now && inner.scrollWidth > inner.clientWidth) inner.scrollTo({ left: a.offsetLeft - inner.clientWidth / 2 + a.offsetWidth / 2, behavior: STILL.matches ? 'auto' : 'smooth' });
        now = a;
      };
      new MutationObserver(place).observe(inner, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
      new ResizeObserver(place).observe(inner);
      document.fonts?.ready.then(place); place();
    },

    readingProgress() {
      const bar = el('span', { class: 'read-bar', 'aria-hidden': 'true' });
      $('.subnav').append(bar);
      if (CSS.supports('animation-timeline: scroll()') && !STILL.matches) return;
      const set = () => { bar.style.transform = `scaleX(${scrollY / Math.max(root.scrollHeight - innerHeight, 1)})`; };
      addEventListener('scroll', set, { passive: true }); set();
    },

    themeToggle() {
      const rays = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `<line class="ray" style="--i:${i}" x1="${12 + 7.5 * c}" y1="${12 + 7.5 * s}" x2="${12 + 10 * c}" y2="${12 + 10 * s}"/>`; }).join('');
      const btn = el('button', { class: 'tool', type: 'button', id: 'theme-toggle', html: icon(`<mask id="bite"><rect width="24" height="24" fill="#fff" stroke="none"/><circle class="bite" r="7.5" fill="#000" stroke="none"/></mask><g class="sun">${rays}<circle class="disc" cx="12" cy="12" mask="url(#bite)"/></g>`) });
      tools.append(btn);
      const dark = () => getComputedStyle(root).colorScheme === 'dark';
      const paint = () => { btn.classList.toggle('is-dark', dark()); const t = dark() ? 'Switch to light' : 'Switch to dark'; btn.setAttribute('aria-label', t); btn.dataset.tip = t; };
      ui.toggleTheme = () => {
        const next = dark() ? 'light' : 'dark', system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        window.guideTheme(next);
        try { if (next === system) localStorage.removeItem('phaser-theme'); else localStorage.setItem('phaser-theme', next); } catch {}
        paint();
      };
      btn.onclick = ui.toggleTheme;
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint); paint();
    },

    directionalUnderline() {
      $$('main a[href], footer a[href]').filter((a) => !a.closest('figure, .share') && !a.classList.contains('part') && a.textContent.trim()).forEach((a) => {
        a.classList.add('du');
        const side = (e) => { const r = a.getBoundingClientRect(); a.style.setProperty('--side', e.clientX > r.left + r.width / 2 ? '100%' : '0%'); };
        a.addEventListener('pointerenter', side); a.addEventListener('pointerleave', side);
      });
    },

    copyButtons() {
      $$('.copy').forEach(dressCopy);
    },

    diagramHotspots() {
      const img = $('.diagram svg'), frame = el('div', { class: 'frame' }), stage = el('div', { class: 'stage' }, frame);
      img.replaceWith(stage); frame.append(img);
      const card = el('div', { class: 'spot-card', role: 'status' }), line = el('span', { class: 'leader', 'aria-hidden': 'true' });
      let open = null;
      const spots = Object.entries(PARTS).map(([key, p]) => {
        const b = el('button', { class: 'spot', type: 'button', 'aria-label': p.name, 'aria-expanded': 'false', style: `left:${p.x * 100}%;top:${p.y * 100}%` });
        b.onclick = () => show(open === key ? null : key);
        frame.append(b); return [key, b];
      });
      frame.append(line); stage.append(card);
      function show(key) {
        open = key;
        spots.forEach(([k, b]) => b.setAttribute('aria-expanded', String(k === key)));
        if (!key) { card.classList.remove('on'); line.style.opacity = 0; return; }
        const p = PARTS[key], W = stage.clientWidth, H = img.getBoundingClientRect().height;
        card.replaceChildren(el('b', {}, p.name), el('p', {}, p.text));
        const fresh = !card.classList.contains('on'); card.classList.add('on');
        if (W < 560) return;
        const w = card.offsetWidth, h = card.offsetHeight, x = p.x * W, y = p.y * H, G = 46;
        // The side that hides the fewest other parts wins, then the one needing the least nudging.
        const best = [[x + G, y - h / 2], [x - G - w, y - h / 2], [x - w / 2, y - G - h], [x - w / 2, y + G]].map(([l, t]) => {
          const cl = clamp(l, 10, W - w - 10), ct = clamp(t, 10, H - h - 10);
          const hides = spots.filter(([k]) => { const q = PARTS[k]; return q.x * W > cl - 14 && q.x * W < cl + w + 14 && q.y * H > ct - 14 && q.y * H < ct + h + 14; });
          return { cl, ct, cost: hides.length * 400 + (hides.some(([k]) => k === key) ? 5000 : 0) + Math.hypot(cl - l, ct - t) };
        }).sort((a, b) => a.cost - b.cost)[0];
        if (fresh || STILL.matches) { card.style.transition = 'opacity 0.15s'; }
        card.style.transform = `translate(${best.cl}px, ${best.ct}px)`; void card.offsetWidth; card.style.transition = '';
        const ex = clamp(x, best.cl, best.cl + w), ey = clamp(y, best.ct, best.ct + h), len = Math.hypot(ex - x, ey - y), ang = Math.atan2(ey - y, ex - x);
        line.style.cssText = `left:${x}px;top:${y - 1}px;width:${Math.max(len - 11, 0)}px;transform:rotate(${ang}rad) translateX(11px);opacity:1`;
        if (!STILL.matches) line.animate([{ width: 0 }, { width: line.style.width }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
      }
      ui.showPart = (key) => { goTo($('#setup')); show(key); };
      stage.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { const k = open; show(null); spots.find(([s]) => s === k)[1].focus(); } });
      document.addEventListener('pointerdown', (e) => { if (open && !e.target.closest('.stage, .part')) show(null); });
      new ResizeObserver(() => { if (open) show(open); }).observe(img);
      $('.diagram figcaption').append(' Pick a dot to see what a part does.');
    },

    beamDemo() {
      // Lab 2 in small. For an equally weighted array the level against steering angle is the array
      // factor, |sin(N x) / (N sin x)| with x = pi d (sin steer - sin source) / wavelength. The
      // numbers are the lab manual's: 14 mm between elements, 10.3 GHz.
      const D = 14, WAVE = 299.792458 / 10.3, CX = 320, CY = 300, R = 250, FLOOR = -30, LIMIT = 80, rad = Math.PI / 180;
      const spot = (deg, r) => [CX + r * Math.sin(deg * rad), CY - r * Math.cos(deg * rad)];
      const level = (steer, source, n) => { const x = Math.PI * D / WAVE * (Math.sin(steer * rad) - Math.sin(source * rad)), s = n * Math.sin(x); return Math.abs(s) < 1e-9 ? 0 : Math.max(20 * Math.log10(Math.abs(Math.sin(n * x) / s) + 1e-9), FLOOR); };
      const arc = (r) => `<path class="grid" d="M${spot(-90, r)} A${r} ${r} 0 0 1 ${spot(90, r)}"/>`;
      const ticks = [-60, -30, 0, 30, 60].map((a) => { const [x, y] = spot(a, R), [tx, ty] = spot(a, R - 16); return `<path class="grid" d="M${CX} ${CY} L${x} ${y}"/><text x="${tx}" y="${ty + 5}">${a}\u00b0</text>`; }).join('');
      const patches = Array.from({ length: 8 }, (_, i) => `<rect class="el" x="${CX - 47 + i * 12}" y="${CY + 4}" width="10" height="14" rx="2"/>`).join('');
      const scene = el('div', { class: 'scene', html: `<svg viewBox="0 0 640 326"><g aria-hidden="true">${[1, 2 / 3, 1 / 3].map((k) => arc(R * k)).join('')}${ticks}<path class="lobe" d=""/>${patches}</g><g class="src" role="slider" tabindex="0" aria-label="HB100 position" aria-valuemin="-${LIMIT}" aria-valuemax="${LIMIT}"><circle r="26" class="hit"/><rect class="body" x="-15" y="-13" width="30" height="20" rx="4"/><rect class="face" x="-11" y="7" width="22" height="5" rx="1.5"/></g></svg>` });
      const lobe = $('.lobe', scene), src = $('.src', scene), svg = $('svg', scene), els = $$('.el', scene), say = el('p', { class: 'sim-say' });
      const pill = el('span', { class: 'pill', 'aria-hidden': 'true' }), pick = el('div', { class: 'seg-ctl', role: 'group', 'aria-label': 'Array elements switched on' }, pill);
      let at = 20, n = 8, raf = 0;
      const paint = () => {
        const a = clamp(at, -89, 89), pts = [];
        for (let s = -90; s <= 90; s += 0.5) pts.push(spot(s, R * (1 - level(s, a, n) / FLOOR)).map((v) => v.toFixed(1)));
        lobe.setAttribute('d', `M${CX} ${CY} L${pts.join(' L')} Z`);
        const [x, y] = spot(at, R + 24); src.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${at.toFixed(1)})`);
        const deg = Math.round(clamp(at, -LIMIT, LIMIT)), side = deg ? `${Math.abs(deg)}\u00b0 to the ${deg > 0 ? 'right' : 'left'}` : 'straight ahead';
        src.setAttribute('aria-valuenow', deg); src.setAttribute('aria-valuetext', side);
        els.forEach((e, i) => e.classList.toggle('off', Math.abs(i - 3.5) > n / 2)); // the middle ones stay on, as in the lab
        say.textContent = `HB100 ${side}. The signal peaks when the array is steered to ${deg}\u00b0.`;
      };
      const settle = () => { // past the end it stretches like rubber, then springs back
        const from = at, to = clamp(at, -LIMIT, LIMIT); if (from === to) return;
        if (STILL.matches) { at = to; paint(); return; }
        const t0 = performance.now(), f = (t) => { const k = clamp((t - t0) / 260, 0, 1); at = from + (to - from) * (1 - (1 - k) ** 3); paint(); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
      };
      const aim = (e) => {
        const b = svg.getBoundingClientRect(), k = 640 / b.width, raw = Math.atan2((e.clientX - b.left) * k - CX, Math.max(CY - (e.clientY - b.top) * k, 1)) / rad;
        const over = Math.abs(raw) - LIMIT; at = over > 0 ? Math.sign(raw) * (LIMIT + over * 0.4) : raw; paint();
      };
      svg.addEventListener('pointerdown', (e) => { if (e.button) return; cancelAnimationFrame(raf); svg.setPointerCapture(e.pointerId); src.focus({ preventScroll: true }); aim(e); });
      svg.addEventListener('pointermove', (e) => { if (svg.hasPointerCapture(e.pointerId)) aim(e); });
      ['pointerup', 'pointercancel'].forEach((t) => svg.addEventListener(t, settle));
      src.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 10 : 1, to = { ArrowLeft: at - step, ArrowDown: at - step, ArrowRight: at + step, ArrowUp: at + step, Home: -LIMIT, End: LIMIT }[e.key];
        if (to === undefined) return; e.preventDefault(); cancelAnimationFrame(raf); at = clamp(Math.round(to), -LIMIT, LIMIT); paint();
      });
      const place = () => { const b = $('[aria-pressed="true"]', pick); movePill(pill, b.offsetLeft, pick.clientWidth - b.offsetLeft - b.offsetWidth); };
      [8, 4, 2].forEach((count) => { const b = el('button', { type: 'button', 'aria-pressed': String(count === n) }, `${count} elements`); b.onclick = () => { n = count; $$('button', pick).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); place(); paint(); }; pick.append(b); });
      const box = el('div', { class: 'sim', role: 'group', 'aria-label': 'Lab 2 demo: signal level against steering angle' }, el('div', { class: 'sim-head' }, el('b', {}, 'After Lab 2: drag the HB100 and compare'), pick), scene, say, el('p', { class: 'sim-note' }, 'The ideal curve for 14 mm spacing at 10.3 GHz, 10 dB per ring. The real plot is noisier.'));
      // Last in the section, so the lab is done on the real board first.
      $('#labs').append(box); paint(); place(); document.fonts?.ready.then(() => { pill._a = undefined; place(); }); new ResizeObserver(() => { pill._a = undefined; place(); }).observe(pick);
    },

    backToTop() {
      const btn = el('button', { class: 'totop', type: 'button', 'aria-label': 'Back to top', html: icon('<circle class="ring" cx="23" cy="23" r="20.5" pathLength="1"/><path class="arr" d="M23 30V17M17 22.5l6-6 6 6"/>', 46) });
      document.body.append(btn);
      const ring = $('.ring', btn);
      const set = () => { const k = scrollY / Math.max(root.scrollHeight - innerHeight, 1); ring.style.strokeDashoffset = 1 - k; btn.classList.toggle('on', k > 0.12); };
      btn.onclick = () => scrollTo({ top: 0, behavior: STILL.matches ? 'auto' : 'smooth' });
      addEventListener('scroll', set, { passive: true }); set();
    },

    share() {
      const box = el('span', { class: 'share' }), btn = el('button', { type: 'button', 'aria-expanded': 'false' }, 'Share this guide');
      const copy = el('button', { type: 'button' }, 'Copy link'), qr = el('button', { type: 'button' }, 'QR code');
      const mail = el('a', { href: `mailto:?subject=${encodeURIComponent('Phaser guide')}&body=${encodeURIComponent(SITE)}` }, 'Email');
      box.append(btn, el('span', { class: 'share-panel' }, el('div', {}, copy, mail, qr)));
      btn.onclick = () => { const v = box.classList.toggle('open'); btn.setAttribute('aria-expanded', String(v)); };
      ui.copyLink = () => copyText(SITE).then(() => { copy.textContent = 'Link copied'; }, () => { copy.textContent = 'Copy failed'; }).then(() => setTimeout(() => { copy.textContent = 'Copy link'; }, 1600));
      copy.onclick = ui.copyLink; qr.onclick = () => ui.showQr();
      $('footer').append(el('p', {}, box));
    },

    qrReveal() {
      const size = QR.n + 4, box = el('dialog', { class: 'modal qr', 'aria-label': 'QR code for this guide' });
      ui.showQr = () => {
        box.innerHTML = `<svg viewBox="-2 -2 ${size} ${size}" role="img" aria-label="QR code that opens this guide" shape-rendering="crispEdges">${QR.rows.map((d, i) => `<path style="--i:${i}" d="${d}"/>`).join('')}</svg><p>Scan to open the guide on your phone and keep it beside the array.</p>`;
        box.showModal();
      };
      box.addEventListener('click', () => box.close()); document.body.append(box);
    },

    commandPalette() {
      const input = el('input', { type: 'text', placeholder: 'Find a step, a command, a problem\u2026', 'aria-label': 'Search the guide', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list', autocomplete: 'off', spellcheck: 'false' });
      const list = el('ul', { id: 'palette-list', role: 'listbox', 'aria-label': 'Results' }), box = el('dialog', { class: 'modal palette', 'aria-label': 'Search the guide' }, input, list);
      document.body.append(box);
      const jump = (n) => () => goTo(n);
      const base = () => [
        ...$$('main > section').flatMap((s) => [...$$('.step', s).map((n) => ({ g: $('h2', s).textContent, t: $('h3', n).textContent, run: jump(n) })), ...$$('h3.lab-h', s).map((h) => ({ g: 'Labs', t: h.textContent, run: jump(h) }))]),
        ...Object.entries(PARTS).map(([k, p]) => ({ g: 'In the setup', t: p.name, deep: true, run: () => ui.showPart(k) })),
        { g: 'Labs', t: 'Lab 2 demo: move the HB100', run: jump($('.sim')) },
        ...$$('#help details').map((d) => ({ g: 'Help', t: $('summary', d).textContent, run: () => { d.open = true; goTo(d); } })),
        ...$$('.path code').map((c) => ({ g: 'Copy', t: c.textContent, note: 'copy', run: () => copyText(c.textContent) })),
        { g: 'Actions', t: 'Switch between light and dark', run: ui.toggleTheme }, { g: 'Actions', t: 'Copy the link to this guide', run: ui.copyLink },
        { g: 'Actions', t: 'Show the QR code', run: () => ui.showQr() }, { g: 'Actions', t: 'Keyboard shortcuts', run: () => ui.showKeys() },
      ];
      // A run of letters first, then the letters in order: "sysb" still finds System Builder.
      const match = (t, q) => {
        const low = t.toLowerCase(), i = low.indexOf(q);
        if (i >= 0) return { hits: [...q].map((_, k) => i + k), rank: i === 0 ? 0 : 1 };
        if (q.length < 3) return null;
        const hits = []; let at = -1;
        for (const ch of q.replace(/\s/g, '')) { at = low.indexOf(ch, at + 1); if (at < 0) return null; hits.push(at); }
        return hits[hits.length - 1] - hits[0] < q.length * 3 ? { hits, rank: 2 } : null;
      };
      let all = [], shown = [], cur = 0;
      const select = (i) => { cur = (i + shown.length) % shown.length || 0; $$('[role="option"]', list).forEach((n, k) => { n.setAttribute('aria-selected', String(k === cur)); if (k === cur) { n.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', n.id); } }); };
      const run = (i) => { const x = shown[i]; if (!x) return; box.close(); x.run(); };
      const render = () => {
        const q = input.value.trim().toLowerCase();
        shown = q ? all.map((x) => ({ x, m: match(x.t, q) })).filter((r) => r.m && (!r.x.deep || r.m.rank < 2)).sort((a, b) => a.m.rank - b.m.rank).slice(0, 14).map((r) => ({ ...r.x, hits: r.m.hits })) : all.filter((x) => !x.deep);
        const groups = [...new Set(shown.map((x) => x.g))]; shown = groups.flatMap((g) => shown.filter((x) => x.g === g));
        list.replaceChildren(); let g = '';
        shown.forEach((x, i) => {
          if (x.g !== g) { g = x.g; list.append(el('li', { class: 'grp', role: 'presentation' }, g)); }
          const hits = new Set(x.hits), text = el('span', {}, ...[...x.t].map((ch, k) => (hits.has(k) ? el('mark', {}, ch) : ch)));
          const li = el('li', { role: 'option', id: `pal-${i}`, 'aria-selected': 'false' }, text, x.note ? el('small', {}, x.note) : null);
          li.onpointermove = () => { if (cur !== i) select(i); }; li.onclick = () => run(i); list.append(li);
        });
        if (shown.length) select(0); else list.append(el('li', { class: 'none' }, `Nothing matches \u201c${input.value.trim()}\u201d. Try a step, a lab or an error.`));
      };
      ui.openPalette = () => { if ($('dialog[open]')) return; all = base(); input.value = ''; render(); box.showModal(); input.focus(); };
      input.oninput = render;
      input.onkeydown = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) select(cur + (e.key === 'ArrowDown' ? 1 : -1)); } else if (e.key === 'Enter') { e.preventDefault(); run(cur); } };
      box.addEventListener('pointerdown', (e) => { if (e.target === box) box.close(); });
      const btn = el('button', { class: 'tool', type: 'button', id: 'open-palette', 'aria-label': 'Search the guide', 'data-tip': 'Search', 'data-keys': `${MOD} K`, html: icon('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>') });
      btn.onclick = ui.openPalette; tools.prepend(btn);
    },

    shortcuts() {
      const rows = [[[MOD, 'K'], 'Search the guide'], [['N'], 'Next section'], [['P'], 'Previous section'], [['T'], 'Light or dark'], [['?'], 'This list']];
      const lines = rows.map(([keys, what]) => { const d = el('div', {}, what, el('span', {}, ...keys.flatMap((k) => [el('kbd', { class: 'kbd' }, k), ' ']))); d._keys = keys; return d; });
      const box = el('dialog', { class: 'modal sheet', 'aria-label': 'Keyboard shortcuts' }, el('h2', {}, 'Keyboard shortcuts'), ...lines);
      document.body.append(box);
      box.addEventListener('pointerdown', (e) => { if (e.target === box) box.close(); });
      ui.showKeys = () => { if (!$('dialog[open]')) box.showModal(); };
      const sections = $$('main > section');
      document.addEventListener('keydown', (e) => {
        const mod = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
        if (box.open) { // Each key lights its row, so the list can be tried out.
          const d = lines.find((l) => l._keys[l._keys.length - 1] === k && (l._keys.length > 1) === mod);
          if (d) { e.preventDefault(); d.classList.add('flash'); $$('.kbd', d).forEach((n) => n.classList.add('down')); setTimeout(() => { d.classList.remove('flash'); $$('.kbd', d).forEach((n) => n.classList.remove('down')); }, 140); }
          return;
        }
        if (mod && !e.shiftKey && !e.altKey && k === 'K') { e.preventDefault(); ui.openPalette(); return; }
        if (mod || e.altKey || e.repeat || typing(e.target) || $('dialog[open]')) return;
        if (k === '?') { e.preventDefault(); ui.showKeys(); }
        else if (k === 'T') ui.toggleTheme();
        else if (k === 'N' || k === 'P') {
          const tops = sections.map((s) => s.getBoundingClientRect().top), i = k === 'N' ? tops.findIndex((t) => t > 80) : tops.filter((t) => t < 50).length - 1;
          if (sections[i]) goTo(sections[i]);
        }
      });
    },

    tooltips() {
      const tip = el('div', { class: 'tip-pop', role: 'presentation' }); document.body.append(tip);
      let timer;
      const show = (n) => {
        tip.replaceChildren(n.dataset.tip, n.dataset.keys ? el('kbd', { class: 'kbd' }, n.dataset.keys) : '');
        const r = n.getBoundingClientRect(), up = r.top > innerHeight / 2;
        tip.style.transform = `translate(${clamp(r.left + r.width / 2 - tip.offsetWidth / 2, 8, innerWidth - tip.offsetWidth - 8)}px, ${up ? r.top - tip.offsetHeight - 8 : r.bottom + 8}px)`;
        void tip.offsetWidth; tip.classList.add('on');
      };
      const hide = () => { clearTimeout(timer); tip.classList.remove('on'); };
      $$('[data-tip]').forEach((n) => {
        // One tooltip for them all: warm, it glides to the next control instead of blinking.
        n.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { clearTimeout(timer); timer = setTimeout(() => show(n), tip.classList.contains('on') ? 0 : 350); } });
        n.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(hide, 90); });
        n.addEventListener('focus', () => { if (n.matches(':focus-visible')) show(n); });
        n.addEventListener('blur', hide); n.addEventListener('click', hide);
      });
    },
  };

  // Where each part sits on the setup diagram (its 760 x 300 viewBox), and what it does.
  const at = (x, y) => ({ x: x / 760, y: y / 300 });
  const PARTS = {
    laptop: { ...at(110, 140), name: 'Your laptop', text: 'Runs UltraVNC Viewer, which shows the Pi\u2019s desktop and lets you control it.' },
    ethernet: { ...at(248, 150), name: 'Ethernet cable', text: 'Laptop to Raspberry Pi. The Pi answers at 10.42.0.1.' },
    pi: { ...at(420, 90), name: 'Raspberry Pi', text: 'The computer inside the Phaser. The lab software runs here, not on your laptop.' },
    pluto: { ...at(420, 158), name: 'Pluto', text: 'The software radio. It digitises what the array receives.' },
    array: { ...at(473, 199), name: 'Antenna array', text: 'Eight elements, 14 mm apart. Shifting their phases steers the beam.' },
    power: { ...at(400, 254), name: 'USB-C power', text: 'Plug this in first. The Pi takes about 1 minute to start.' },
    distance: { ...at(593, 262), name: 'Distance', text: 'About 1.5 m, straight in front of the array.' },
    hb100: { ...at(690, 150), name: 'HB100', text: 'The 10.5 GHz source, on its own power bank. Flat antenna side towards the array, at the same height.' },
  };
  const QR = {n:33,rows:['M0 0h7v1h-7zM13 0h1v1h-1zM16 0h5v1h-5zM23 0h2v1h-2zM26 0h7v1h-7z','M0 1h1v1h-1zM6 1h1v1h-1zM9 1h1v1h-1zM11 1h7v1h-7zM22 1h1v1h-1zM26 1h1v1h-1zM32 1h1v1h-1z','M0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h2v1h-2zM11 2h1v1h-1zM13 2h1v1h-1zM15 2h1v1h-1zM17 2h8v1h-8zM26 2h1v1h-1zM28 2h3v1h-3zM32 2h1v1h-1z','M0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h3v1h-3zM14 3h1v1h-1zM16 3h1v1h-1zM19 3h1v1h-1zM22 3h1v1h-1zM26 3h1v1h-1zM28 3h3v1h-3zM32 3h1v1h-1z','M0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h6v1h-6zM15 4h1v1h-1zM18 4h1v1h-1zM22 4h3v1h-3zM26 4h1v1h-1zM28 4h3v1h-3zM32 4h1v1h-1z','M0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM10 5h8v1h-8zM21 5h2v1h-2zM26 5h1v1h-1zM32 5h1v1h-1z','M0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM26 6h7v1h-7z','M8 7h1v1h-1zM10 7h2v1h-2zM14 7h2v1h-2zM21 7h3v1h-3z','M0 8h1v1h-1zM2 8h5v1h-5zM9 8h1v1h-1zM12 8h2v1h-2zM15 8h1v1h-1zM17 8h1v1h-1zM22 8h2v1h-2zM26 8h5v1h-5z','M0 9h1v1h-1zM3 9h1v1h-1zM8 9h2v1h-2zM11 9h2v1h-2zM16 9h1v1h-1zM18 9h2v1h-2zM21 9h1v1h-1zM23 9h1v1h-1zM26 9h2v1h-2zM29 9h2v1h-2zM32 9h1v1h-1z','M3 10h2v1h-2zM6 10h2v1h-2zM11 10h1v1h-1zM15 10h1v1h-1zM18 10h1v1h-1zM28 10h1v1h-1zM30 10h2v1h-2z','M2 11h1v1h-1zM4 11h2v1h-2zM8 11h3v1h-3zM12 11h1v1h-1zM14 11h1v1h-1zM16 11h1v1h-1zM19 11h4v1h-4zM24 11h3v1h-3zM28 11h3v1h-3z','M1 12h1v1h-1zM6 12h1v1h-1zM8 12h3v1h-3zM18 12h2v1h-2zM22 12h1v1h-1zM24 12h2v1h-2zM28 12h2v1h-2zM32 12h1v1h-1z','M2 13h1v1h-1zM7 13h1v1h-1zM10 13h2v1h-2zM13 13h5v1h-5zM21 13h4v1h-4zM26 13h1v1h-1zM30 13h3v1h-3z','M1 14h2v1h-2zM6 14h1v1h-1zM8 14h2v1h-2zM14 14h1v1h-1zM18 14h1v1h-1zM21 14h1v1h-1zM24 14h3v1h-3zM29 14h3v1h-3z','M1 15h1v1h-1zM4 15h2v1h-2zM8 15h3v1h-3zM13 15h2v1h-2zM16 15h1v1h-1zM19 15h1v1h-1zM21 15h2v1h-2zM24 15h3v1h-3zM28 15h3v1h-3z','M1 16h1v1h-1zM3 16h2v1h-2zM6 16h1v1h-1zM8 16h1v1h-1zM10 16h1v1h-1zM12 16h1v1h-1zM14 16h1v1h-1zM17 16h1v1h-1zM22 16h1v1h-1zM24 16h2v1h-2zM27 16h3v1h-3zM32 16h1v1h-1z','M0 17h3v1h-3zM4 17h1v1h-1zM8 17h2v1h-2zM12 17h1v1h-1zM17 17h1v1h-1zM19 17h3v1h-3zM23 17h1v1h-1zM26 17h2v1h-2zM29 17h2v1h-2zM32 17h1v1h-1z','M1 18h3v1h-3zM5 18h4v1h-4zM12 18h1v1h-1zM15 18h1v1h-1zM17 18h1v1h-1zM20 18h1v1h-1zM25 18h1v1h-1zM27 18h2v1h-2zM30 18h2v1h-2z','M2 19h1v1h-1zM4 19h2v1h-2zM10 19h1v1h-1zM17 19h2v1h-2zM20 19h2v1h-2zM24 19h2v1h-2zM27 19h4v1h-4z','M2 20h1v1h-1zM4 20h4v1h-4zM13 20h4v1h-4zM20 20h1v1h-1zM22 20h2v1h-2zM25 20h1v1h-1zM27 20h3v1h-3z','M0 21h2v1h-2zM7 21h6v1h-6zM14 21h2v1h-2zM18 21h3v1h-3zM23 21h1v1h-1zM25 21h3v1h-3zM30 21h1v1h-1zM32 21h1v1h-1z','M0 22h1v1h-1zM2 22h6v1h-6zM9 22h8v1h-8zM20 22h1v1h-1zM22 22h1v1h-1zM25 22h1v1h-1zM27 22h3v1h-3zM31 22h1v1h-1z','M0 23h1v1h-1zM2 23h1v1h-1zM7 23h2v1h-2zM10 23h2v1h-2zM15 23h1v1h-1zM18 23h1v1h-1zM21 23h1v1h-1zM25 23h1v1h-1zM27 23h1v1h-1zM29 23h4v1h-4z','M0 24h1v1h-1zM3 24h4v1h-4zM10 24h1v1h-1zM12 24h4v1h-4zM17 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM24 24h5v1h-5z','M8 25h1v1h-1zM10 25h2v1h-2zM13 25h1v1h-1zM16 25h1v1h-1zM18 25h5v1h-5zM24 25h1v1h-1zM28 25h1v1h-1zM30 25h3v1h-3z','M0 26h7v1h-7zM13 26h1v1h-1zM15 26h2v1h-2zM18 26h1v1h-1zM20 26h1v1h-1zM23 26h2v1h-2zM26 26h1v1h-1zM28 26h1v1h-1zM30 26h2v1h-2z','M0 27h1v1h-1zM6 27h1v1h-1zM8 27h1v1h-1zM13 27h1v1h-1zM15 27h2v1h-2zM19 27h6v1h-6zM28 27h5v1h-5z','M0 28h1v1h-1zM2 28h3v1h-3zM6 28h1v1h-1zM8 28h1v1h-1zM10 28h2v1h-2zM15 28h1v1h-1zM18 28h3v1h-3zM24 28h6v1h-6zM31 28h2v1h-2z','M0 29h1v1h-1zM2 29h3v1h-3zM6 29h1v1h-1zM8 29h3v1h-3zM14 29h4v1h-4zM19 29h4v1h-4zM24 29h2v1h-2zM28 29h5v1h-5z','M0 30h1v1h-1zM2 30h3v1h-3zM6 30h1v1h-1zM8 30h1v1h-1zM11 30h2v1h-2zM14 30h1v1h-1zM18 30h1v1h-1zM20 30h4v1h-4zM26 30h2v1h-2zM29 30h2v1h-2z','M0 31h1v1h-1zM6 31h1v1h-1zM9 31h2v1h-2zM14 31h1v1h-1zM16 31h1v1h-1zM18 31h1v1h-1zM20 31h2v1h-2zM23 31h1v1h-1zM25 31h1v1h-1zM28 31h3v1h-3z','M0 32h7v1h-7zM8 32h1v1h-1zM11 32h2v1h-2zM14 32h1v1h-1zM16 32h2v1h-2zM19 32h1v1h-1zM22 32h3v1h-3zM27 32h1v1h-1zM29 32h1v1h-1zM31 32h1v1h-1z']};
  const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? '\u2318' : 'Ctrl';
  const ui = {}; // what features offer one another
  const tools = el('div', { class: 'nav-tools' });
  $('.subnav').append(tools);

  for (const [name, start] of Object.entries(features)) {
    try { start(); } catch (e) { console.error(`ui: ${name} did not start`, e); }
  }
  root.classList.add('ui-ready');
})();
