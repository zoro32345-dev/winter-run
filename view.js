// 그림 담당. 뒤에서 내려다본 눈길을 원근으로 그린다. 그림이 없으면 비슷한 다른 그림으로 대신한다.
(function (root) {
  const cv = document.getElementById('cv'), img = {}, K = 0.06;
  let c = cv.getContext('2d');
  const FILES = { sky: 'jpg', road: 'jpg', field: 'jpg', castle: 'png', run_snow: 'png', run_fire: 'png', run_ice: 'png', boss_run: 'png', ball_run: 'png', wolf_run: 'png', bear_run: 'png', door: 'png', arch: 'png', crate: 'png', house: 'png', mon_gold: 'png', gift: 'png', deco_tree: 'png', deco_flag: 'png', sled: 'png', pet_rabbit: 'png', pet_penguin: 'png', pet_cub: 'png', pet_deer: 'png', robot: 'png', wall: 'png', avalanche: 'png', imp_run: 'png', bat_run: 'png', fox_run: 'png', ginger_run: 'png', mimic_run: 'png', bomb_run: 'png', ghost_run: 'png', twin_run: 'png', nut_run: 'png', dragon_run: 'png', spike: 'png', snowroll: 'png' };
  for (const n in FILES) { const i = new Image(); i.onload = () => { img[n] = i; if (n === 'road' || n === 'field') tex = {}; if (n === 'door') document.getElementById('doors').classList.add('art'); }; i.src = `images/${n}.${FILES[n]}`; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 1, H = 1, cx = 0, hy = 0, by = 0, rh = 1, tex = {}, parts = [], floats = [], rings = [], white = 0, shake = 0, kick = 0, big = 0, slams = [], low = 0.84, res = 0, resTo = 0, av = 0;
  const flakes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4, v: 0.05 + Math.random() * 0.09 }));
  // 느린 기기 배려. 0은 모두 그리고, 숫자가 클수록 빛, 눈가루, 길가 장식을 덜 그린다.
  let lite = 0, soft = false;
  // 큰 그림을 작게 그릴 때마다 줄이면 느리므로, 절반씩 줄인 그림을 미리 만들어 알맞은 것을 쓴다.
  const minis = {};
  function mini(n, h) {
    const i = img[n]; if (!i) return null; let l = 0, d = i.height; while (d / 2 >= h * (lite > 1 ? 0.8 : 1) * dpr0 && d > 40) { d /= 2; l++; } if (!l) return i;
    const m = minis[n] || (minis[n] = []); if (m[l]) return m[l]; const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(i.width / 2 ** l)); t.height = Math.max(1, Math.round(i.height / 2 ** l)); const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, t.width, t.height); return (m[l] = t);
  }
  let dpr0 = 1;
  function size(w, h, dpr) { dpr0 = dpr; W = w; H = h; cv.width = w * dpr; cv.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); cx = W / 2; rh = Math.min(W * 0.46, H * 0.46); hy = H * (W > H ? 0.27 : 0.25); by = (H - res) * low; }
  const S = (z) => 1 / (1 + Math.max(-9, z) * K);
  const at = (x, z) => { const s = S(z); return { x: cx + x * rh * s, y: hy + (by - hy) * s, s: s * rh }; };

  const el = (x, y, rx, ry, f, st, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = w; c.stroke(); } };
  const rr = (x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
  const glows = {}, LIGHT = { snow: '190,225,255', ice: '80,180,255', fire: '255,150,60', gold: '255,205,90', bad: '255,70,80' };
  function glow(x, y, r, col, a) {
    if (soft && r < 60) return; // 느린 기기에서는 작은 빛을 그리지 않는다
    let g = glows[col];
    if (!g) { g = glows[col] = document.createElement('canvas'); g.width = g.height = 64; const q = g.getContext('2d'), z = q.createRadialGradient(32, 32, 0, 32, 32, 32); z.addColorStop(0, `rgba(${col},1)`); z.addColorStop(0.35, `rgba(${col},.45)`); z.addColorStop(1, `rgba(${col},0)`); q.fillStyle = z; q.fillRect(0, 0, 64, 64); }
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function pic(names, x, y, h, flip, tilt) {
    const i = mini(names.find((n) => img[n]), h); if (!i) return false; const w = h * i.width / i.height;
    c.save(); c.translate(x, y); if (tilt) c.rotate(tilt); if (flip) c.scale(-1, 1); c.drawImage(i, -w / 2, -h, w, h); c.restore(); return true;
  }
  function text(s, x, y, px, col, line = '#0e1833') { c.font = `${Math.round(px)}px Jua,'Malgun Gothic',sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = px * 0.22; c.strokeStyle = line; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }

  // 위아래로 이어 붙는 바닥 무늬를 만든다. 길은 눈뭉치가 잘 보이게 조금 어둡게 누른다.
  const TW = 768;
  function tile(n) {
    if (tex[n]) return tex[n]; const t = document.createElement('canvas'); t.width = TW; t.height = TW * 2; const q = t.getContext('2d'), i = img[n]; q.imageSmoothingQuality = 'high';
    if (i) { const a = n === 'field' ? [i.width * 0.3, i.height * 0.3, i.width * 0.4, i.height * 0.4] : [0, 0, i.width, i.height]; q.drawImage(i, ...a, 0, 0, TW, TW + 1); q.translate(0, TW * 2); q.scale(1, -1); q.drawImage(i, ...a, 0, 0, TW, TW); q.setTransform(1, 0, 0, 1, 0, 0); }
    else { q.fillStyle = n === 'field' ? '#a9c4ea' : '#5f8fd0'; q.fillRect(0, 0, TW, TW * 2); }
    if (n === 'road') { q.fillStyle = 'rgba(26,62,140,.42)'; q.fillRect(0, 0, TW, TW * 2); }
    return (tex[n] = t);
  }
  const SKIES = [['#0b1440', '#3a62b8', '#a9c9f5'], ['#2a1a52', '#8a5bb0', '#ffc9a8'], ['#062a3a', '#1f7f8f', '#b8f0dc'], ['#111a3c', '#3d4f93', '#d9d4f5']];
  const backCv = document.createElement('canvas'); let backKey = '';
  function heaven(g) { // 하늘은 판마다 한 번만 그려 두고 다시 쓴다
    const sky = SKIES[(g.stage - 1) % SKIES.length], q = c.createLinearGradient(0, 0, 0, hy); q.addColorStop(0, sky[0]); q.addColorStop(0.65, sky[1]); q.addColorStop(1, sky[2]); c.fillStyle = q; c.fillRect(0, 0, W, H);
    if (img.sky) { const s = Math.max(W / img.sky.width, hy * 1.02 / img.sky.height), w = img.sky.width * s, h = img.sky.height * s; c.drawImage(img.sky, cx - w / 2, hy * 1.02 - h, w, h); if ((g.stage - 1) % 4) { c.globalAlpha = 0.34; c.fillStyle = q; c.fillRect(0, 0, W, hy); c.globalAlpha = 1; } }
    else for (let i = -4; i < 5; i++) { const x = cx + i * W * 0.17, h = hy * (0.3 + ((i * 37 + 200) % 23) / 60); c.beginPath(); c.moveTo(x - W * 0.17, hy + 2); c.lineTo(x, hy - h); c.lineTo(x + W * 0.17, hy + 2); c.fillStyle = '#7f9fd6'; c.fill(); c.beginPath(); c.moveTo(x - W * 0.05, hy - h * 0.7); c.lineTo(x, hy - h); c.lineTo(x + W * 0.05, hy - h * 0.7); c.lineTo(x, hy - h * 0.62); c.fillStyle = '#f2f8ff'; c.fill(); }
  }
  function ground(g) {
    const sky = SKIES[(g.stage - 1) % SKIES.length], key = [W, H, dpr0, (g.stage - 1) % 4, !!img.sky, Math.round(hy)].join();
    if (key !== backKey) { backKey = key; const live = c; backCv.width = Math.ceil(W * dpr0); backCv.height = Math.ceil((hy + 4) * dpr0); c = backCv.getContext('2d'); c.setTransform(dpr0, 0, 0, dpr0, 0, 0); heaven(g); c = live; }
    c.drawImage(backCv, 0, 0, W, backCv.height / dpr0);
    pic(['castle'], cx, hy + H * 0.012, H * (0.1 + 0.06 * Math.min(1, g.dist / 1000)));
    const snow = tile('field'), road = tile('road');
    c.imageSmoothingQuality = 'medium'; const TH = TW * 2;
    const row = (t, per, z, span, x, y, w, h) => { const v = ((((z + g.dist) * per) % TH) + TH) % TH, sh = Math.max(1, Math.min(60, span * per)); c.drawImage(t, 0, Math.max(0, Math.min(TH - sh, TH - 1 - v)), TW, sh, x, y, w, h); };
    if (lite) { const f = c.createLinearGradient(0, hy, 0, H); f.addColorStop(0, '#cfdcf4'); f.addColorStop(0.5, '#b4cbee'); f.addColorStop(1, '#8fb0e0'); c.fillStyle = f; c.fillRect(0, hy, W, H - hy); } // 느린 기기에서는 눈밭을 한 번에 칠한다
    for (let y = Math.ceil(hy); y < H;) { // 올림이어야 한다. 내림이면 첫 줄 크기가 0보다 작아져 멈춘다
      const s = (y - hy + 0.5) / (by - hy), st = (s < 0.2 ? 1 : s < 0.8 ? 2 : 3) + (lite > 1 && s > 0.12 ? 2 : lite), z = (1 / s - 1) / K, span = Math.max(0, z - (1 / (s + st / (by - hy)) - 1) / K), w = rh * 1.06 * s;
      if (z < 420) { const sw = rh * 4.6 * s; if (!lite) for (let k = 0; k < 2; k++) for (let x = cx + (k ? w : -w - sw); k ? x < W : x > -sw; x += k ? sw : -sw) row(snow, 27, z, span, x, y, sw + 1, st + 0.5); row(road, 40, z, span, cx - w, y, w * 2, st + 0.5); }
      y += st;
    }
    const a = c.createLinearGradient(0, hy, 0, hy + (by - hy) * 0.42); a.addColorStop(0, sky[2]); a.addColorStop(1, 'rgba(200,220,250,0)'); c.fillStyle = a; c.fillRect(0, hy, W, (by - hy) * 0.42);
    for (const d of [-1, 1]) { const p = at(d * 1.06, 200), es = (H - hy) / (by - hy), e = { x: cx + d * 1.06 * rh * es, y: H }; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(e.x, e.y); c.lineTo(e.x + d * rh * 0.12 * es, e.y); c.lineTo(p.x + d, p.y); c.fillStyle = '#f5faff'; c.fill(); }
  }
  function props(g, far) { // 길가의 나무와 깃발
    const gap = 17, first = Math.floor(g.dist / gap);
    for (let i = first + (lite > 1 ? 4 : lite ? 6 : 9); i >= first; i--) { const z = i * gap - g.dist; if (far !== z > 26 || z < -6) continue; for (const d of [-1, 1]) { const o = (i * 13 + (d > 0 ? 5 : 0)) % 5, x = d * (1.42 + (o % 3) * 0.24), p = at(x, z); if (o === 2) pic(['deco_flag'], p.x, p.y, p.s * 0.9); else if (o === 3 && img.house) pic(['house'], at(d * 1.75, z).x, p.y, p.s * 1.1, d > 0); else pic(['deco_tree'], p.x, p.y, p.s * (0.95 + o * 0.12)); if (W > H && !lite) { const p2 = at(d * (2.3 + (o % 2) * 0.5), z + 6); pic(['deco_tree'], p2.x, p2.y, p2.s * 1.2); } } }
  }
  const BULB = ['#ff5a5f', '#ffd34d', '#54d98c', '#6cc7ff'];
  function arches(g, t, far) { // 길 위에 걸린 크리스마스 전구
    if (g.boss) return; // 대장 얼굴을 가리지 않게
    const gap = 52, first = Math.floor(g.dist / gap);
    for (let i = first + 3; i >= first; i--) {
      const z = i * gap - g.dist; if (far !== z > 26 || z < -2 || z > 110) continue; const a = at(-1.18, z), b = at(1.18, z), h = a.s * 1.75, w = Math.max(2, a.s * 0.05); c.globalAlpha = z < 5 ? Math.max(0, (z + 2) / 7) : 1;
      if (img.arch) { const aw = (b.x - a.x) * 1.16; c.drawImage(mini('arch', aw), cx - aw / 2, a.y - aw * img.arch.height / img.arch.width, aw, aw * img.arch.height / img.arch.width); if (!calm) for (let k = 0; k < 6; k++) glow(cx + (k - 2.5) * aw * 0.13, a.y - aw * img.arch.height / img.arch.width * 0.85, w * 4, '255,215,120', (0.35 + 0.35 * Math.sin(t * 4 + k * 2)) * c.globalAlpha); c.globalAlpha = 1; continue; }
      for (const p of [a, b]) { const q = c.createLinearGradient(p.x - w, 0, p.x + w, 0); q.addColorStop(0, '#fff'); q.addColorStop(0.5, '#e8404a'); q.addColorStop(1, '#a01c28'); rr(p.x - w, p.y - h, w * 2, h, w, q); el(p.x, p.y - h, w * 2, w * 2, '#ffd34d'); }
      const sag = (u) => a.y - h + Math.sin(u * Math.PI) * h * 0.2; c.beginPath(); for (let k = 0; k <= 16; k++) c.lineTo(a.x + (b.x - a.x) * k / 16, sag(k / 16)); c.strokeStyle = '#1f5c3a'; c.lineWidth = w * 0.7; c.stroke();
      const al = c.globalAlpha; for (let k = 1; k < 14; k++) { const u = k / 14, x = a.x + (b.x - a.x) * u, y = sag(u) + w * 1.6, lit = calm || Math.sin(t * 4 + k * 1.9) > -0.5; if (lit) { glow(x, y, w * 5, ['255,90,95', '255,211,77', '84,217,140', '108,199,255'][k % 4], 0.75 * al); c.globalAlpha = al; } el(x, y, w * 1.05, w * 1.35, BULB[k % 4]); }
      c.globalAlpha = 1;
    }
  }
  const NAME = { ball: ['ball_run', 'mon_ball'], wolf: ['wolf_run', 'mon_wolf'], bear: ['bear_run', 'mon_bear'], gold: ['mon_gold'], boss: ['boss_run', 'mon_boss'], imp: ['imp_run', 'ball_run'], bat: ['bat_run', 'ball_run'], fox: ['fox_run', 'wolf_run'], ginger: ['ginger_run', 'ball_run'], mimic: ['mimic_run', 'gift'], bomb: ['bomb_run', 'mon_gold'], ghost: ['ghost_run', 'ball_run'], twin: ['twin_run', 'bear_run'], nut: ['nut_run', 'boss_run'], dragon: ['dragon_run', 'boss_run'] };
  function mon(m, t) {
    const k = Core.MONS[m.k], p = at(m.x, m.z), h = p.s * k.h * (k.h < 0.6 ? 1.35 : 1.15) * (m.big || 1), sp = m.k === 'twin' || m.k === 'ginger' ? 5 : 8, hop = calm ? 0 : k.fly ? Math.sin(t * 5 + m.id) * h * 0.12 : Math.abs(Math.sin(t * sp + m.id)) * h * 0.14, y = p.y - hop - (k.fly || 0) * p.s; if (p.s < 2) return;
    el(p.x, p.y, h * 0.4 * (k.fly ? 0.7 : 1), h * 0.11, 'rgba(20,40,90,.3)'); if (m.k === 'gold') glow(p.x, y - h * 0.5, h, LIGHT.gold, 0.7); if (m.big) glow(p.x, y - h * 0.5, h * 0.8, LIGHT.bad, 0.45);
    if (m.k === 'bomb' && m.z < 60) glow(p.x, y - h * 0.5, h * 0.8, LIGHT.fire, 0.4 + (calm ? 0 : 0.3 * Math.sin(t * 12 + m.id)));
    if (m.k === 'ghost') { glow(p.x, y - h * 0.5, h * 0.7, LIGHT.ice, 0.4); c.globalAlpha = m.hop < 0.35 ? 0.4 : 0.85; }
    pic(NAME[m.k], p.x, y, h, m.x < 0 && (m.k === 'wolf' || m.k === 'bear') && !img[m.k + '_run'], calm ? 0 : Math.sin(t * sp + m.id) * (m.k === 'bat' ? 0.14 : 0.07)); c.globalAlpha = 1;
    if (m.hurt > 0) glow(p.x, y - h * 0.5, h * 0.7, LIGHT.snow, 0.8); if (m.slow > 0) glow(p.x, y - h * 0.4, h * 0.6, LIGHT.ice, 0.6);
    if ((m.big || m.k === 'bear' || m.k === 'gold') && m.z < 85) text(Math.ceil(m.hp), p.x, y - h * 1.08, Math.max(13, p.s * 0.15), '#fff');
  }
  // 바닥에 붙은 네모(길 위의 표시)
  const quad = (x, w, z0, z1, f) => { const a = at(x - w, z1), b = at(x + w, z1), d = at(x + w, z0), e = at(x - w, z0); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath(); c.fillStyle = f; c.fill(); };
  function pad(o, t) { // 씽씽 발판
    for (let i = 0; i < 3; i++) { const z = o.z + i * 2.6, on = calm ? 0.8 : 0.5 + 0.5 * Math.sin(t * 9 - i * 1.6), a = at(o.x, z + 2), b = at(o.x + 0.26, z), d = at(o.x + 0.26, z - 1), e = at(o.x, z + 0.8), f = at(o.x - 0.26, z - 1), h = at(o.x - 0.26, z); c.beginPath(); for (const q of [a, b, d, e, f, h]) c.lineTo(q.x, q.y); c.closePath(); c.fillStyle = `rgba(255,${200 + 40 * on},70,${0.55 + on * 0.45})`; c.fill(); }
    const p = at(o.x, o.z + 2); glow(p.x, p.y, p.s * 0.5, LIGHT.gold, 0.5);
  }
  function mark(o, t) { // 위험한 자리를 먼저 바닥에 알려 준다
    const on = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 14);
    if (o.t === 'spike') { quad(o.x, 0.29, o.z - 1.5, o.z + 3.5, `rgba(255,50,70,${0.3 + on * 0.35})`); const p = at(o.x, o.z + 1); if (o.z > 22) text('!', p.x, p.y - p.s * 0.06, Math.max(14, p.s * 0.34), '#ffd34d', '#8a1a26'); }
    if (o.t === 'roll') quad(o.x, 0.27, 0, Math.min(o.z, 90), `rgba(255,60,75,${0.12 + on * 0.16})`);
  }
  function spike(o, t) {
    const u = Math.min(1, Math.max(0, (24 - o.z) / 7)); if (!u) return; const p = at(o.x, o.z), up = u < 1 ? u * 1.15 : 1, h = p.s * 0.62 * up;
    if (img.spike) { const i = mini('spike', p.s * 0.8), w = p.s * 0.66, fh = w * i.height / i.width; c.drawImage(i, 0, 0, i.width, i.height * Math.min(1, up), p.x - w / 2, p.y - fh * Math.min(1, up), w, fh * Math.min(1, up)); }
    else for (const [d, k] of [[-0.2, 0.7], [0.2, 0.75], [0, 1]]) { const x = p.x + d * p.s, q = c.createLinearGradient(x - p.s * 0.1, 0, x + p.s * 0.1, 0); q.addColorStop(0, '#f2fbff'); q.addColorStop(0.5, '#8fd0ff'); q.addColorStop(1, '#2f6fc4'); c.beginPath(); c.moveTo(x - p.s * 0.1, p.y); c.lineTo(x, p.y - h * k); c.lineTo(x + p.s * 0.1, p.y); c.closePath(); c.fillStyle = q; c.fill(); }
    glow(p.x, p.y - h * 0.3, p.s * 0.4, LIGHT.ice, 0.5 * u);
  }
  function roll(o, t) {
    const p = at(o.x, o.z), r = p.s * 0.33, y = p.y - r * 0.95; el(p.x, p.y, r * 1.05, r * 0.25, 'rgba(20,40,90,.4)');
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * 3; el(p.x + Math.sin(a) * r * 1.15, p.y - Math.abs(Math.cos(a)) * r * 0.3, r * 0.22, r * 0.18, 'rgba(255,255,255,.75)'); }
    if (img.snowroll) { c.save(); c.translate(p.x, y); if (!calm) c.rotate(-t * 7); c.drawImage(mini('snowroll', r * 2), -r, -r, r * 2, r * 2); c.restore(); return; }
    el(p.x, y, r, r, '#f4f9ff', '#8fb0dd', r * 0.06); for (const a of [0, 2.1, 4.2]) el(p.x + Math.cos(a - t * 7) * r * 0.5, y + Math.sin(a - t * 7) * r * 0.5, r * 0.2, r * 0.16, 'rgba(110,150,210,.45)');
  }
  function block(o) {
    const p = at(o.x, o.z), w = p.s * 0.58, h = p.s * 0.6, x = p.x - w / 2 + (o.hurt > 0 ? Math.random() * 4 - 2 : 0), y = p.y - h;
    el(p.x, p.y, w * 0.6, w * 0.14, 'rgba(20,40,90,.3)'); glow(p.x, p.y - h * 0.5, w * 0.9, o.gift === 'men' ? LIGHT.ice : LIGHT.gold, 0.5);
    if (o.gift === 'men') for (const d of [-0.24, 0, 0.24]) pic(['run_snow', 'tower_snow'], p.x + d * w, p.y - h * 0.1, h * 0.72); else pic([o.v === 'ice' ? 'run_ice' : 'run_fire', o.v === 'ice' ? 'tower_ice' : 'tower_fire'], p.x, p.y - h * 0.06, h * 0.9);
    if (img.crate) { const ch = w * 1.12 * img.crate.height / img.crate.width; c.drawImage(mini('crate', ch), p.x - w * 0.56 + (x + w / 2 - p.x), p.y - ch, w * 1.12, ch); if (o.hp < o.max * 0.6) glow(p.x, p.y - h * 0.5, w * 0.5, LIGHT.gold, 0.7); text(Math.max(1, Math.ceil(o.hp)), p.x, p.y - h * 0.32, Math.max(14, p.s * 0.24), '#fff'); return; }
    const q = c.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, 'rgba(225,246,255,.72)'); q.addColorStop(0.45, 'rgba(110,190,255,.34)'); q.addColorStop(1, 'rgba(50,110,220,.6)'); rr(x, y, w, h, w * 0.1, q); c.strokeStyle = o.gift === 'men' ? '#e8f8ff' : '#ffd766'; c.lineWidth = Math.max(1.5, w * 0.045); c.stroke();
    c.beginPath(); c.moveTo(x + w * 0.12, y + h * 0.6); c.lineTo(x + w * 0.42, y + h * 0.1); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = w * 0.05; c.stroke();
    if (o.hp < o.max * 0.6) { c.beginPath(); c.moveTo(x + w * 0.6, y); c.lineTo(x + w * 0.5, y + h * 0.35); c.lineTo(x + w * 0.72, y + h * 0.5); c.lineTo(x + w * 0.55, y + h); c.strokeStyle = '#fff'; c.lineWidth = w * 0.03; c.stroke(); }
    text(Math.max(1, Math.ceil(o.hp)), p.x, p.y - h * 0.32, Math.max(14, p.s * 0.24), '#fff');
  }
  function boss(g, t) {
    const b = g.boss, p = at(b.x, b.z), h = p.s * (b.k === 'wolf' ? 1.7 : b.k === 'dragon' ? 2.3 : 2.1) * (W > H ? 0.86 : 1), st = calm ? 0 : Math.abs(Math.sin(t * 5)) * h * 0.05;
    el(p.x, p.y, h * 0.42, h * 0.09, 'rgba(20,40,90,.38)'); glow(p.x, p.y - h * 0.5, h * 0.85, b.warn ? LIGHT.bad : LIGHT.ice, 0.5);
    pic(NAME[b.k], p.x + (b.hurt > 0 && !calm ? Math.random() * 5 - 2.5 : 0), p.y - st, h * (b.warn ? 1.06 : 1), false, calm ? 0 : Math.sin(t * 5) * 0.04); if (b.hurt > 0) glow(p.x, p.y - h * 0.5, h * 0.5, LIGHT.snow, 0.35);
  }
  function wall(o, t) { // 답을 써서 깨는 얼음벽
    const a = at(-1.12, o.z), b = at(1.12, o.z), w = b.x - a.x, h = w * 0.36, y = a.y; el(cx, y, w * 0.52, w * 0.04, 'rgba(20,40,90,.35)'); glow(cx, y - h * 0.5, w * 0.6, o.gold ? LIGHT.gold : LIGHT.ice, 0.45 + (calm ? 0 : 0.15 * Math.sin(t * 5)));
    if (img.wall) { const ih = Math.min(w * 0.44, w * img.wall.height / img.wall.width); c.drawImage(img.wall, a.x, y - ih, w, ih); }
    else { const q = c.createLinearGradient(a.x, y - h, b.x, y); q.addColorStop(0, '#dff4ff'); q.addColorStop(0.5, '#6fbcf5'); q.addColorStop(1, '#2f6fc4'); for (let i = 0; i < 7; i++) { const x = a.x + w * i / 7, k = h * (0.82 + ((i * 5) % 4) * 0.08); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - k); c.lineTo(x + w / 14, y - k * 1.14); c.lineTo(x + w / 7, y - k); c.lineTo(x + w / 7, y); c.closePath(); c.fillStyle = q; c.fill(); c.strokeStyle = '#eefaff'; c.lineWidth = Math.max(1, w * 0.005); c.stroke(); } }
    if (o.gold) glow(cx, y - h * 0.5, w * 0.5, LIGHT.gold, 0.6);
  }
  function snowslide(g, t, dt) { // 뒤에서 밀려오는 눈사태
    const u = Math.max(0, 1 - g.av / 100); av += (u - av) * Math.min(1, dt * 2.5); if (av < 0.12 || g.title) return; const base = H - res, h = (base - by) * 0.75 + base * 0.1 * av, wob = calm ? 0 : Math.sin(t * 3) * 5, top = Math.max(base - h * av * 1.25, by + rh * 0.03) + wob;
    if (img.avalanche) { const i = img.avalanche, w = Math.max(W * 1.08, h * 1.6), ih = w * i.height / i.width; if (top + ih * 0.9 < H) { c.fillStyle = '#a9c3ea'; c.fillRect(0, top + ih * 0.8, W, H); } c.drawImage(i, cx - w / 2 + (calm ? 0 : Math.sin(t * 1.7) * W * 0.015), top, w, ih); }
    else { c.fillStyle = '#dcebfb'; c.fillRect(0, top + 24, W, H - top); for (let k = 0; k < 2; k++) for (let i = 0; i <= 10; i++) { const x = W * i / 10 + (calm ? 0 : Math.sin(t * 2 + i + k) * 8), q = W * 0.075 * (1 + ((i * 7 + k * 3) % 4) * 0.12); el(x, top + 26 + k * 16, q, q * 0.8, k ? '#fff' : '#c3d9f2'); } }
  }
  function squad(g, t) {
    const list = [], many = Math.min(g.n, lite > 1 ? 11 : lite ? 15 : 21), rows = many <= 3 ? 1 : many <= 8 ? 2 : many <= 14 ? 3 : 4; let left = many;
    for (let r = 0; r < rows; r++) { const k = Math.ceil(left / (rows - r)); left -= k; for (let i = 0; i < k; i++) list.push([(i - (k - 1) / 2) * 0.14, (rows - 1 - r) * 1.15 - 0.6, 'snow']); }
    if (g.stage > 1) list.push([0.12 + 0.07 * Math.ceil(many / rows), 0.3, 'fire']); if (g.stage > 2) list.push([-0.12 - 0.07 * Math.ceil(many / rows), 0.3, 'ice']);
    const side = 0.2 + 0.07 * Math.ceil(many / rows), more = []; if (g.pet) more.push(['pet_' + g.pet, side + (g.stage > 1 ? 0.14 : 0)]); for (let i = 0; i < g.robot; i++) more.push(['robot', -side - (g.stage > 2 ? 0.14 : 0) - i * 0.16]);
    const hot = g.run >= 3 || g.dash > 0, p0 = at(g.x, 1.5); if (hot) glow(p0.x, p0.y - rh * 0.12, rh * (g.dash > 0 ? 0.85 : 0.6), g.dash > 0 ? LIGHT.gold : LIGHT.fire, 0.5 + (calm ? 0 : 0.15 * Math.sin(t * 12))); glow(p0.x, p0.y - rh * 0.15, rh * 0.5, LIGHT[g.arm], 0.28 + kick * 0.25);
    list.sort((a, b) => b[1] - a[1]).forEach(([x, z, k], i) => { const p = at(g.x + x, z), h = p.s * (k === 'snow' ? 0.38 : 0.5), hop = calm || g.state === 'wait' ? 0 : Math.abs(Math.sin(t * 9 + i * 1.7)) * h * 0.1; el(p.x, p.y, h * 0.3, h * 0.09, 'rgba(20,40,90,.3)'); pic(['run_' + k, 'tower_' + k], p.x, p.y - hop, h, false, calm ? 0 : Math.sin(t * 9 + i * 1.7) * 0.05); });
    more.forEach(([n, x], i) => { const p = at(g.x + x, -0.6), h = p.s * 0.34, hop = calm || g.state === 'wait' ? 0 : Math.abs(Math.sin(t * 10 + i * 2)) * h * 0.16; el(p.x, p.y, h * 0.3, h * 0.09, 'rgba(20,40,90,.3)'); if (n === 'pet_deer') glow(p.x, p.y - h * 0.6, h * 0.5, LIGHT.bad, 0.4); if (!pic([n], p.x, p.y - hop, h)) pic([n === 'robot' ? 'run_snow' : 'ball_run'], p.x, p.y - hop, h * 0.8); });
    if (g.shield > 0) el(p0.x, p0.y - rh * 0.1, rh * 0.42, rh * 0.32, 'rgba(120,210,255,.12)', 'rgba(190,240,255,.8)', 3);
  }
  function count(g) {
    if (g.title) return; const p = at(g.x, 0), w = rh * 0.32; rr(p.x - w / 2, p.y + rh * 0.13, w, rh * 0.15, rh * 0.075, '#17274d'); text(g.n, p.x, p.y + rh * 0.245, rh * 0.13, '#fff');
  }
  function burst(x, y, cols, n, v) { n = lite ? Math.ceil(n / (lite + 1)) : n; if (parts.length < 220 / (lite + 1)) for (let i = 0; i < n; i++) { const a = Math.random() * 7, q = v * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.5, t: 0.35 + Math.random() * 0.35, r: 1.5 + Math.random() * 3.5, col: cols[i % cols.length] }); } }
  const say = (x, y, s, col, px = 0.13) => floats.push({ x, y, s, col, px: px * rh, t: 1.1 });
  function fx(f, g) {
    const p = f.x === undefined ? at(g.x, 1) : at(f.x, f.z), up = p.y - p.s * (f.up || 0.16);
    if (f.t === 'puff') { if (rings.length < (lite ? 8 : 26)) rings.push({ x: p.x, y: up, r: p.s * 0.14, col: LIGHT[f.k], t: 1 }); burst(p.x, up, ['#fff', '#fff', f.k === 'fire' ? '#ffb45c' : '#cfeaff'], 3, p.s * 0.7); }
    if (f.t === 'pop') { const gold = f.k === 'gold'; burst(p.x, up, gold ? ['#ffd34d', '#fff'] : ['#fff', '#bfe6ff', '#8fd0ff'], f.k === 'ball' ? 6 : 18, p.s * 0.9 + 30); rings.push({ x: p.x, y: up, r: p.s * (f.k === 'ball' ? 0.24 : 0.6), col: gold ? LIGHT.gold : LIGHT.snow, t: 1 }); }
    if (f.t === 'say') say(p.x, up - p.s * 0.2, f.s, f.c === 'good' ? '#8ff0b4' : '#ffd34d');
    if (f.t === 'shot') kick = 1; if (f.t === 'hit') { shake = 0.35; say(p.x, p.y - rh * 0.5, '-' + f.v, '#ff8a86', 0.2); burst(p.x, p.y - rh * 0.1, ['#fff', '#ff9d9d'], 12, rh * 0.8); }
    if (f.t === 'shield') say(p.x, p.y - rh * 0.5, '방패가 막았어요', '#9be4ff');
    if (f.t === 'gate' && f.kind === 'wall') { const q = at(0, Math.max(2, f.z)); burst(q.x, q.y - q.s * 0.35, ['#fff', '#bfe6ff', '#6fbcf5', '#8fd0ff'], 70, q.s * 1.6 + rh * 0.4); rings.push({ x: q.x, y: q.y - q.s * 0.35, r: q.s * 1.3, col: LIGHT.ice, t: 1 }); shake = Math.max(shake, 0.3); }
    if (f.t === 'flame' || f.t === 'dash') { rings.push({ x: p.x, y: p.y - rh * 0.1, r: rh, col: LIGHT.fire, t: 1 }); burst(p.x, p.y - rh * 0.1, ['#ffb45c', '#ffd34d', '#fff'], 40, rh * 1.4); say(p.x, p.y - rh * 0.7, f.t === 'dash' ? '무적 질주!' : '불꽃 눈뭉치!', '#ffd34d', 0.2); }
    if (f.t === 'boom') { rings.push({ x: p.x, y: up, r: p.s * 0.9, col: LIGHT.fire, t: 1 }); burst(p.x, up, ['#ffd34d', '#ff8a5c', '#fff', '#8fd0ff'], 26, p.s * 1.6 + 40); say(p.x, up - p.s * 0.2, '펑!', '#ffd34d', 0.18); }
    if (f.t === 'ouch') { shake = 0.5; burst(p.x, up, ['#fff', '#bfe6ff', '#8fd0ff'], 30, rh * 1.2); }
    if (f.t === 'boost') { rings.push({ x: p.x, y: p.y - rh * 0.1, r: rh * 0.9, col: LIGHT.gold, t: 1 }); say(p.x, p.y - rh * 0.6, '씽씽!', '#ffd34d', 0.2); }
    if (f.t === 'kills') say(cx, hy + (by - hy) * 0.35, `${f.n}마리 물리쳤어요!`, '#ffd34d', 0.17);
    if (f.t === 'snowslide') { shake = 0.9; white = 0.75; }
    if (f.t === 'gate' && f.v) { say(p.x, p.y - rh * 0.55, (f.ok ? '+' : '-') + f.v, f.ok ? '#8ff0b4' : '#ff8a86', 0.3); burst(p.x, p.y - rh * 0.2, f.ok ? ['#8ff0b4', '#ffd34d', '#fff'] : ['#ff9d9d', '#fff'], f.ok ? 40 : 14, rh * 1.4); rings.push({ x: p.x, y: p.y - rh * 0.15, r: rh * 0.9, col: f.ok ? '120,255,180' : LIGHT.bad, t: 1 }); }
    if (f.t === 'arm') rings.push({ x: at(g.x, 1).x, y: at(g.x, 1).y - rh * 0.1, r: rh * 0.8, col: LIGHT[g.arm], t: 1 });
    if (f.t === 'slam') { shake = 0.4; f.lanes.forEach((l) => slams.push({ l, t: 1 })); }
    if (f.t === 'special') { if (f.ok) big = 1; else { shake = 0.3; const b = at(0, 26); burst(b.x, b.y - b.s, ['#fff', '#9be4ff'], 14, rh); } }
    if (f.t === 'bossdown') { shake = 0.7; white = 0.6; const b = at(g.boss.x, g.boss.z); burst(b.x, b.y - b.s, ['#ffd34d', '#fff', '#8fd0ff', '#ff8a86'], 90, rh * 1.8); }
  }
  let sled = -1;
  function draw(g, dt, t) {
    if (Math.abs(res - resTo) > 1) { res += (resTo - res) * Math.min(1, dt * 9); by = (H - res) * low; } else if (res !== resTo) { res = resTo; by = (H - res) * low; }
    c.save(); if (shake > 0) { shake -= dt; if (!calm) c.translate(Math.sin(t * 70) * 7 * shake * 2, Math.cos(t * 55) * 5 * shake * 2); }
    ground(g); if (g.aurora > 0) { const q = c.createLinearGradient(0, 0, W, hy * 1.5); q.addColorStop(0, 'rgba(80,240,170,.42)'); q.addColorStop(0.5, 'rgba(110,160,255,.3)'); q.addColorStop(1, 'rgba(240,120,240,.38)'); c.fillStyle = q; c.fillRect(0, 0, W, hy * 1.3); }
    props(g, true); arches(g, t, true);
    if (g.boss && g.boss.warn) for (const l of g.boss.warn.lanes) { const u = 1 - g.boss.warn.t / g.boss.warn.all, a = at(Core.LANES[l] - 0.3, 24), b = at(Core.LANES[l] + 0.3, 24), d = at(Core.LANES[l] + 0.3, -3), e = at(Core.LANES[l] - 0.3, -3); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath(); c.fillStyle = `rgba(255,60,70,${0.2 + u * 0.38})`; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
    const duel = g.boss && g.items.find((o) => o.kind === 'duel'); if (g.boss && g.boss.hp > 0) boss(g, t);
    if (duel) { const b = at(g.boss.x, g.boss.z), k = Math.min(1, 0.25 + duel.t0 / 30), y = b.y - b.s * 0.95, q = b.s * (0.25 + 0.4 * k); glow(b.x, y, q * 1.7, LIGHT.bad, 0.8); el(b.x, y, q * 0.7, q * 0.7, '#e9f6ff', '#ff7a85', Math.max(2, q * 0.08)); if (!calm) for (let i = 0; i < 8; i++) { const a = t * 3 + i * 0.785, d = q * (1.6 - ((t * 0.8 + i / 8) % 1) * 0.9); el(b.x + Math.cos(a) * d, y + Math.sin(a) * d, 3, 3, '#fff'); } }
    for (const o of g.items) if (o.t === 'spike' || o.t === 'roll') mark(o, t);
    const walls = g.items.filter((o) => o.kind === 'wall').map((o) => [o.z, () => wall(o, t)]), things = [...walls, ...g.mons.map((m) => [m.z, () => mon(m, t)]), ...g.items.filter((o) => o.t !== 'gate').map((o) => [o.z, () => { if (o.t === 'block') block(o); else if (o.t === 'pad') pad(o, t); else if (o.t === 'spike') spike(o, t); else if (o.t === 'roll') roll(o, t); else { const p = at(o.x, o.z), h = p.s * 0.34; glow(p.x, p.y - h * 0.5, h, LIGHT.gold, 0.7); pic(['gift'], p.x, p.y - (calm ? 0 : Math.abs(Math.sin(t * 4 + o.id)) * h * 0.2), h); } }])];
    things.sort((a, b) => b[0] - a[0]).forEach((o) => o[1]());
    // 눈뭉치: 포물선으로 날아가며 눈가루를 흘린다.
    const arc = (s, z) => 0.2 + 0.34 * s.a * Math.sin(Math.PI * Math.min(1, Math.max(0, z) / 62));
    for (const s of g.shots) {
      if (s.z < 0.5) continue; const p = at(s.x, s.z), y = p.y - p.s * arc(s, s.z), r = Math.max(2.5, p.s * (g.run >= 3 ? 0.085 : 0.062)), L = LIGHT[s.k];
      for (const d of lite ? (lite > 1 ? [] : [3]) : [2, 4, 6]) { const q = at(s.x, Math.max(0.5, s.z - d)); c.globalAlpha = 0.5 - d * 0.065; el(q.x, q.y - q.s * arc(s, s.z - d), r * (1 - d * 0.09), r * (1 - d * 0.09), s.k === 'fire' || g.run >= 3 ? '#ffd59a' : '#fff'); } c.globalAlpha = 1;
      if (s.k !== 'snow' || g.run >= 3) glow(p.x, y, r * 3, g.run >= 3 ? LIGHT.fire : L, 0.8);
      el(p.x, y, r, r, { snow: '#fff', ice: '#c4ecff', fire: '#ffe3b0' }[s.k], { snow: '#8fb0dd', ice: '#4fa9ea', fire: '#ef8a3c' }[s.k], Math.max(1, r * 0.16)); el(p.x + r * 0.25, y + r * 0.3, r * 0.5, r * 0.4, 'rgba(120,160,215,.35)'); el(p.x - r * 0.3, y - r * 0.32, r * 0.28, r * 0.24, '#fff');
    }
    if (big > 0) { big -= dt * 1.5; const u = 1 - Math.max(0, big), p = at(g.x * (1 - u), 2 + u * 24), r = p.s * (0.3 + u * 0.5), y = p.y - p.s * (0.4 + 1.1 * Math.sin(Math.PI * u * 0.85)); glow(p.x, y, r * 1.9, LIGHT.gold, 0.8); el(p.x, y, r, r, '#fff', '#8fb0dd', r * 0.07); for (const a of [0, 2.1, 4.2]) el(p.x + Math.cos(a + u * 9) * r * 0.5, y + Math.sin(a + u * 9) * r * 0.5, r * 0.22, r * 0.17, 'rgba(120,160,215,.35)'); if (big <= 0) { white = 0.8; shake = 0.5; burst(p.x, y, ['#fff', '#9be4ff', '#ffd34d'], 70, rh * 1.7); } }
    slams = slams.filter((s) => (s.t -= dt * 2) > 0); for (const s of slams) for (const z of [20, 12, 6, 1]) { const p = at(Core.LANES[s.l], z), h = p.s * 0.9 * Math.min(1, s.t * 2); for (const d of [-0.16, 0.02, 0.18]) { c.beginPath(); c.moveTo(p.x + (d - 0.09) * p.s, p.y); c.lineTo(p.x + d * p.s * 1.3, p.y - h * (d ? 0.7 : 1)); c.lineTo(p.x + (d + 0.09) * p.s, p.y); c.fillStyle = d ? '#7cc8ff' : '#dff5ff'; c.fill(); } }
    squad(g, t); props(g, false); arches(g, t, false); snowslide(g, t, dt); count(g);
    if (g.wind) { const a = Math.min(1, g.wind.t, 5 - g.wind.t + 0.2); c.fillStyle = `rgba(225,240,255,${0.2 * a})`; c.fillRect(0, 0, W, H); if (!calm) { c.strokeStyle = `rgba(255,255,255,${0.75 * a})`; c.lineCap = 'round'; for (let i = 0; i < (lite ? 18 : 46); i++) { const u = (t * (0.9 + (i % 5) * 0.22) + i * 0.137) % 1, x = (g.wind.d > 0 ? u : 1 - u) * W * 1.2 - W * 0.1, y = ((i * 0.618) % 1) * H, l = W * (0.05 + (i % 4) * 0.025); c.lineWidth = 1.5 + i % 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x - g.wind.d * l, y - l * 0.12); c.stroke(); } } }
    if ((g.dash > 0 || g.boost > 0) && !calm) { c.strokeStyle = 'rgba(255,240,190,.55)'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const a = i * 2.4, d = ((t * 1.6 + i * 0.37) % 1), r0 = rh * (0.5 + d * 1.6), r1 = r0 + rh * 0.28; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, hy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, hy + Math.sin(a) * r1); c.stroke(); } } kick = Math.max(0, kick - dt * 6);
    rings = rings.filter((p) => (p.t -= dt * 3.2) > 0); for (const p of rings) { const u = 1 - p.t; glow(p.x, p.y, p.r * (0.6 + u * 0.6), p.col, p.t * 0.8); c.globalAlpha = p.t; el(p.x, p.y, p.r * u, p.r * u * 0.75, null, `rgb(${p.col})`, 1 + 3 * p.t); c.globalAlpha = 1; }
    parts = parts.filter((p) => (p.t -= dt) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += rh * 2 * dt; c.globalAlpha = Math.min(1, p.t * 2.4); el(p.x, p.y, p.r, p.r, p.col); } c.globalAlpha = 1;
    if (sled >= 0) { sled += dt / 4; pic(['sled'], -W * 0.3 + sled * W * 1.7, hy * 1.05 + Math.sin(sled * 8) * 12, Math.max(90, rh * 0.5)); if (sled > 1) sled = -1; }
    floats = floats.filter((p) => (p.t -= dt) > 0); for (const p of floats) { p.y -= rh * 0.35 * dt; c.globalAlpha = Math.min(1, p.t * 2); text(p.s, p.x, p.y, p.px, p.col); } c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.85)'; for (const f of lite ? flakes.slice(0, lite > 1 ? 14 : 30) : flakes) { if (!calm && g.state !== 'wait') { f.y += f.v * dt * 1.6; f.x += (f.x - 0.5) * dt * 0.35; } if (f.y > 1 || f.x < 0 || f.x > 1) { f.y = Math.random() * 0.4; f.x = 0.15 + Math.random() * 0.7; } c.beginPath(); c.arc(f.x * W, f.y * H, f.r * (0.6 + f.y), 0, 7); c.fill(); }
    c.restore(); if (white > 0) { c.fillStyle = `rgba(235,247,255,${white})`; c.fillRect(0, 0, W, H); white -= dt * 1.4; }
  }
  root.View = { lite: (v) => { lite = v; soft = v > 0; }, cv, img, size, at, fx, draw, toX: (px) => (px - cx) / (rh * 0.93), sled: () => { sled = 0; }, floor: (px) => { resTo = px; }, place: (title) => { low = title ? (W > H ? 0.6 : 0.64) : 0.84; res = resTo = 0; by = H * low; }, reset: () => { av = 0; big = 0; parts = []; floats = []; rings = []; slams = []; white = shake = 0; sled = -1; } };
})(window);
