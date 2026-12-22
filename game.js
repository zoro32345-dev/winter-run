// 화면과 조작, 저장, 문제 풀이를 잇는 파일
(function () {
  const $ = (id) => document.getElementById(id), KEY = 'winter-run-1';
  const fresh = () => ({ grade: 3, units: null, night: 1, stars: 0, up: {}, lv: {}, gifts: 0, log: [], sound: true, me: null, pending: null, g: null });
  let S = fresh();
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장을 못 읽으면 새로 시작 */ }
  let g = null, back = null, quiz = null, free = null, demo = false, modal = false, time = 0, last = 0, saveT = 0, bannerT = 0, botT = 0, endT = 0, hudKey = '', gateId = 0, dragging = false;
  const keys = {};

  function save() {
    if (demo) return; // 시범은 내 기록을 건드리지 않는다
    if (g && g.state !== 'win' && g.state !== 'lose') S.g = { ...g, fx: [], shots: [] };
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간을 막아 둔 기기 */ }
  }
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // ---------- 소리 ----------
  let ac = null, shotAt = 0;
  function beep(list, type = 'triangle', vol = 0.12) {
    if (!S.sound) return;
    try {
      ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume();
      list.forEach(([f, at, len]) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); });
    } catch (e) { /* 소리를 못 내는 기기 */ }
  }
  const snd = {
    tap: () => beep([[520, 0, .07]]), good: () => beep([[660, 0, .12], [880, .1, .2]]), bad: () => beep([[260, 0, .2], [220, .14, .25]]),
    build: () => beep([[330, 0, .08], [440, .07, .12]]), shot: () => { if (time - shotAt > .16) { shotAt = time; beep([[300 + Math.random() * 60, 0, .05]], 'sine', .04); } },
    boom: () => beep([[120, 0, .2]], 'square', .04), event: () => beep([[523, 0, .1], [659, .1, .1], [784, .2, .25]]), warn: () => beep([[196, 0, .12], [196, .2, .12]], 'square', .05), hit: () => beep([[140, 0, .3]], 'sawtooth', .08),
    win: () => beep([[523, 0, .15], [659, .14, .15], [784, .28, .15], [1047, .42, .5]]),
  };

  // 징글벨(1857년에 나온, 누구나 쓸 수 있는 노래)을 작은 종소리로 들려준다.
  const TUNE = [[659, 1], [659, 1], [659, 2], [659, 1], [659, 1], [659, 2], [659, 1], [784, 1], [523, 1.5], [587, .5], [659, 4], [698, 1], [698, 1], [698, 1.5], [698, .5], [698, 1], [659, 1], [659, 1], [659, .5], [659, .5], [659, 1], [587, 1], [587, 1], [659, 1], [587, 2], [784, 2]];
  let noteI = 0, noteT = 0;
  function carol(dt) { if (!S.sound || !ac || ac.state !== 'running' || modal) return; if ((noteT -= dt) > 0) return; const [f, l] = TUNE[noteI++ % TUNE.length]; beep([[f * 2, 0, .5], [f * 4, 0, .22]], 'sine', .022); noteT = l * .23; }

  // ---------- 공통 ----------
  const math = (s) => String(s).replace(/\{(?:(\d+) )?([\d□]+)\/(\d+)\}/g, (_, w, n, d) => `${w || ''}<span class="frac"><span>${n}</span><span>${d}</span></span>`);
  const fmt = (a) => (typeof a === 'number' ? a.toLocaleString('ko-KR', { maximumFractionDigits: 4 }) : a);
  const esc = (s) => String(s).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
  let vw = 0, vh = 0, sharp = 1, slow = 0;
  function fit() { const w = innerWidth, h = innerHeight; if (!w || !h || (w === vw && h === vh)) return; vw = w; vh = h; View.size(w, h, sharp * Math.min(w * h > 9e5 ? 1.25 : 2, devicePixelRatio || 1)); }
  addEventListener('resize', fit); new ResizeObserver(fit).observe(document.documentElement); fit();
  function open(html) { modal = true; dragging = false; $('modal').innerHTML = html; $('veil').hidden = false; $('modal').scrollTop = 0; $('modal').focus({ preventScroll: true }); }
  function close() { modal = false; quiz = null; $('veil').hidden = true; }
  const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { snd.tap(); f(); }; };
  function banner(t, sec = 3.5) { if (!(g && Core.curGate(g))) $('ask').hidden = true; $('banner').textContent = t; $('banner').hidden = false; bannerT = sec; }
  const wrongTable = (w) => `<p>다시 볼 문제</p><table>${w.slice(-8).map((x) => `<tr><td>${math(x.q)}</td><td>${math(fmt(x.answer))}</td></tr>`).join('')}</table>`;

  // ---------- 들어가는 장면: 부대가 저절로 달리는 눈길 ----------
  const gradeUnits = () => Units.list.filter((u) => u.grade === S.grade);
  function pickDefault() { const m = new Date().getMonth() + 1, sem = m >= 3 && m <= 8 ? 1 : 2; S.units = gradeUnits().filter((u) => u.sem === sem).map((u) => u.id); }
  function scene() { back = Core.newGame(5, {}, S.units); back.n = 14; back.title = true; back.plan = ['horde', 'bear', 'wolf', 'santa', 'horde', 'gold', 'aurora']; back.next = 0; }
  function showTitle() {
    save(); g = null; demo = false; free = null; close(); View.reset(); $('demo').hidden = true;
    if (!S.units || !S.units.some((id) => gradeUnits().some((u) => u.id === id))) pickDefault();
    ['hud', 'b-special', 'banner', 'ask', 'doors'].forEach((i) => { $(i).hidden = true; }); $('title').hidden = false; View.place(true); scene();
    const u = S.units.map(Units.byId).filter(Boolean);
    $('b-unit').innerHTML = `<span>${S.grade}학년</span><span>${u[0].name}${u.length > 1 ? ` 외 ${u.length - 1}개` : ''}</span><span>바꾸기</span>`;
    $('b-play').textContent = S.g ? `${S.g.stage}판 이어서 하기` : `${S.night}판 출발!`;
    $('b-shop').textContent = `상점 (별 ${S.stars})`; $('t-gifts').textContent = S.gifts ? `지금까지 되찾은 선물 ${fmt(S.gifts)}개` : '눈보라 대왕이 크리스마스 선물을 훔쳐 갔어요!';
  }
  function setup() {
    open(`<h2>무엇을 연습할까요?</h2><div class="grades" role="group" aria-label="학년">${[1, 2, 3, 4, 5, 6].map((n) => `<button data-g="${n}" class="${n === S.grade ? 'on' : ''}" aria-pressed="${n === S.grade}">${n}학년</button>`).join('')}</div>`
      + [1, 2].map((s) => `<h3>${s}학기 <button class="small" data-all="${s}">${s}학기만 모두</button></h3><div class="list">${gradeUnits().filter((u) => u.sem === s).map((u) => `<button data-u="${u.id}" class="${S.units.includes(u.id) ? 'on' : ''}" aria-pressed="${S.units.includes(u.id)}">${u.name} <small>${level(u.id)}단계</small></button>`).join('')}</div>`).join('') + '<div class="row end"><button class="main" id="u-ok">다 골랐어요</button></div>');
    const each = (a, f) => document.querySelectorAll(`#modal [${a}]`).forEach((b) => { b.onclick = () => { snd.tap(); f(b); save(); setup(); }; });
    each('data-g', (b) => { S.grade = +b.dataset.g; pickDefault(); });
    each('data-u', (b) => { const id = b.dataset.u; if (!S.units.includes(id)) S.units.push(id); else if (S.units.length > 1) S.units = S.units.filter((x) => x !== id); });
    each('data-all', (b) => { S.units = gradeUnits().filter((u) => u.sem === +b.dataset.all).map((u) => u.id); });
    on('u-ok', showTitle);
  }
  function more() {
    open(`<h2>더 보기</h2><div class="shop"><button id="m-demo"><span>시범 보기</span><small>게임이 스스로 한 판을 해 보여요</small></button><button id="m-free"><span>무한 풀기</span><small>괴물 없이 문제만 계속 풀어요</small></button><button id="m-snd"><span>소리 ${S.sound ? '끄기' : '켜기'}</span><small>종소리와 효과음</small></button><button id="m-reset"><span>처음부터</span><small>이 기기의 기록을 지워요</small></button></div><button id="m-x">닫기</button>`);
    on('m-demo', () => { demo = true; play(null); }); on('m-free', freeStart); on('m-snd', () => { S.sound = !S.sound; save(); more(); }); on('m-x', showTitle);
    on('m-reset', () => { open('<h2>처음부터 다시 할까요?</h2><p>이 기기에 저장된 판, 별, 상점 물건, 기록이 모두 지워지고 되돌릴 수 없어요.</p><div class="row"><button id="m-no">그대로 두기</button><button id="m-yes">모두 지우기</button></div>'); on('m-no', showTitle); on('m-yes', () => { const o = S; S = fresh(); S.sound = o.sound; g = null; showTitle(); }); });
  }
  on('b-play', () => play(S.g)); on('b-unit', setup); on('b-shop', () => shop(showTitle)); on('b-rank', () => ranks('mine')); on('b-more', more);
  on('b-quit', showTitle); on('d-end', showTitle);

  function play(saved) {
    $('title').hidden = true; back = null; close(); View.place(false); View.reset(); hudKey = ''; gateId = 0; endT = 0; botT = 0;
    g = saved ? { ...saved, units: S.units.slice(), fx: [], shots: [] } : Core.newGame(demo ? 3 : S.night, demo ? {} : { ...S.up }, S.units.slice());
    $('hud').hidden = false; $('banner').hidden = true; $('demo').hidden = !demo; save();
    if (demo) banner('시범이에요. 부대가 스스로 달려요.', 5); else if (g.stage === 1 && !g.time) banner('손가락으로 좌우로 움직여요. 눈뭉치는 저절로 던져요.', 6); else banner(`${g.stage}판 출발!`);
  }

  // ---------- 움직이기 ----------
  const steer = (e) => { if (g && !demo && !modal) g.tx = Math.max(-.86, Math.min(.86, View.toX(e.clientX))); };
  View.cv.addEventListener('pointerdown', (e) => { dragging = true; try { View.cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 된다 */ } steer(e); });
  View.cv.addEventListener('pointermove', (e) => { if (dragging || e.pointerType === 'mouse') steer(e); });
  ['pointerup', 'pointercancel'].forEach((t) => View.cv.addEventListener(t, () => { dragging = false; }));

  // ---------- 길을 막은 답 문 ----------
  function choose(i) { if (!g || modal || demo) return; if (Core.pick(g, i)) { snd.tap(); paintDoors(); } }
  function paintDoors() { const q = Core.curGate(g); if (q) $('doors').querySelectorAll('button').forEach((b, i) => { b.classList.toggle('pick', q.pick === i); b.classList.toggle('dim', q.pick !== null && q.pick !== i); }); }
  function doors() {
    const q = g && Core.curGate(g), box = $('doors');
    if (!q) { if (gateId) { gateId = 0; box.hidden = true; } return; }
    if (gateId !== q.id) {
      gateId = q.id; $('ask').className = ''; $('ask').innerHTML = `<div class="q">${math(q.p.q)}</div><small>${tag(q.p)}맞는 답 문을 골라요. 천천히 풀어도 돼요.</small>`; $('ask').hidden = false; $('banner').hidden = true;
      box.innerHTML = q.opts.map((v, i) => `<button data-d="${i}">${math(fmt(v))}</button>`).join(''); box.hidden = false; box.querySelectorAll('button').forEach((b) => { b.onclick = () => choose(+b.dataset.d); }); paintDoors();
    }
    box.querySelectorAll('button').forEach((b, i) => { const p = View.at(Core.LANES[i], q.z), k = p.s / 120, w = 120 * .6; b.style.width = w + 'px'; b.style.height = '92px'; b.style.transform = `translate(${p.x - w / 2}px,${p.y - 92}px) scale(${k})`; b.style.opacity = q.z < 3 ? Math.max(0, (q.z + 1) / 4) : 1; });
  }
  const tag = (p) => (p.u ? `${Units.byId(p.u).name} ${p.lv}단계. ` : '');
  let askT = 0;
  function gateResult(f) {
    const up = learn(f.p, f.ok); if (up && f.ok) snd.win();
    $('ask').className = f.ok ? 'good' : 'bad'; $('ask').innerHTML = f.ok ? `<div class="q">정답이에요!</div><small>대원이 ${f.v}명 늘었어요${g.run > 2 ? `. ${g.run}개 이어서 맞히는 중!` : ''}</small>${up ? `<div class="lvup">${up}</div>` : ''}` : `<div class="q">${math(f.p.q)}</div><small>아쉬워요. 정답은 <b>${math(fmt(f.p.answer))}</b></small>`;
    askT = f.ok ? (up ? 3 : 1.6) : 4.5; f.ok ? snd.good() : snd.bad(); save();
  }

  // ---------- 문제 창(필살기, 무한 풀기) ----------
  const book = () => (quiz && quiz.type === 'free' ? free : g);
  function freeStart() { free = { units: S.units.slice(), redo: [], wrong: [], right: 0, total: 0, run: 0, best: 0 }; ask({ type: 'free' }); }
  function freeEnd() {
    const f = free; free = null; close(); if (!f || !f.total) { showTitle(); return; }
    save(); snd.win();
    open(`<h2>${f.total}문제를 풀었어요!</h2><table><tr><th>맞힌 문제</th><th>가장 길게 이어 맞힌 수</th><th>받은 별</th></tr><tr><td>${f.right}개</td><td>${f.best}개</td><td>${f.right}개</td></tr></table>${f.wrong.length ? wrongTable(f.wrong) : '<p>틀린 문제가 하나도 없어요!</p>'}<div class="row end"><button class="main" id="f-go">더 풀기</button><button id="f-home">처음 화면</button></div>`);
    on('f-go', freeStart); on('f-home', showTitle);
  }
  // 문제 단계: 두 번 이어서 맞히면 한 단계 오르고, 두 번 이어서 틀리면 한 단계 내려간다.
  const level = (id) => (S.lv[id] || { n: 1 }).n;
  function learn(p, ok) {
    if (demo || !p.u) return ''; const z = S.lv[p.u] || (S.lv[p.u] = { n: 1, up: 0, down: 0 }), name = Units.byId(p.u).name;
    if (ok) { z.down = 0; if (p.lv >= z.n && ++z.up >= 2 && z.n < Units.TOP) { z.up = 0; z.n++; return `${name} ${z.n}단계로 올라갔어요!`; } }
    else { z.up = 0; if (++z.down >= 2 && z.n > 1) { z.down = 0; z.n--; return `${name} ${z.n}단계로 다시 다져 봐요.`; } }
    return '';
  }
  function nextProblem(b, wait, prev) {
    if (b.redo.length > wait && Math.random() < .5) return b.redo.shift(); // 틀린 문제를 조금 뒤에 다시 만난다
    const pool = b.units.filter(Units.byId); let p, n = 0;
    do { const id = pool[Math.floor(Math.random() * pool.length)] || Units.list[0].id; p = Units.make(id, demo ? 3 : level(id)); } while ((prev === p.q || b.lastQ === p.q) && n++ < 9);
    b.lastQ = p.q; return p;
  }
  function ask(ctx) { quiz = { ...ctx, prev: '' }; showProblem(); }
  function showProblem() {
    const z = quiz, p = z.p = nextProblem(book(), z.type === 'free' ? 2 : 0, z.prev); z.prev = p.q; z.typed = ''; z.done = false;
    const bar = z.type === 'free' ? `<div class="free"><span>${free.total}문제 중 ${free.right}개 맞힘${free.run > 1 ? `, ${free.run}개 이어서 맞히는 중` : ''}</span><button class="small" id="f-end">그만 풀기</button></div>` : '<p class="note">게임은 멈춰 있어요. 맞히면 왕눈덩이를 대장에게 던져요!</p>';
    const right = p.kind === 'num' ? '<div class="pad">' + [7, 8, 9, 4, 5, 6, 1, 2, 3, '.', 0, '지우기'].map((k) => `<button data-k="${k}">${k}</button>`).join('') + '<button class="main" data-k="확인">확인</button></div>'
      : '<div class="choices">' + p.choices.map((x, i) => `<button data-c="${i}">${math(x)}</button>`).join('') + '</div>';
    open(`<h2>${z.type === 'free' ? '무한 풀기' : '왕눈덩이 던지기'}</h2><p class="note">${tag(p)}</p>${bar}<div class="quiz"><div><div class="q">${math(p.q)}</div>${p.kind === 'num' ? '<div class="ans" id="q-ans" aria-live="polite"></div>' : ''}<div class="fb" id="q-fb" role="status"></div></div>${right}</div>`);
    on('f-end', freeEnd);
    document.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { if (!demo) key(b.dataset.k); }; });
    document.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { if (!demo) answer(p.choices[+b.dataset.c], b); }; });
  }
  function key(k) {
    const z = quiz; if (!z || z.done || z.p.kind !== 'num') return;
    if (k === '확인') { if (z.typed && z.typed !== '.') answer(+z.typed); return; }
    if (k === '지우기') z.typed = z.typed.slice(0, -1);
    else if (k === '.') { if (!z.typed.includes('.')) z.typed = (z.typed || '0') + '.'; } else if (z.typed.length < 8) z.typed = (z.typed === '0' ? '' : z.typed) + k;
    snd.tap(); $('q-ans').textContent = z.typed;
  }
  addEventListener('keydown', (e) => {
    if (demo || e.ctrlKey || e.metaKey) return;
    if (quiz && !quiz.done) {
      if (quiz.p.kind === 'num') { const k = /^[0-9.]$/.test(e.key) ? e.key : { Backspace: '지우기', Enter: '확인' }[e.key]; if (k) { e.preventDefault(); key(k); } }
      else if (/^[1-4]$/.test(e.key)) { const b = document.querySelectorAll('[data-c]')[+e.key - 1]; if (b) b.click(); }
    } else if (g && !modal) { if (/^Arrow(Left|Right)$/.test(e.key)) { keys[e.key] = true; e.preventDefault(); } else if (/^[1-3]$/.test(e.key)) choose(+e.key - 1); else if (e.key === ' ') { e.preventDefault(); special(); } }
  });
  addEventListener('keyup', (e) => { delete keys[e.key]; });
  function answer(v, btn) {
    const z = quiz; if (!z || z.done) return; z.done = true;
    const b = book(), p = z.p, ok = p.kind === 'num' ? Math.abs(v - p.answer) < 1e-9 : v === p.answer;
    if (z.type === 'free') { b.total++; if (ok) { b.right++; b.run++; b.best = Math.max(b.best, b.run); S.stars++; } else { b.run = 0; b.redo.push(p); if (!b.wrong.some((w) => w.q === p.q)) b.wrong.push({ q: p.q, answer: p.answer }); } } else Core.note(g, p, ok);
    const up = learn(p, ok); if (ok) snd.good(); else snd.bad();
    if (btn) { btn.classList.add(ok ? 'right' : 'miss'); if (!ok) document.querySelectorAll('[data-c]')[p.choices.indexOf(p.answer)].classList.add('right'); }
    const fb = $('q-fb'); fb.className = 'fb ' + (ok ? 'good' : 'bad');
    const go = () => { if (quiz !== z) return; if (z.type === 'free') { showProblem(); return; } close(); Core.special(g, ok); snd.boom(); banner(ok ? '왕눈덩이 명중!' : '조금 빗나갔어요. 다음에는 맞힐 수 있어요!'); };
    if (ok) { fb.textContent = '정답이에요! ' + up; setTimeout(go, up ? 1900 : 750); }
    else { fb.innerHTML = `<span>아쉬워요. 정답은 ${math(fmt(p.answer))}</span><button id="q-next">알겠어요</button>`; $('q-next').onclick = go; setTimeout(() => $('q-next') && $('q-next').focus(), 250); }
    save();
  }
  function special() { if (g && !modal && g.boss && g.state === 'boss' && g.charge >= 100) ask({ type: 'special' }); }
  on('b-special', () => { if (!demo) special(); });

  // ---------- 시범 ----------
  function demoStep() {
    if (quiz) {
      if (quiz.done) return; const p = quiz.p;
      if (p.kind === 'num') { const w = String(p.answer); if (quiz.typed.length < w.length) key(w[quiz.typed.length]); else key('확인'); } else { const i = p.choices.indexOf(p.answer); answer(p.answer, document.querySelectorAll('[data-c]')[i]); }
      return;
    }
    if (modal) return; const q = Core.curGate(g);
    if (q && q.pick === null) { if (g.state === 'wait' && (q.think = (q.think || 0) + 1) > 6) { Core.pick(g, q.ans); paintDoors(); } return; }
    Core.bot(g, 1); if (g.charge >= 100) special();
  }

  // ---------- 한 판이 끝나면 ----------
  function result() {
    const r = g, win = r.state === 'win', score = Core.score(r), star = Core.stars(r), was = demo, gifts = win ? 10 + r.gems : r.gems; g = null; demo = false;
    ['b-special', 'banner', 'ask', 'doors', 'demo'].forEach((i) => { $(i).hidden = true; }); scene();
    if (!was) {
      S.g = null; S.stars += star; S.gifts += gifts; if (win) S.night = r.stage + 1;
      S.log.push({ score, night: r.stage, right: r.right, total: r.total, grade: S.grade, day: new Date().toLocaleDateString('ko-KR') }); S.log.sort((a, b) => b.score - a.score); S.log = S.log.slice(0, 10);
      if (S.me && (!S.pending || S.pending.score < score)) S.pending = { code: S.me.code, no: S.me.no, score, night: r.stage, right: r.right };
      save(); flush();
    }
    if (win) snd.win(); else snd.bad();
    const hero = win && !was && r.stage === 1 ? '다음 판부터 등불 소녀 하늬가 함께 달려요!' : win && !was && r.stage === 2 ? '다음 판부터 얼음 마법사 서리가 함께 달려요!' : win ? '메리 크리스마스! 길은 계속 이어져요.' : '모은 별은 그대로 남아요. 상점에서 힘을 키워 다시 도전해요.';
    open(`${win ? '<img class="santa" src="images/santa.png" alt="">' : ''}<h2>${was ? '시범이 끝났어요' : win ? `선물 ${gifts}개를 되찾았어요!` : '부대가 눈에 파묻혔어요'}</h2><p>${was ? '이제 직접 달려 볼까요?' : hero}</p><table><tr><th>점수</th><th>맞힌 문제</th><th>남은 대원</th><th>받은 별</th></tr><tr><td>${fmt(score)}점</td><td>${r.total}문제 중 ${r.right}개</td><td>${r.n}명</td><td>${was ? 0 : star}개</td></tr></table>`
      + (r.wrong.length ? wrongTable(r.wrong) : r.total ? '<p>틀린 문제가 하나도 없어요!</p>' : '') + `<div class="row end"><button class="main" id="r-go">${was ? '직접 해 보기' : win ? '다음 판으로' : '다시 도전'}</button>${was ? '' : '<button id="r-shop">상점</button><button id="r-rank">순위</button>'}<button id="r-home">처음 화면</button></div>`);
    $('hud').hidden = true; on('r-go', () => play(was ? S.g : null)); on('r-shop', () => shop(showTitle)); on('r-rank', () => ranks('mine')); on('r-home', showTitle);
  }

  // ---------- 상점 ----------
  const GOODS = { men: ['대원 모으기', '대원 2명과 더 시작해요', 30], power: ['따끈한 코코아', '눈뭉치가 더 세져요', 40], charge: ['썰매 방울', '왕눈덩이가 더 빨리 커져요', 30], shield: ['눈꽃 방패', '한 판에 한 번씩 더 막아요', 50] };
  function shop(done) {
    open(`<h2>상점</h2><p>가진 별 ${S.stars}개. 문제를 맞히고 판을 깨면 별을 받아요. 산 물건은 다음 판부터 쓸 수 있어요.</p><div class="shop">${Object.entries(GOODS).map(([k, [n, d, c]]) => { const lv = S.up[k] || 0, cost = c * (lv + 1); return `<button data-s="${k}" ${lv >= 5 || S.stars < cost ? 'disabled' : ''}><span>${n} ${lv}/5</span><small>${d}</small><span>${lv >= 5 ? '다 갖췄어요' : `별 ${cost}개`}</span></button>`; }).join('')}</div><button id="s-x">닫기</button>`);
    document.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const k = b.dataset.s, lv = S.up[k] || 0; S.stars -= GOODS[k][2] * (lv + 1); S.up[k] = lv + 1; snd.build(); save(); shop(done); }; });
    on('s-x', done);
  }

  // ---------- 순위 ----------
  async function flush() { if (!Rank.on() || !S.pending) return; const p = S.pending; try { await Rank.send(p); if (S.pending === p) { S.pending = null; save(); } } catch (e) { /* 인터넷이 끊기면 다음에 다시 보낸다 */ } }
  let rankReq = 0;
  async function ranks(tab, grade = S.grade) {
    const id = ++rankReq, tabs = { mine: '이 기기 기록', class: '전국 학급', person: '전국 개인' };
    const top = `<h2>순위</h2><div class="row" style="margin-bottom:12px">${Object.entries(tabs).map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>`;
    const paint = (body) => { if (id !== rankReq) return; open(top + body + '<div class="row" style="margin-top:16px"><button id="k-x">닫기</button></div>'); document.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { snd.tap(); ranks(b.dataset.t, grade); }; }); on('k-x', () => { rankReq++; showTitle(); }); on('k-join', join); document.querySelectorAll('[data-gr]').forEach((b) => { b.onclick = () => ranks(tab, +b.dataset.gr); }); };
    if (tab === 'mine') { paint(S.log.length ? `<table><tr><th>순위</th><th>판</th><th>맞힌 문제</th><th>날짜</th><th>점수</th></tr>${S.log.map((l, i) => `<tr><td>${i + 1}위</td><td>${l.night}판</td><td>${l.right}개</td><td>${esc(l.day)}</td><td>${fmt(l.score)}점</td></tr>`).join('')}</table>` : '<p>아직 기록이 없어요. 한 판을 마치면 여기에 남아요.</p>'); return; }
    if (!Rank.on()) { paint('<p>전국 순위는 아직 연결하지 않았어요. 연결하면 전국 학급과 친구들의 기록이 여기에 나와요.</p>'); return; }
    const grades = `<div class="row" style="margin-bottom:8px">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button class="small ${n === grade ? 'on' : ''}" data-gr="${n}">${n ? n + '학년' : '전체'}</button>`).join('')}</div>`;
    const me = `<p>${S.me ? `${esc(S.me.name)} ${S.me.no}번으로 참여하고 있어요.` : '선생님이 알려 준 학급 코드를 넣으면 순위에 참여해요.'} <button class="small" id="k-join">${S.me ? '바꾸기' : '학급 코드 넣기'}</button></p>`;
    paint(grades + me + '<p>불러오는 중이에요.</p>');
    try {
      await flush(); const rows = await Rank.list(tab, grade);
      paint(grades + me + (rows.length ? `<table><tr><th>순위</th><th>${tab === 'class' ? '학급' : '이름'}</th><th>${tab === 'class' ? '참여' : '판'}</th><th>${tab === 'class' ? '평균 점수' : '최고 점수'}</th></tr>${rows.map((r, i) => `<tr class="${S.me && r.class_name === S.me.name && (tab === 'class' || r.no === S.me.no) ? 'me' : ''}"><td>${i + 1}위</td><td>${esc(r.class_name)}${tab === 'class' ? '' : ` ${+r.no}번`}</td><td>${tab === 'class' ? `${+r.members}명` : `${+r.night}판`}</td><td>${fmt(+r.score)}점</td></tr>`).join('')}</table>` : '<p>아직 기록이 없어요. 첫 번째가 되어 보세요!</p>'));
    } catch (e) { paint(grades + me + '<p>순위를 불러오지 못했어요. 인터넷을 확인하고 잠시 뒤에 다시 열어 주세요.</p>'); }
  }
  function join() {
    open(`<h2>학급 코드 넣기</h2><p>이름은 쓰지 않아요. 순위에는 학급 별명과 번호만 보여요.</p><div class="row" style="align-items:end"><label>학급 코드<input id="j-code" maxlength="6" autocomplete="off" autocapitalize="characters"></label><label>내 번호<input id="j-no" type="number" min="1" max="40"></label><button class="main" id="j-ok">참여하기</button><button id="j-x">닫기</button></div><div class="fb bad" id="j-fb" role="status"></div>`);
    on('j-x', () => ranks('class')); on('j-ok', async () => {
      const code = $('j-code').value.trim().toUpperCase(), no = +$('j-no').value;
      if (!/^[A-Z0-9]{6}$/.test(code)) { $('j-fb').textContent = '학급 코드는 여섯 글자예요.'; return; }
      if (!Number.isInteger(no) || no < 1 || no > 40) { $('j-fb').textContent = '번호는 1부터 40까지 넣어 주세요.'; return; }
      $('j-ok').disabled = true;
      try { const r = await Rank.find(code); if (!r.length) { $('j-fb').textContent = '없는 학급 코드예요. 다시 확인해 주세요.'; $('j-ok').disabled = false; return; } S.me = { code, no, name: r[0].class_name }; S.pending = null; save(); ranks('class'); }
      catch (e) { if ($('j-fb')) { $('j-fb').textContent = '연결하지 못했어요. 인터넷을 확인해 주세요.'; $('j-ok').disabled = false; } }
    });
  }

  // ---------- 화면 갱신 ----------
  function hud() {
    const b = g.boss, k = [g.stage, g.n, g.arm, g.lv, g.score, g.i, Math.floor(g.charge), g.state, b && Math.ceil(b.hp / b.max * 200), g.shield].join(); if (k === hudKey) return; hudKey = k;
    $('h-stage').textContent = `${g.stage}판`; $('h-arm').textContent = `${Core.ARMS[g.arm].name} ${g.lv}단계`; $('h-score').textContent = fmt(Core.score(g));
    $('h-bar').className = b ? 'boss' : ''; $('h-fill').style.width = (b ? b.hp / b.max * 100 : g.i / g.plan.length * 100) + '%'; $('h-name').textContent = b ? `${b.name} ${fmt(Math.ceil(b.hp))}` : '대장까지';
    $('b-special').hidden = !(b && g.state === 'boss'); $('b-special').classList.toggle('ready', g.charge >= 100); $('b-special').firstElementChild.style.height = g.charge + '%';
  }
  const EVENT = { santa: '산타 할아버지가 선물을 떨어뜨렸어요! 달려가서 주워요.', gold: '보물 눈덩이다! 도망가기 전에 맞혀요.', aurora: '오로라가 떴어요! 부대가 두 배로 세져요.' };
  function effects(x, live) {
    for (const f of x.fx.splice(0)) {
      if (f.t === 'needGate') { if (live) { Core.gate(x, nextProblem(x, 0, '')); snd.event(); } continue; }
      View.fx(f, x); if (f.t === 'event' && f.k === 'santa') View.sled(); if (!live) continue;
      if (f.t === 'shot') snd.shot(); if (f.t === 'pop' && f.k !== 'ball') snd.boom(); if (f.t === 'hit' || f.t === 'slam') snd.hit(); if (f.t === 'arm' || f.t === 'gift') snd.build(); if (f.t === 'warn') { snd.warn(); if (x.stage < 3) banner('빨간 자리를 피해요!', 1.4); }
      if (f.t === 'event') { snd.event(); banner(EVENT[f.k]); } if (f.t === 'gate') gateResult(f); if (f.t === 'boss') { snd.event(); banner(`${x.boss.name}이 나타났어요! 선물을 되찾아요.`); }
    }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += dt; carol(dt);
    slow = slow * .97 + (dt > .032 && dt < .05 ? .03 : 0); if (slow > .7 && sharp > .5) { sharp -= .2; slow = 0; vw = 0; fit(); } // 느린 기기에서는 화질을 낮춰 부드럽게 한다
    if (bannerT > 0 && !modal && (bannerT -= dt) <= 0) $('banner').hidden = true;
    if (askT > 0 && !modal && (askT -= dt) <= 0 && !(g && Core.curGate(g))) $('ask').hidden = true;
    if (g) {
      if (demo && (botT += dt) > .3) { botT = 0; demoStep(); }
    }
    if (g) {
      if (!modal) { if (keys.ArrowLeft) g.tx = Math.max(-.86, g.tx - 2.6 * dt); if (keys.ArrowRight) g.tx = Math.min(.86, g.tx + 2.6 * dt); Core.update(g, dt); effects(g, true); }
      hud(); View.draw(g, modal ? 0 : dt, time); doors();
      if ((saveT += dt) > 3) { saveT = 0; save(); }
      if ((g.state === 'win' || g.state === 'lose') && (endT += dt) > 1.6) { endT = 0; result(); }
    } else if (back) {
      Core.update(back, dt); effects(back, false); if ((botT += dt) > .3) { botT = 0; Core.bot(back); } back.n = 14; back.score = 0; if (back.state !== 'aurora') back.state = 'run'; if (back.i >= back.plan.length) back.i = 0;
      View.draw(back, dt, time);
    }
    requestAnimationFrame(frame);
  }
  if (/^(localhost|127)/.test(location.hostname)) window.__test = { get g() { return g; }, get quiz() { return quiz; }, get S() { return S; }, get demo() { return demo; }, special, demoStep, step: (t) => { for (let i = 0; i < t * 60 && !modal && g && g.state !== 'win' && g.state !== 'lose'; i++) { Core.update(g, 1 / 60); effects(g, true); } } };
  showTitle(); requestAnimationFrame(frame);
})();
