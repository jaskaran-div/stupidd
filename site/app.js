(() => {
  const C = window.CONTENT, M = window.MEDIA || { albums: [], song: null };
  const $ = s => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const COLORS = ['#FF9DB9', '#FFC27A', '#9AD9C6', '#B9A6EE', '#8CC4F0', '#FFD9E4'];

  /* ---------- confetti ---------- */
  const cv = $('.confetti'), cx = cv.getContext('2d');
  let bits = [], raf = 0;
  function party(n = 130, x = innerWidth / 2, y = innerHeight * .6) {
    if (calm) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.1, v = 7 + Math.random() * 13;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 6 + Math.random() * 9, r: Math.random() * 6, vr: (Math.random() - .5) * .2, c: ['#D92E6A', ...COLORS][i % 7], heart: i % 3 === 0 });
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  let last = 0;
  function tick(now) {
    const k = Math.min((now - last) / 16.7, 3); last = now;
    cx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter(b => b.y < innerHeight + 30);
    for (const b of bits) {
      b.vy += .28 * k; b.vx *= .985; b.vy = Math.min(b.vy, 5.5); b.x += b.vx * k; b.y += b.vy * k; b.r += b.vr * k;
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.fillStyle = b.c; cx.beginPath();
      const s = b.s;
      if (b.heart) { cx.moveTo(0, s * .8); cx.bezierCurveTo(-s * 1.5, -s * .3, -s * .7, -s * 1.2, 0, -s * .4); cx.bezierCurveTo(s * .7, -s * 1.2, s * 1.5, -s * .3, 0, s * .8); }
      else cx.ellipse(0, 0, s * .6, s * .42, 0, 0, 7);
      cx.fill(); cx.restore();
    }
    raf = bits.length ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- patthar ---------- */
  const tray = $('.tray'), got = new Set();
  for (let i = 0; i < 5; i++) tray.insertAdjacentHTML('beforeend', `<svg style="--c:${COLORS[i]}" aria-hidden="true"><use href="#pebble"/></svg>`);
  function pebble(key) {
    if (got.has(key)) return;
    tray.children[got.size].classList.add('got');
    got.add(key);
    tray.setAttribute('aria-label', `${got.size} patthar mile, 5 me se`);
  }

  /* ---------- song ---------- */
  const song = $('.song'), mbtn = $('.music');
  let wanted = false;
  if (M.song) { song.src = M.song; song.volume = .6; mbtn.hidden = false; }
  const play = () => { if (M.song && wanted) song.play().catch(() => { wanted = false; label(); }); };
  const label = () => { mbtn.textContent = wanted ? 'Song roko' : 'Song chalao'; mbtn.setAttribute('aria-pressed', wanted); };
  mbtn.onclick = () => { wanted = !wanted; wanted ? play() : song.pause(); label(); };
  document.addEventListener('visibilitychange', () => document.hidden ? song.pause() : (!viewer.open && !listening && ($('.ending').hidden || $('.ending').classList.contains('over')) && play()));

  /* ---------- code, gift ---------- */
  const gate = $('.gate'), code = $('#code'), courier = $('.courier'), gift = $('.gift');
  let tries = 0;
  code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, ''); if (code.value.length === 4) gate.requestSubmit(); });
  gate.addEventListener('submit', async e => {
    e.preventDefault();
    if (document.body.dataset.stage !== 'gate') return;
    if (code.value !== C.code) {
      $('#gate-msg').textContent = C.wrong[Math.min(tries++, C.wrong.length - 1)];
      gate.classList.remove('no'); void gate.offsetWidth; gate.classList.add('no');
      code.value = ''; return;
    }
    code.blur(); gate.hidden = true;
    document.body.dataset.stage = 'gift';
    $('.gift-text').hidden = false; $('.gift-text h2').focus({ preventScroll: true });
    scrollTo(0, 0);
    courier.classList.add('walking');
    await wait(calm ? 0 : 1500);
    courier.classList.remove('walking'); gift.disabled = false;
  });
  gift.onclick = () => {
    gift.disabled = true;
    document.body.dataset.stage = 'open';
    $('.gift-text').hidden = true; $('.wish').hidden = false; $('.hud').hidden = false; $('.nav').hidden = false;
    $('.wish h1').focus({ preventScroll: true });
    const r = courier.getBoundingClientRect();
    party(170, r.left + r.width / 2, r.top + r.height * .6);
    wanted = !!M.song; play(); label();
    setTimeout(() => pebble('gift'), 900);
  };

  /* ---------- pages ---------- */
  const book = $('main'), nav = $('.nav'), next = $('.next'), back = $('.prev');
  const page = (cls, sky, title) => {
    const s = el('section', 'page ' + cls); s.dataset.sky = sky; s.hidden = true;
    if (title) { const t = el('h2', '', title); t.tabIndex = -1; s.append(t); }
    return s;
  };
  let at = 0, pages = [];
  function open(n, push = true) {
    n = Math.max(0, Math.min(n, pages.length - 1));
    if (n === at) return;
    const dir = n > at ? 1 : -1, from = pages[at], to = pages[n];
    from.hidden = true; from.dispatchEvent(new Event('leave'));
    to.hidden = false; to.scrollTop = 0; at = n;
    document.body.dataset.sky = to.dataset.sky;
    back.hidden = n === 0; next.textContent = to.dataset.next || 'Aage';
    if (!calm) to.animate([{ transform: `translateX(${dir * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
    const head = to.querySelector('h1[tabindex], h2[tabindex]'); head && head.focus({ preventScroll: true });
    to.dispatchEvent(new Event('enter'));
    if (push) history.pushState({ p: n }, '');
  }
  const forward = () => { at === pages.length - 1 ? open(0) : open(at + 1); };
  next.onclick = forward;
  back.onclick = () => open(at - 1);
  history.replaceState({ p: 0 }, '');
  // phone ka back button pichhle page pe le jaaye, site band na kare
  addEventListener('popstate', e => {
    if (document.body.dataset.stage !== 'open') return;
    if (viewer.open) { viewer.close(); history.pushState({ p: at }, ''); return; }
    open(e.state && e.state.p || 0, false);
  });
  addEventListener('keydown', e => {
    if (viewer.open || document.body.dataset.stage !== 'open') return;
    if (e.key === 'ArrowRight') forward(); if (e.key === 'ArrowLeft' && at) open(at - 1);
  });

  /* ---------- albums ---------- */
  const viewer = $('.viewer'), stage = $('.v-stage'), items = M.albums.flatMap(a => a.items), made = [];
  let count = 0;
  M.albums.forEach((a, k) => {
    const s = page('album', 'day', a.title), box = el('div', 'collage');
    if (!k) s.append(el('p', '', 'Kisi bhi pic pe tap karo, badi ho jayegi.'));
    s.append(box); made.push(s);
    const tiles = a.items.map(m => {
      const i = count++, t = el('button', 'tile'); t.type = 'button'; t.r = m.w / m.h;
      t.setAttribute('aria-label', (m.type === 'video' ? 'Video: ' : 'Photo: ') + (m.caption || i + 1));
      if (m.type === 'video') {
        const v = el('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.poster = m.thumb; v.src = m.src; t.append(v);
      } else { const im = el('img'); im.decoding = 'async'; im.alt = ''; im.dataset.src = m.thumb; t.append(im); }
      t.onclick = () => { s.querySelectorAll('video').forEach(v => v.pause()); show(i); viewer.showModal(); };
      return t;
    });
    box.append(...tiles);
    const load = () => s.querySelectorAll('img[data-src]').forEach(im => { im.src = im.dataset.src; delete im.dataset.src; });
    s.load = load;
    s.addEventListener('enter', () => {
      load(); const n = pages[at + 1]; n && n.load && n.load();
      if (!calm) s.querySelectorAll('video').forEach(v => v.play().catch(() => {}));
      if (k === M.albums.length - 1) pebble('pics');
    });
    s.addEventListener('leave', () => s.querySelectorAll('video').forEach(v => v.pause()));
    new ResizeObserver(() => fill(box, tiles)).observe(box);
  });
  // photos ko screen ke hisaab se sabse achhi tarah jamaata hai, taaki bina scroll ke sab dikhe
  function fill(box, tiles) {
    const W = box.clientWidth, H = box.clientHeight, n = tiles.length, gap = W < 700 ? 7 : 12;
    if (!W || !H || box.key === W + 'x' + H) return;
    box.key = W + 'x' + H;
    let best = null;
    const tryOrder = o => {
      for (let mask = 0; mask < 1 << (n - 1); mask++) {
        const rows = [[o[0]]];
        for (let i = 1; i < n; i++) mask >> (i - 1) & 1 ? rows.push([o[i]]) : rows.at(-1).push(o[i]);
        const hs = rows.map(r => (W - gap * (r.length - 1)) / r.reduce((s, i) => s + tiles[i].r, 0));
        const sum = hs.reduce((a, b) => a + b, 0), room = H - gap * (rows.length - 1), f = room / sum;
        const stretch = Math.max(.86, Math.min(f, 1.16)), shrink = Math.min(1, f / stretch);
        const sizes = rows.flatMap((r, k) => r.map(i => tiles[i].r * hs[k] * hs[k] * stretch * shrink * shrink));
        const used = sizes.reduce((a, b) => a + b, 0) / (W * H), small = Math.min(...sizes) / (W * H / n);
        const score = used + small * 1.7 - Math.abs(Math.log(stretch)) * .6;
        if (!best || score > best.score) best = { score, rows, hs, stretch, shrink };
      }
    };
    const perm = (o, rest) => rest.length ? rest.forEach((x, i) => perm([...o, x], rest.filter((_, k) => k !== i))) : tryOrder(o);
    perm([], tiles.map((_, i) => i));
    box.replaceChildren(...best.rows.map((r, k) => {
      const row = el('div', 'row'); row.style.gap = gap + 'px';
      r.forEach(i => { const w = tiles[i].r * best.hs[k] * best.shrink; tiles[i].style.width = w - .05 + 'px'; tiles[i].style.height = best.hs[k] * best.stretch * best.shrink + 'px'; row.append(tiles[i]); });
      return row;
    }));
    box.style.gap = gap + 'px';
  }
  let cur = 0;
  function show(i) {
    cur = (i + items.length) % items.length;
    const m = items[cur]; stage.replaceChildren();
    if (m.type === 'video') {
      const v = el('video'); v.src = m.src; v.poster = m.thumb; v.controls = true; v.autoplay = true; v.loop = true; v.playsInline = true;
      song.pause(); stage.append(v);
    } else {
      const im = el('img'); im.src = m.src; im.alt = m.caption || 'Photo ' + (cur + 1); stage.append(im); play();
    }
    $('.v-cap').textContent = m.caption;
  }
  $('.v-prev').onclick = () => show(cur - 1);
  $('.v-next').onclick = () => show(cur + 1);
  $('.v-close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => { stage.replaceChildren(); play(); if (!calm) pages[at].querySelectorAll('.tile video').forEach(v => v.play().catch(() => {})); });
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let sx = null;
  stage.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  stage.addEventListener('touchend', e => { if (sx == null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 55) show(cur + (d < 0 ? 1 : -1)); });

  /* ---------- penguin facts ---------- */
  const flipped = new Set();
  let stones;
  C.facts.forEach(([a, b], i) => {
    if (i % 2 === 0) {
      const s = page('facts', 'ice', i ? 'Aur bhi proof hai' : 'Aapko penguin kyun bolta hu?');
      s.append(el('p', '', i ? 'Inhe bhi palat ke dekho.' : 'Proof hai mere paas. Patthar pe tap karo.'), stones = el('div', 'stones')); made.push(s);
    }
    const s = el('button', 'stone'); s.type = 'button'; s.setAttribute('aria-pressed', 'false'); s.style.setProperty('--c', COLORS[i]);
    const inner = el('span'), f = el('span', 'face front', a), k = el('span', 'face back', b);
    k.setAttribute('aria-hidden', 'true'); inner.append(f, k); s.append(inner);
    s.onclick = () => {
      const on = s.getAttribute('aria-pressed') !== 'true';
      s.setAttribute('aria-pressed', on); f.setAttribute('aria-hidden', on); k.setAttribute('aria-hidden', !on);
      flipped.add(i); if (flipped.size === 3) pebble('facts');
    };
    stones.append(s);
  });

  /* ---------- scratch coupons ---------- */
  let tickets;
  {
    C.coupons.forEach(([title, text], i) => {
      if (i % 3 === 0) {
        const s = page('coupons', 'dusk', i ? 'Do coupons aur' : 'Ishu ke birthday coupons');
        s.append(el('p', '', i ? 'Yeh bhi kabhi expire nahi honge.' : 'Ungli se ragdo. Screenshot le lena, main mana nahi kar sakta.'), tickets = el('div', 'tickets')); made.push(s);
      }
      const t = el('div', 'ticket'), p = el('div', 'promise'), words = el('span', '', text), c = el('canvas');
      words.setAttribute('aria-hidden', 'true');
      c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', title + ' coupon kholo');
      p.append(words, c); t.append(el('h3', '', title), p); tickets.append(t);
      scratch(c, words);
    });
  }
  function scratch(c, words) {
    const g = c.getContext('2d', { willReadFrequently: true });
    let w, h, pos = null, touched = false, done = false;
    const paint = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#A992DC'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#BBA7E6';
      for (let y = 0, r = 0; y < h + 20; y += 24, r++) for (let x = r % 2 ? 0 : 17; x < w + 20; x += 34) { g.beginPath(); g.ellipse(x, y, 8, 6, .3, 0, 7); g.fill(); }
      g.fillStyle = '#2B2154'; g.font = "800 21px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Yahan ragdo', w / 2, h / 2);
    };
    const ready = document.fonts ? document.fonts.ready : Promise.resolve();
    paint(); ready.then(() => { if (!touched) paint(); });
    new ResizeObserver(() => { if (!done && c.clientWidth && (c.clientWidth !== w || c.clientHeight !== h)) paint(); }).observe(c);
    const finish = () => { if (done) return; done = true; c.classList.add('done'); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); words.removeAttribute('aria-hidden'); const r = c.getBoundingClientRect(); party(45, r.left + r.width / 2, r.top + r.height / 2); pebble('coupon'); };
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const rub = e => {
      const p = at(e); touched = true;
      g.globalCompositeOperation = 'destination-out'; g.lineWidth = 38; g.lineCap = 'round'; g.beginPath(); g.moveTo(...(pos || p)); g.lineTo(p[0] + .1, p[1]); g.stroke(); pos = p;
    };
    const check = () => {
      if (!pos) return; pos = null;
      const px = g.getImageData(0, 0, c.width, c.height).data; let clear = 0, all = 0;
      for (let i = 3; i < px.length; i += 160) { all++; if (px[i] < 40) clear++; }
      if (clear / all > .42) finish();
    };
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); rub(e); });
    c.addEventListener('pointermove', e => { if (pos) rub(e); });
    c.addEventListener('pointerup', check); c.addEventListener('pointercancel', check);
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } });
  }

  /* ---------- cake ---------- */
  const candles = $('.candles'), mic = $('.mic'), msg = $('.cake-msg');
  let listening = null;
  for (let i = 0; i < 5; i++) {
    const c = el('button', 'candle'); c.type = 'button'; c.setAttribute('aria-label', `Candle ${i + 1} bujhao`); c.style.setProperty('--c', COLORS[i]);
    c.append(el('span', 'flame')); c.onclick = () => out(c); candles.append(c);
  }
  function out(c) {
    if (!c || c.classList.contains('out')) return;
    c.classList.add('out'); c.disabled = true;
    if (!candles.querySelector('.candle:not(.out)')) {
      stopMic(); mic.hidden = true;
      msg.textContent = 'Ho gaya! Wish kya thi, batana mat. Bas agar usme main hu, toh done samjho.';
      const r = candles.getBoundingClientRect(); party(170, r.left + r.width / 2, r.top + 40); pebble('cake');
    }
  }
  function stopMic() {
    if (!listening) return;
    listening.stream.getTracks().forEach(t => t.stop()); listening.ctx.close(); clearInterval(listening.timer); listening = null; play();
  }
  $('.cake').addEventListener('leave', () => { if (listening) { stopMic(); mic.disabled = false; mic.textContent = 'Phoonk maarni hai'; } });
  mic.onclick = async () => {
    if (listening) return;
    mic.disabled = true; song.pause();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if ($('.cake').hidden) { stream.getTracks().forEach(t => t.stop()); mic.disabled = false; play(); return; }
      const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
      const an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Float32Array(an.fftSize); let loud = 0; const began = Date.now();
      msg.textContent = 'Sun raha hu. Phone ke paas aa ke zor se phoonk maaro!'; mic.textContent = 'Phoonk maaro...';
      listening = { stream, ctx, timer: setInterval(() => {
        an.getFloatTimeDomainData(buf);
        const rms = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
        loud = rms > .09 ? loud + 1 : 0;
        if (loud >= 3) { loud = 1; out(candles.querySelector('.candle:not(.out)')); }
        else if (Date.now() - began > 20000) { stopMic(); mic.disabled = false; mic.textContent = 'Phir se phoonk maarni hai'; msg.textContent = 'Phoonk thodi halki thi. Phir se try karo, ya candles pe tap kar do.'; }
      }, 80) };
    } catch {
      msg.textContent = 'Mic nahi chala. Candles pe tap kar do, wish phir bhi poori hogi.'; mic.hidden = true; play();
    }
  };

  /* ---------- the end: donut video, phir penguins ---------- */
  const end = $('.ending'), film = end.querySelector('video'), F = M.finale;
  const first = [end.querySelector('h2').textContent, $('.end-line').textContent];
  if (F) { film.src = F.src; film.poster = F.thumb; } else $('.film').remove();
  function finish() {
    if (end.classList.contains('over') || end.hidden) return;
    end.classList.add('over');
    end.querySelector('h2').textContent = 'Happy birthday, meri penguin';
    $('.end-line').textContent = 'Yeh saare patthar aapke. Aur main bhi, hamesha.';
    $('.nest').replaceChildren(...[...tray.children].slice(0, got.size).map((s, i) => { const c = s.cloneNode(true); c.style.animationDelay = .4 + i * .15 + 's'; return c; }));
    setTimeout(() => $('.pair').classList.add('together'), 300);
    party(190, innerWidth / 2, innerHeight * .75);
    if (F) { film.muted = true; film.loop = true; if (!calm) film.play().catch(() => {}); }
    play();
  }
  film.addEventListener('ended', finish);
  end.addEventListener('enter', () => {
    end.classList.remove('over'); $('.pair').classList.remove('together');
    end.querySelector('h2').textContent = first[0]; $('.end-line').textContent = first[1];
    if (!F) return finish();
    song.pause(); film.loop = false; film.muted = false; film.currentTime = 0;
    film.play().catch(() => { film.muted = true; film.play().catch(finish); });
  });
  end.addEventListener('leave', () => { film.pause(); play(); });

  $('.hero').after(...made);
  pages = [...book.querySelectorAll('.page')];
  document.body.dataset.sky = 'dawn';
  pages[1] && pages[1].load && pages[1].load();
})();
