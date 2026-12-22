// 게임 규칙. 화면과 상관없이 숫자만 다룬다.
// x는 길의 왼쪽 -1부터 오른쪽 1까지, z는 우리 부대에서 앞으로 떨어진 거리.
(function (root) {
  const FAR = 100, LANES = [-0.64, 0, 0.64], STOP = 9, SPEED = 13;
  const R = (a, b) => a + Math.random() * (b - a), RI = (a, b) => Math.floor(R(a, b + 1)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MONS = {
    ball: { name: '꼬마 눈덩이', hp: 3, r: 0.12, v: 4, hit: 1, pt: 5, h: 0.36 },
    wolf: { name: '얼음 늑대', hp: 7, r: 0.16, v: 14, hit: 1, pt: 12, h: 0.42 },
    bear: { name: '얼음곰', hp: 46, r: 0.26, v: 2, hit: 4, pt: 40, h: 0.8 },
    gold: { name: '보물 눈덩이', hp: 22, r: 0.18, v: -7, hit: 0, pt: 60, h: 0.5 },
  };
  const BOSSES = [
    { k: 'boss', name: '눈보라 대왕' }, { k: 'bear', name: '얼음곰 장군' }, { k: 'wolf', name: '고드름 늑대왕' },
  ];
  const ARMS = { snow: { name: '눈뭉치', dmg: 1 }, ice: { name: '얼음 눈뭉치', dmg: 0.8 }, fire: { name: '폭죽 눈뭉치', dmg: 0.85 } };
  const scale = (s) => 1 + 0.13 * (s - 1);

  function plan(s) {
    const ev = ['santa', 'gold', 'aurora'][RI(0, 2)];
    const more = []; for (let i = 0; i < Math.min(4, Math.floor(s / 3)); i++) more.push(i % 2 ? 'wolf' : 'horde', 'gate'); // 세 판마다 문제가 하나씩 늘어난다
    return ['horde', 'gate', 'block', 'gate', s % 2 ? 'horde' : 'wolf', 'gate', ev, 'bear', 'block', 'gate', s % 2 ? 'wolf' : 'horde', 'gate', ...more, 'boss'];
  }
  function newGame(stage, up, units) {
    return {
      stage, up, units, plan: plan(stage), i: 0, next: 1.2, state: 'run', x: 0, tx: 0, n: 5 + (up.men || 0) * 2 + Math.min(8, Math.floor(stage / 2)), arm: 'snow', lv: 1,
      dist: 0, items: [], mons: [], shots: [], boss: null, cd: 0, hero: { fire: 2, ice: 3 }, aurora: 0, charge: 0, shield: up.shield || 0,
      score: 0, kills: 0, right: 0, total: 0, run: 0, wrong: [], redo: [], gems: 0, id: 1, time: 0, fx: [],
    };
  }
  const mon = (g, k, x, z, m = 1) => { const hp = Math.ceil(MONS[k].hp * scale(g.stage) * (1 + g.i * 0.16) * m); g.mons.push({ id: g.id++, k, x: clamp(x, -0.88, 0.88), z, hp, max: hp, slow: 0, hurt: 0 }); };

  function spawn(g, k) {
    const s = g.stage, m = (1 + g.i * 0.16) * scale(s);
    if (k === 'horde') { const c = Math.min(26, 9 + s + g.i), mid = R(-0.45, 0.45); for (let i = 0; i < c; i++) mon(g, 'ball', mid + R(-0.36, 0.36), FAR + i * 1.7); g.next = 5; }
    if (k === 'wolf') { for (let i = 0; i < Math.min(9, 4 + Math.floor(s / 2)); i++) mon(g, 'wolf', LANES[RI(0, 2)] + R(-0.1, 0.1), FAR + i * 11); g.next = 5; }
    if (k === 'bear') { mon(g, 'bear', R(-0.5, 0.5), FAR); for (let i = 0; i < 7; i++) mon(g, 'ball', R(-0.8, 0.8), FAR + 4 + i * 2); g.next = 6; }
    if (k === 'block') {
      const a = g.i < 5 ? ['ice', 'fire'][RI(0, 1)] : g.arm, side = RI(0, 1) ? 1 : -1;
      g.items.push({ id: g.id++, t: 'block', x: -0.5 * side, z: FAR, hp: Math.ceil(16 * m), max: Math.ceil(16 * m), gift: 'men', v: 3 + Math.floor(s / 4), hurt: 0 });
      g.items.push({ id: g.id++, t: 'block', x: 0.5 * side, z: FAR, hp: Math.ceil(26 * m), max: Math.ceil(26 * m), gift: 'arm', v: a, hurt: 0 }); g.next = 5;
    }
    if (k === 'santa') { g.fx.push({ t: 'event', k }); for (let i = 0; i < 6; i++) g.items.push({ id: g.id++, t: 'gift', x: R(-0.75, 0.75), z: 55 + i * 11 }); g.next = 5; }
    if (k === 'gold') { g.fx.push({ t: 'event', k }); mon(g, 'gold', 0, 42, 0.7); g.next = 6; }
    if (k === 'aurora') { g.fx.push({ t: 'event', k }); g.aurora = 9; const c = 14; for (let i = 0; i < c; i++) mon(g, 'ball', Math.sin(i) * 0.7, FAR + i * 1.5); g.next = 6; }
    if (k === 'gate') { g.fx.push({ t: 'needGate' }); g.next = 2; }
    if (k === 'boss') { const b = BOSSES[(s - 1) % 3], hp = Math.round(480 * scale(s) + g.n * power(g) / (g.aurora > 0 ? 2 : 1) * 13); g.boss = { ...b, hp, max: hp, z: FAR, x: 0, cd: 3, warn: null, hurt: 0, call: 7 }; g.state = 'boss'; g.fx.push({ t: 'boss' }); }
  }
  // 문제를 받아 답이 적힌 문 세 개를 세운다.
  function gate(g, p) {
    let list = p.kind === 'choice' ? p.choices.slice() : near(p.answer);
    if (list.length > 3) { const o = list.filter((v) => v !== p.answer); o.splice(RI(0, o.length - 1), 1); const keep = new Set([p.answer, ...o.slice(0, 2)]); list = list.filter((v) => keep.has(v)); }
    g.items.push({ id: g.id++, t: 'gate', z: FAR * 0.62, p, opts: list, ans: list.indexOf(p.answer), pick: null });
  }
  // 숫자 답과 헷갈릴 만한 답 두 개를 만든다.
  function near(a) {
    const d = (String(a).split('.')[1] || '').length, u = 10 ** d, n = Math.round(a * u), s = String(n), bag = [n + 1, n - 1, n + 2, n - 2];
    if (n >= 12) bag.push(n + 10, n - 10, n + 10, n - 10);
    if (n >= 200) bag.push(n + 100, n - 100);
    if (s.length > 1) bag.push(+(s.slice(0, -2) + s.slice(-1) + s.slice(-2, -1)));
    const out = []; while (out.length < 2 && bag.length) { const v = bag.splice(RI(0, bag.length - 1), 1)[0]; if (v >= 0 && v !== n && !out.includes(v)) out.push(v); }
    while (out.length < 2) out.push(n + 3 + out.length);
    const all = [n, ...out].map((v) => v / u); for (let i = 2; i > 0; i--) { const j = RI(0, i); [all[i], all[j]] = [all[j], all[i]]; }
    return all;
  }
  const curGate = (g) => g.items.find((i) => i.t === 'gate');
  function pick(g, i) { const q = curGate(g); if (!q || q.pick !== null || i < 0 || i >= q.opts.length) return false; q.pick = i; g.tx = LANES[i]; if (g.state === 'wait') g.state = 'run'; return true; }
  function note(g, p, ok) { g.total++; if (ok) { g.right++; g.run++; g.score += 50 + Math.min(5, g.run) * 10; } else { g.run = 0; if (!g.wrong.some((w) => w.q === p.q)) g.wrong.push({ q: p.q, answer: p.answer }); g.redo.push(p); } }
  function join(g, c) { const old = g.n; g.n = clamp(g.n + c, 0, 99); return g.n - old; }
  function lose(g, c) { if (g.shield > 0) { g.shield--; g.fx.push({ t: 'shield' }); return; } const v = Math.min(g.n, c); g.n -= v; g.fx.push({ t: 'hit', v }); if (g.n <= 0) g.state = 'lose'; }

  const power = (g) => 2.1 * (1 + (g.up.power || 0) * 0.12) * (1 + (g.lv - 1) * 0.22) * ARMS[g.arm].dmg * (g.aurora > 0 ? 2 : 1);
  function kill(g, m) { const K = MONS[m.k]; g.kills++; g.score += K.pt; g.fx.push({ t: 'pop', x: m.x, z: m.z, k: m.k }); if (m.k === 'gold') { g.gems += 8; g.fx.push({ t: 'say', x: m.x, z: m.z, s: '별 +8' }); } }
  function hurtMon(g, m, d) { if (m.hp <= 0) return; m.hp -= d; m.hurt = 0.1; if (m.hp <= 0) kill(g, m); }
  function hurtBoss(g, d) {
    const b = g.boss; if (!b || b.hp <= 0) return; b.hp -= d; b.hurt = 0.08;
    g.charge = Math.min(100, g.charge + d / b.max * 240 * (1 + (g.up.charge || 0) * 0.15));
    if (b.hp <= 0) { b.hp = 0; g.score += 300 + g.stage * 40; g.kills++; g.mons.length = 0; g.state = 'win'; g.fx.push({ t: 'bossdown' }); }
  }
  // 필살기: 문제를 맞히면 크게, 틀려도 조금은 다치게 한다.
  function special(g, ok) { g.charge = 0; g.fx.push({ t: 'special', ok }); g.mons.slice().forEach((m) => hurtMon(g, m, ok ? 999 : 5)); g.mons = g.mons.filter((m) => m.hp > 0); if (g.boss) { hurtBoss(g, g.boss.max * (ok ? 0.24 : 0.05)); g.charge = 0; if (ok && g.boss.warn) g.boss.warn = null; } if (ok) join(g, 3); }

  function toss(g, k, x, z, dmg) { g.shots.push({ k, x, z: z - R(0, 5), a: R(0.8, 1.2), d: dmg, hits: k === 'ice' ? 2 : 1, seen: [] }); }
  function update(g, dt) {
    g.time += dt;
    const q = curGate(g);
    if (q && q.pick === null && q.z <= STOP) { q.z = STOP; g.state = 'wait'; }
    if (g.state !== 'run' && g.state !== 'boss') return;
    const rush = q && q.pick !== null ? 2.4 : 1, go = SPEED * rush * dt;
    g.dist += go; if (g.aurora > 0) g.aurora -= dt;
    if (q && q.pick !== null) g.tx = LANES[q.pick];
    const mv = clamp(g.tx, -0.86, 0.86) - g.x, st = 3.4 * dt; g.x += Math.abs(mv) < st ? mv : Math.sign(mv) * st;

    if (g.state === 'run' && !q) { g.next -= dt; if (g.next <= 0 && g.i < g.plan.length) { const k = g.plan[g.i]; if (k !== 'boss' || !g.mons.length) { spawn(g, k); g.i++; } } }

    // 눈뭉치 던지기
    g.cd -= dt;
    if (g.cd <= 0) {
      g.cd = 0.2; const c = Math.min(6, g.n), w = Math.min(0.24, 0.045 * g.n), d = g.n * power(g) * 0.2 / c;
      for (let i = 0; i < c; i++) toss(g, g.arm, g.x + (c > 1 ? (i / (c - 1) - 0.5) * 2 * w : 0), 2, d);
      g.fx.push({ t: 'shot' });
    }
    if (g.stage > 1 && (g.hero.fire -= dt) <= 0) { g.hero.fire = 2.6; toss(g, 'fire', g.x + 0.3, 2, 5 * power(g)); }
    if (g.stage > 2 && (g.hero.ice -= dt) <= 0) { g.hero.ice = 3.1; for (const o of [-0.1, 0, 0.1]) toss(g, 'ice', g.x - 0.3 + o, 2, 3 * power(g)); }

    // 앞에 있는 것들 움직이기
    for (const m of g.mons) {
      const K = MONS[m.k]; m.slow -= dt; m.hurt -= dt;
      m.z -= (SPEED * (m.k === 'gold' ? 0.4 : 0.55) * rush + K.v * (m.slow > 0 ? 0.35 : 1)) * dt;
      if (m.k !== 'gold' && m.z < 45) m.x += clamp(g.x - m.x, -0.16 * dt, 0.16 * dt);
      if (m.k === 'gold') m.x = Math.sin(g.time * 1.7) * 0.6;
      if (m.z < 1.5 && !m.done) { m.done = true; if (K.hit && Math.abs(m.x - g.x) < 0.5) lose(g, K.hit); }
    }
    for (const o of g.items) {
      o.z -= go; if (o.hurt > 0) o.hurt -= dt;
      if (o.t === 'gift' && o.z < 2 && !o.done) { if (Math.abs(o.x - g.x) < 0.3) { o.done = true; join(g, 1); g.gems++; g.fx.push({ t: 'say', x: o.x, z: 1, s: '+1', c: 'good' }); g.fx.push({ t: 'gift' }); } }
      if (o.t === 'block' && o.z < 2 && !o.done) { o.done = true; if (Math.abs(o.x - g.x) < 0.42) { g.fx.push({ t: 'pop', x: o.x, z: 2, k: 'ice' }); lose(g, 1); } }
      if (o.t === 'gate' && o.z < 1) {
        o.done = true; const ok = o.pick === o.ans; note(g, o.p, ok);
        if (ok) { const c = join(g, 3 + Math.floor(g.n * 0.22) + (g.run >= 3 ? 2 : 0)); g.fx.push({ t: 'gate', ok, v: c, p: o.p }); } else { const c = Math.min(g.n - 1, Math.ceil(g.n * 0.18)); g.n -= c; g.fx.push({ t: 'gate', ok, v: c, p: o.p }); }
        g.next = 1;
      }
    }

    // 날아가는 것들
    for (const s of g.shots) {
      const from = s.z; s.z += 72 * dt; if (s.z > FAR) { s.done = true; continue; }
      for (const m of g.mons) {
        if (m.hp <= 0 || s.done || s.seen.includes(m.id) || m.z > s.z + 1 || m.z < from - 3 || Math.abs(m.x - s.x) > MONS[m.k].r + 0.05) continue;
        s.seen.push(m.id); g.fx.push({ t: 'puff', k: s.k, x: m.x, z: m.z }); hurtMon(g, m, s.d);
        if (s.k === 'ice') m.slow = 1.5;
        if (s.k === 'fire') for (const n of g.mons) if (n !== m && Math.abs(n.x - m.x) < 0.25 && Math.abs(n.z - m.z) < 7) hurtMon(g, n, s.d * 0.4);
        if (--s.hits <= 0) s.done = true;
      }
      if (s.done) continue;
      for (const o of g.items) if (o.t === 'block' && o.hp > 0 && o.z <= s.z + 1 && o.z >= from - 3 && Math.abs(o.x - s.x) < 0.3) {
        s.done = true; o.hp -= s.d; o.hurt = 0.08; g.fx.push({ t: 'puff', k: s.k, x: s.x, z: o.z });
        if (o.hp <= 0) { o.done = true; g.score += 20; g.fx.push({ t: 'pop', x: o.x, z: o.z, k: 'ice' }); if (o.gift === 'men') { join(g, o.v); g.fx.push({ t: 'say', x: o.x, z: o.z, s: `대원 +${o.v}`, c: 'good' }); } else { if (g.arm === o.v || g.lv > 1) g.lv++; else g.lv = 2; g.arm = o.v; g.fx.push({ t: 'arm' }); g.fx.push({ t: 'say', x: o.x, z: o.z, s: ARMS[o.v].name, c: 'good' }); } }
        break;
      }
      const b = g.boss; if (!s.done && b && b.hp > 0 && s.z >= b.z && Math.abs(s.x - b.x) < 0.6) { s.done = true; g.fx.push({ t: 'puff', k: s.k, x: s.x, z: b.z - 1, up: R(0.2, 0.7) }); hurtBoss(g, s.d); }
    }
    g.shots = g.shots.filter((s) => !s.done); g.mons = g.mons.filter((m) => m.hp > 0 && m.z > -4 && m.z < 140); g.items = g.items.filter((o) => !o.done && o.z > -4);

    // 대장
    const b = g.boss;
    if (g.state === 'boss' && b) {
      b.hurt -= dt;
      if (b.z > 26) { b.z = Math.max(26, b.z - 22 * dt); return; }
      if (b.warn) {
        b.warn.t -= dt;
        if (b.warn.t <= 0) { const hit = b.warn.lanes.some((l) => Math.abs(LANES[l] - g.x) < 0.32); g.fx.push({ t: 'slam', lanes: b.warn.lanes, hit }); b.warn = null; if (hit) lose(g, Math.max(2, Math.ceil(g.n * 0.16))); }
      } else {
        b.x += clamp(g.x * 0.35 - b.x, -0.25 * dt, 0.25 * dt); b.cd -= dt; b.call -= dt;
        if (b.cd <= 0) { b.cd = Math.max(1.8, 3.4 - g.stage * 0.06); const mine = LANES.reduce((a, l, i) => (Math.abs(l - g.x) < Math.abs(LANES[a] - g.x) ? i : a), 0), lanes = [mine]; if (b.hp < b.max * 0.5 && g.stage > 1) lanes.push((mine + RI(1, 2)) % 3); b.warn = { lanes, t: 1.5, all: 1.5 }; g.fx.push({ t: 'warn' }); }
        if (b.call <= 0) { b.call = 8; for (let i = 0; i < Math.min(8, 4 + Math.floor(g.stage / 3)); i++) mon(g, 'ball', R(-0.8, 0.8), 26 + i * 2, 0.8); }
      }
    }
  }
  const score = (g) => g.score + g.n * 10 + (g.state === 'win' ? 200 : 0);
  const stars = (g) => g.right * 3 + g.gems + (g.state === 'win' ? 15 : 0);

  // 시범과 첫 화면에서 스스로 움직이는 부대
  function bot(g, right = 0.9) {
    const q = curGate(g);
    if (q) { if (q.pick === null && g.state === 'wait') { q.think = (q.think || 0) + 1; if (q.think > 1) pick(g, Math.random() < right ? q.ans : (q.ans + 1) % q.opts.length); } return; }
    if (g.boss && g.boss.warn) { const l = LANES.map((_, i) => i).filter((i) => !g.boss.warn.lanes.includes(i)); g.tx = LANES[l.sort((a, b) => Math.abs(LANES[a] - g.x) - Math.abs(LANES[b] - g.x))[0]]; return; }
    const see = [...g.mons.filter((m) => m.z > 3 && m.z < 70), ...g.items.filter((o) => (o.t === 'gift' && o.z < 25) || (o.t === 'block' && o.z > 8))].sort((a, b) => a.z - b.z)[0];
    g.tx = see ? see.x : g.boss ? g.boss.x : 0;
  }
  root.Core = { FAR, LANES, STOP, MONS, ARMS, newGame, update, gate, near, pick, curGate, special, note, score, stars, bot };
})(globalThis);
