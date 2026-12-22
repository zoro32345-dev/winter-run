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
  // 문제를 맞히면 상자에서 셋 중 하나를 고르는 아이템. 한 판 동안만 쓴다.
  const ITEMS = {
    tri: ['세 갈래 눈뭉치', '눈뭉치가 양옆으로도 날아가요'], frost: ['꽁꽁 시계', '15초 동안 괴물이 느려져요'], magnet: ['선물 자석', '선물이 쏟아지고 저절로 끌려와요'],
    robot: ['눈사람 로봇', '가까운 괴물을 찾아 눈을 던져요'], shield: ['눈꽃 방패', '부딪혀도 한 번 막아 줘요'], men: ['지원군', '대원이 8명 늘어요'],
    king: ['왕눈덩이 씨앗', '대장전에서 왕눈덩이가 빨리 커져요'], fence: ['튼튼 울타리', '눈사태를 멀리 밀어내요'], hot: ['불꽃 장갑', '눈뭉치가 한 단계 세져요'],
  };
  // 문제를 맞힌 수로 만나는 동물 친구
  const PETS = {
    rabbit: { name: '눈토끼', need: 10, say: '맞힐 때마다 별을 하나 더 찾아요' }, penguin: { name: '펭귄', need: 40, say: '얼음 눈뭉치를 함께 던져요' },
    cub: { name: '아기 북극곰', need: 100, say: '한 판에 한 번 더 막아 줘요' }, deer: { name: '꼬마 순록', need: 200, say: '눈사태가 천천히 다가와요' },
  };
  const scale = (s) => 1 + 0.13 * (s - 1);

  function plan(s) {
    const ev = ['santa', 'gold', 'aurora'][RI(0, 2)];
    const more = []; for (let i = 0; i < Math.min(4, Math.floor(s / 3)); i++) more.push(i % 2 ? 'wolf' : 'horde', 'gate'); // 세 판마다 문제가 하나씩 늘어난다
    return ['horde', 'gate', 'block', 'gate', s % 2 ? 'horde' : 'wolf', 'gate', ev, 'bear', 'block', 'gate', s % 2 ? 'wolf' : 'horde', 'gate', ...more, 'boss'];
  }
  function newGame(stage, up, units, pet) {
    const pl = plan(stage), gates = pl.map((k, i) => (k === 'gate' ? i : -1)).filter((i) => i > 0);
    return {
      pet: pet || null, av: 100, dash: 0, frost: 0, tri: 0, robot: 0, rcd: 0, pcd: 0, magnet: false, best: 0, fast: 0, seed: 0, goldAt: Math.random() < 0.65 ? gates[RI(1, gates.length - 1)] : -1,
      stage, up, units, plan: pl, i: 0, next: 1.2, state: 'run', x: 0, tx: 0, n: 5 + (up.men || 0) * 2 + Math.min(8, Math.floor(stage / 2)), arm: 'snow', lv: 1,
      dist: 0, items: [], mons: [], shots: [], boss: null, cd: 0, hero: { fire: 2, ice: 3 }, aurora: 0, charge: 0, shield: (up.shield || 0) + (pet === 'cub' ? 1 : 0),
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
    if (k === 'gate') { g.fx.push({ t: 'needGate', gold: g.i === g.goldAt }); g.next = 2; }
    if (k === 'boss') { const b = BOSSES[(s - 1) % 3], hp = Math.round(480 * scale(s) + dps(g) / (g.aurora > 0 ? 2 : 1) * 13); g.boss = { ...b, hp, max: hp, z: FAR, x: 0, cd: 3, warn: null, hurt: 0, call: 7, duels: 0 }; g.charge = Math.min(100, g.seed * 50); g.state = 'boss'; g.fx.push({ t: 'boss' }); }
  }
  // 문제를 받아 길에 세운다. gate: 답 문 고르기, wall: 답을 써서 깨는 얼음벽, duel: 대장 공격 막기, king: 왕눈덩이
  function gate(g, p, o = {}) {
    const kind = o.kind || 'gate', it = { id: g.id++, t: 'gate', kind, gold: !!o.gold, z: kind === 'gate' || kind === 'wall' ? FAR * 0.62 : STOP, p, pick: null, ok: false, t0: 0, limit: o.limit || 25, back: g.state === 'boss' ? 'boss' : 'run' };
    if (kind === 'gate') {
      let list = p.kind === 'choice' ? p.choices.slice() : near(p.answer);
      if (list.length > 3) { const w = list.filter((v) => v !== p.answer); w.splice(RI(0, w.length - 1), 1); const keep = new Set([p.answer, ...w.slice(0, 2)]); list = list.filter((v) => keep.has(v)); }
      it.opts = list; it.ans = list.indexOf(p.answer);
    }
    if (kind === 'duel' && g.boss) g.boss.warn = null;
    g.items.push(it);
  }
  // 빨리 풀기 보너스: 처음 30% 동안은 꽉 차 있고, 그 뒤로 천천히 줄어 0이 된다. 점수를 깎지는 않는다.
  const fast = (q) => clamp((q.limit - q.t0) / (q.limit * 0.7), 0, 1);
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
  function pick(g, i) { const q = curGate(g); if (!q || !q.opts || q.pick !== null || i < 0 || i >= q.opts.length) return false; q.pick = i; q.ok = i === q.ans; g.tx = LANES[i]; if (g.state === 'wait') g.state = 'run'; return true; }
  // 직접 쓴 답을 받는다. 얼음벽, 대장 대결, 왕눈덩이는 바로 결과가 나온다.
  function reply(g, ok) { const q = curGate(g); if (!q || q.opts || q.pick !== null) return false; q.pick = 0; q.ok = ok; g.state = q.back || 'run'; settle(g, q); g.items = g.items.filter((o) => !o.done); return true; }
  function settle(g, o) {
    o.done = true; const ok = o.ok, p = o.p, f = ok ? fast(o) : 0, kind = o.kind || 'gate'; g.total++; let v = 0, pts = 0, extra = 0;
    if (ok) {
      g.right++; g.run++; g.best = Math.max(g.best, g.run); pts = (50 + Math.min(5, g.run) * 10) * (o.gold ? 3 : 1); extra = Math.round(pts * f); g.score += pts + extra; g.fast += extra;
      g.av = Math.min(100, g.av + 24); if (g.pet === 'rabbit') g.gems++;
    } else { g.run = 0; if (!g.wrong.some((w) => w.q === p.q)) g.wrong.push({ q: p.q, answer: p.answer }); g.redo.push(p); g.av -= g.pet === 'deer' ? 20 : 28; }
    if (kind === 'gate' || kind === 'wall') {
      if (ok) v = join(g, 3 + Math.floor(g.n * 0.2) + (g.run >= 3 ? 2 : 0)); else { v = Math.max(1, Math.min(g.n - 1, Math.ceil(g.n * 0.3))); g.n = Math.max(1, g.n - v); }
      g.next = 1;
    }
    g.fx.push({ t: 'gate', kind, ok, v, p, pts, extra, gold: o.gold, z: o.z });
    if (kind === 'duel') { if (ok) { g.fx.push({ t: 'special', ok: true }); hurtBoss(g, g.boss.max * 0.13); } else { g.fx.push({ t: 'slam', lanes: [0, 1, 2], hit: true }); lose(g, Math.max(2, Math.ceil(g.n * 0.28))); } }
    if (kind === 'king') special(g, ok);
    if (g.state === 'win' || g.state === 'lose') return;
    if (ok && o.gold) { g.gems += 8; for (let i = 0; i < 8; i++) g.items.push({ id: g.id++, t: 'gift', x: LANES[i % 3], z: 24 + i * 5 }); }
    if (ok && g.run === 3) g.fx.push({ t: 'flame' }); if (ok && g.run % 5 === 0) { g.dash = 5; g.fx.push({ t: 'dash' }); }
    if (ok && (kind === 'gate' || kind === 'wall')) { g.oks = (g.oks || 0) + 1; if (g.oks % 2 === 1) g.fx.push({ t: 'chest' }); }
    if (g.av <= 0) { g.av = 45; g.fx.push({ t: 'snowslide' }); lose(g, Math.max(3, Math.ceil(g.n * 0.35))); }
  }
  function offer(g) { const bag = Object.keys(ITEMS).filter((k) => !(k === 'magnet' && g.magnet) && !(k === 'robot' && g.robot >= 2) && !(k === 'tri' && g.tri >= 2) && !(k === 'king' && g.seed >= 2) && !(k === 'fence' && g.av > 80)), out = []; while (out.length < 3) out.push(bag.splice(RI(0, bag.length - 1), 1)[0]); return out; }
  function take(g, k) {
    if (k === 'tri') g.tri++; if (k === 'frost') g.frost = 15; if (k === 'robot') g.robot++; if (k === 'shield') g.shield++; if (k === 'men') join(g, 8); if (k === 'king') g.seed++; if (k === 'fence') g.av = 100; if (k === 'hot') g.lv++;
    if (k === 'magnet') { g.magnet = true; for (let i = 0; i < 6; i++) g.items.push({ id: g.id++, t: 'gift', x: R(-0.8, 0.8), z: 25 + i * 6 }); }
    g.fx.push({ t: 'arm' }); g.fx.push({ t: 'say', x: g.x, z: 2, s: ITEMS[k][0], c: 'good' });
  }
  function king(g) { if (g.state !== 'boss' || g.charge < 100 || curGate(g) || g.boss.z > 26) return false; g.fx.push({ t: 'needGate', kind: 'king' }); return true; }
  function join(g, c) { const old = g.n; g.n = clamp(g.n + c, 0, 99); return g.n - old; }
  function lose(g, c) { if (g.dash > 0) return; if (g.shield > 0) { g.shield--; g.fx.push({ t: 'shield' }); return; } const v = Math.min(g.n, c); g.n -= v; g.fx.push({ t: 'hit', v }); if (g.n <= 0) g.state = 'lose'; }

  const power = (g) => 2.1 * (1 + (g.up.power || 0) * 0.12) * (1 + (g.lv - 1) * 0.22) * ARMS[g.arm].dmg * (g.aurora > 0 ? 2 : 1) * (g.run >= 3 ? 1.35 : 1);
  const dps = (g) => g.n * power(g) * (1 + 0.2 * g.tri) + g.robot * 4 * power(g);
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
    if (q && q.pick === null) { q.t0 = (q.t0 || 0) + dt; if (g.av > 12) g.av = Math.max(12, g.av - dt * (g.pet === 'deer' ? 0.35 : 0.7)); } // 푸는 동안에도 아주 천천히 다가오지만, 기다린다고 덮치지는 않는다
    else if (g.state === 'run' && g.av > 25) g.av -= dt * (g.pet === 'deer' ? 0.25 : 0.5);
    if (q && q.pick === null && q.z <= STOP) { q.z = STOP; g.state = 'wait'; }
    if (g.state !== 'run' && g.state !== 'boss') return;
    g.dash = Math.max(0, g.dash - dt); g.frost = Math.max(0, g.frost - dt);
    const rush = q && q.pick !== null ? 2.4 : g.dash > 0 ? 1.8 : 1, go = SPEED * rush * dt;
    g.dist += go; if (g.aurora > 0) g.aurora -= dt;
    if (q && q.opts && q.pick !== null) g.tx = LANES[q.pick];
    const mv = clamp(g.tx, -0.86, 0.86) - g.x, st = 3.4 * dt; g.x += Math.abs(mv) < st ? mv : Math.sign(mv) * st;

    if (g.state === 'run' && !q) { g.next -= dt; if (g.next <= 0 && g.i < g.plan.length) { const k = g.plan[g.i]; if (k !== 'boss' || !g.mons.length) { spawn(g, k); g.i++; } } }

    // 눈뭉치 던지기
    g.cd -= dt;
    if (g.cd <= 0) {
      g.cd = 0.2; const c = Math.min(6, g.n), w = Math.min(0.24, 0.045 * g.n), d = g.n * power(g) * 0.2 / c;
      for (let i = 0; i < c; i++) toss(g, g.arm, g.x + (c > 1 ? (i / (c - 1) - 0.5) * 2 * w : 0), 2, d);
      for (let i = 1; i <= g.tri; i++) for (const d of [-1, 1]) toss(g, g.arm, g.x + d * (0.2 + 0.16 * i), 2, g.n * power(g) * 0.02);
      g.fx.push({ t: 'shot' });
    }
    if (g.robot > 0 && (g.rcd -= dt) <= 0) { g.rcd = 0.5; const m = g.mons.filter((m) => m.z > 4 && m.z < 70).sort((a, b) => a.z - b.z)[0]; if (m || g.boss) toss(g, 'fire', m ? m.x : g.boss.x, 4, g.robot * 2 * power(g)); }
    if (g.pet === 'penguin' && (g.pcd -= dt) <= 0) { g.pcd = 2; toss(g, 'ice', g.x + 0.15, 2, 4 * power(g)); }
    if (g.stage > 1 && (g.hero.fire -= dt) <= 0) { g.hero.fire = 2.6; toss(g, 'fire', g.x + 0.3, 2, 5 * power(g)); }
    if (g.stage > 2 && (g.hero.ice -= dt) <= 0) { g.hero.ice = 3.1; for (const o of [-0.1, 0, 0.1]) toss(g, 'ice', g.x - 0.3 + o, 2, 3 * power(g)); }

    // 앞에 있는 것들 움직이기
    for (const m of g.mons) {
      const K = MONS[m.k]; m.slow -= dt; m.hurt -= dt;
      m.z -= (SPEED * (m.k === 'gold' ? 0.4 : 0.55) * rush + K.v * (m.slow > 0 ? 0.35 : 1)) * (g.frost > 0 && m.k !== 'gold' ? 0.5 : 1) * dt;
      if (m.k !== 'gold' && m.z < 45) m.x += clamp(g.x - m.x, -0.16 * dt, 0.16 * dt);
      if (m.k === 'gold') m.x = Math.sin(g.time * 1.7) * 0.6;
      if (g.dash > 0 && m.z < 5 && m.z > -1 && Math.abs(m.x - g.x) < 0.6) { hurtMon(g, m, 999); continue; }
      if (m.z < 1.5 && !m.done) { m.done = true; if (K.hit && Math.abs(m.x - g.x) < 0.5) lose(g, K.hit); }
    }
    for (const o of g.items.slice()) {
      o.z -= go; if (o.hurt > 0) o.hurt -= dt;
      if (o.t === 'gift' && g.magnet && o.z < 30) o.x += clamp(g.x - o.x, -1.6 * dt, 1.6 * dt);
      if (o.t === 'gift' && o.z < 2 && !o.done) { if (Math.abs(o.x - g.x) < 0.3) { o.done = true; join(g, 1); g.gems++; g.fx.push({ t: 'say', x: o.x, z: 1, s: '+1', c: 'good' }); g.fx.push({ t: 'gift' }); } }
      if (o.t === 'block' && o.z < 2 && !o.done) { o.done = true; if (Math.abs(o.x - g.x) < 0.42) { g.fx.push({ t: 'pop', x: o.x, z: 2, k: 'ice' }); lose(g, 1); } }
      if (o.t === 'gate' && o.z < 1 && o.pick !== null) settle(g, o);
    }

    // 날아가는 것들
    const ice = g.items.find((o) => o.kind === 'wall');
    for (const s of g.shots) {
      if (ice && s.z < ice.z && s.z + 72 * dt >= ice.z) { s.done = true; if (Math.random() < 0.4) g.fx.push({ t: 'puff', k: s.k, x: s.x, z: ice.z - 0.5, up: R(0.15, 0.5) }); continue; }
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
      if (!curGate(g) && !b.warn && b.duels < 2 && b.hp < b.max * [0.78, 0.42][b.duels]) { b.duels++; g.fx.push({ t: 'needGate', kind: 'duel' }); return; }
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
  function bot(g, right = 0.9, write = right) {
    const q = curGate(g);
    if (q) { if (q.pick === null && g.state === 'wait') { q.think = (q.think || 0) + 1; if (q.think > 1) { if (q.opts) pick(g, Math.random() < right ? q.ans : (q.ans + 1) % q.opts.length); else reply(g, Math.random() < write); } } return; }
    if (g.boss && g.boss.warn) { const l = LANES.map((_, i) => i).filter((i) => !g.boss.warn.lanes.includes(i)); g.tx = LANES[l.sort((a, b) => Math.abs(LANES[a] - g.x) - Math.abs(LANES[b] - g.x))[0]]; return; }
    const see = [...g.mons.filter((m) => m.z > 3 && m.z < 70), ...g.items.filter((o) => (o.t === 'gift' && o.z < 25) || (o.t === 'block' && o.z > 8))].sort((a, b) => a.z - b.z)[0];
    g.tx = see ? see.x : g.boss ? g.boss.x : 0;
  }
  root.Core = { FAR, LANES, STOP, MONS, ARMS, ITEMS, PETS, newGame, update, gate, near, fast, pick, reply, offer, take, king, curGate, special, score, stars, bot };
})(globalThis);
