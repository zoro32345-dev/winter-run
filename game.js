// 화면과 조작, 저장, 문제 풀이를 잇는 파일
(function () {
  const $ = (id) => document.getElementById(id), KEY = 'winter-run-1';
  const fresh = () => ({ grade: 3, units: null, night: 1, stars: 0, up: {}, lv: {}, gifts: 0, solved: 0, give: 0, pet: null, log: [], sound: true, me: null, made: [], sum: 0, top: 0, topNight: 0, pending: null, g: null });
  let S = fresh();
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장을 못 읽으면 새로 시작 */ }
  if (S.pending) { S.sum += S.pending.score; S.top = S.pending.score; S.topNight = S.pending.night; S.pending = null; } // 예전 판에서 못 보낸 점수
  let g = null, back = null, quiz = null, free = null, demo = false, modal = false, time = 0, last = 0, saveT = 0, bannerT = 0, botT = 0, endT = 0, hudKey = '', gateId = 0, dragging = false, T = null, chestT = 0, chest = null, newPet = '';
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
  let vw = 0, vh = 0, sharp = 1, slow = 0, lite = 0;
  // 느린 태블릿 배려: 세 단계로 화질, 빛, 장식, 적의 수를 줄인다. 한 번 정한 단계는 이 기기에 기억한다.
  function ease(v) { lite = v; sharp = [1, .75, .55, .45][v]; View.lite(Math.min(2, v)); Core.crowd([60, 44, 32, 26][v]); try { localStorage.setItem('winter-run-lite', v); } catch {} vw = 0; fit(); }
  function fit() { const w = innerWidth, h = innerHeight; if (!w || !h || (w === vw && h === vh)) return; vw = w; vh = h; View.size(w, h, Math.max(.6, sharp * Math.min(w * h > 9e5 ? 1.25 : 2, devicePixelRatio || 1))); }
  addEventListener('resize', fit); new ResizeObserver(fit).observe(document.documentElement); fit();
  function open(html) { modal = true; dragging = false; $('modal').innerHTML = html; $('veil').hidden = false; $('modal').scrollTop = 0; $('modal').focus({ preventScroll: true }); }
  function close() { modal = false; quiz = null; chest = null; if (T && !T.panel) T = null; $('veil').hidden = true; }
  const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { snd.tap(); f(); }; };
  function banner(t, sec = 3.5) { if (!(g && Core.curGate(g))) $('ask').hidden = true; $('banner').textContent = t; $('banner').hidden = false; bannerT = sec; }
  const wrongTable = (w) => `<p>다시 볼 문제</p><table>${w.slice(-8).map((x) => `<tr><td>${math(x.q)}</td><td>${math(fmt(x.answer))}</td></tr>`).join('')}</table>`;

  // ---------- 들어가는 장면: 부대가 저절로 달리는 눈길 ----------
  const gradeUnits = () => Units.list.filter((u) => u.grade === S.grade);
  function pickDefault() { const m = new Date().getMonth() + 1, sem = m >= 3 && m <= 8 ? 1 : 2; S.units = gradeUnits().filter((u) => u.sem === sem).map((u) => u.id); }
  function scene() { back = Core.newGame(5, {}, S.units, S.pet); back.n = 14; back.title = true; back.plan = ['horde', 'bear', 'wolf', 'santa', 'horde', 'gold', 'aurora']; back.next = 0; }
  function showTitle() {
    save(); g = null; demo = false; free = null; T = null; chestT = 0; close(); View.floor(0); View.reset(); $('demo').hidden = true;
    if (!S.units || !S.units.some((id) => gradeUnits().some((u) => u.id === id))) pickDefault();
    ['hud', 'b-special', 'banner', 'ask', 'doors', 'panel'].forEach((i) => { $(i).hidden = true; }); $('title').hidden = false; View.place(true); scene();
    const u = S.units.map(Units.byId).filter(Boolean);
    $('b-unit').innerHTML = `<span>${S.grade}학년</span><span>${u[0].name}${u.length > 1 ? ` 외 ${u.length - 1}개` : ''}</span><span>바꾸기</span>`;
    $('b-play').textContent = S.g ? `${S.g.stage}판 이어서 하기` : `${S.night}판 출발!`;
    $('b-shop').textContent = `상점 (별 ${S.stars})`; $('t-gifts').textContent = S.me ? `${S.me.name} ${who()}${S.gifts ? `, 되찾은 선물 ${fmt(S.gifts)}개` : ' 출동 준비 끝!'}` : S.gifts ? `지금까지 되찾은 선물 ${fmt(S.gifts)}개` : '눈보라 대왕이 크리스마스 선물을 훔쳐 갔어요!';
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
    on('m-reset', () => { open('<h2>처음부터 다시 할까요?</h2><p>이 기기에 저장된 판, 별, 상점 물건, 기록이 모두 지워지고 되돌릴 수 없어요. 우리 반 코드, 내 번호, 누적 점수는 그대로 남아요.</p><div class="row"><button id="m-no">그대로 두기</button><button id="m-yes">모두 지우기</button></div>'); on('m-no', showTitle); on('m-yes', () => { const o = S; S = fresh(); S.sound = o.sound; S.me = o.me; S.made = o.made; S.sum = o.sum; S.give = o.give; S.top = o.top; S.topNight = o.topNight; g = null; showTitle(); }); });
  }
  on('b-play', () => play(S.g)); on('b-unit', setup); on('b-shop', () => shop(showTitle)); on('b-pets', pets); on('b-class', klass); on('b-rank', () => ranks(S.me ? 'person' : 'mine')); on('b-more', more);
  on('b-quit', showTitle); on('d-end', showTitle);

  function play(saved) {
    $('title').hidden = true; back = null; close(); View.place(false); View.reset(); hudKey = ''; gateId = 0; endT = 0; botT = 0;
    T = null; chestT = 0; newPet = ''; $('panel').hidden = true; View.floor(0);
    g = saved ? { ...Core.newGame(saved.stage, saved.up, S.units.slice(), saved.pet), ...saved, units: S.units.slice(), fx: [], shots: [] } : Core.newGame(demo ? 3 : S.night, demo ? {} : { ...S.up }, S.units.slice(), demo ? 'penguin' : S.pet);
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
    if (!q) { if (gateId) { gateId = 0; box.hidden = true; hidePanel(); } return; }
    if (gateId !== q.id) {
      gateId = q.id; $('ask').className = ''; $('ask').innerHTML = `<div class="q">${math(q.p.q)}</div><small>${q.p.lv ? q.p.lv + '단계 문제. ' : ''}${HOW[q.kind || 'gate']}</small><div class="fast"><i></i><span>빨리 풀기 보너스</span></div>`; $('ask').classList.toggle('gold', !!q.gold); $('ask').classList.toggle('side', !q.opts); $('ask').hidden = false; $('banner').hidden = true;
      if (!q.opts) { box.hidden = true; showPanel(q); return; }
      box.innerHTML = q.opts.map((v, i) => `<button data-d="${i}">${math(fmt(v))}</button>`).join(''); box.hidden = false; box.querySelectorAll('button').forEach((b) => { b.onclick = () => choose(+b.dataset.d); }); paintDoors();
    }
    const f = $('ask').querySelector('.fast i'); if (f && q.pick === null) { f.style.width = Core.fast(q) * 100 + '%'; }
    if (!q.opts) return;
    box.querySelectorAll('button').forEach((b, i) => { const p = View.at(Core.LANES[i], q.z), k = p.s / 120, w = 120 * .6; b.style.width = w + 'px'; b.style.height = '92px'; b.style.transform = `translate(${p.x - w / 2}px,${p.y - 92}px) scale(${k})`; b.style.opacity = q.z < 3 ? Math.max(0, (q.z + 1) / 4) : 1; });
  }
  const tag = (p) => (p.u ? `${Units.byId(p.u).name} ${p.lv}단계. ` : '');
  const HOW = { gate: '맞는 답 문을 골라요.', wall: '답을 써서 얼음벽을 깨요!', duel: '대장의 큰 공격을 되받아쳐요!', king: '맞히면 왕눈덩이를 던져요!' };
  const speedOf = (p, typed) => (p.u ? 8 + Units.score(p) * 0.8 : 20) + (typed ? 5 : 0);
  let askT = 0;
  function gateResult(f) {
    const up = learn(f.p, f.ok), boss = f.kind === 'duel' || f.kind === 'king'; if (up && f.ok) snd.win(); $('ask').hidden = false;
    const what = { duel: '공격을 되받아쳤어요!', king: '왕눈덩이 명중!' }[f.kind] || `대원이 ${f.v}명 늘었어요.`;
    $('ask').className = f.ok ? 'good' : 'bad'; $('ask').innerHTML = f.ok ? `<div class="q">${f.gold ? '황금 문제 성공!' : '정답이에요!'} +${f.pts + f.extra}점</div><small>${what}${f.extra ? ` 빨리 풀어서 ${f.extra}점 더!` : ''}</small>${up ? `<div class="lvup">${up}</div>` : ''}${newPet ? `<div class="lvup">${newPet}</div>` : ''}` : `<div class="q">${math(f.p.q)}</div><small>아쉬워요. 정답은 <b>${math(fmt(f.p.answer))}</b></small>`;
    askT = f.ok ? (up || newPet ? 3 : 1.8) : 4.5; newPet = ''; f.ok ? snd.good() : snd.bad(); if (boss || f.kind === 'wall') snd.boom(); save();
  }

  // ---------- 답 쓰기: 얼음벽과 대장전의 숫자판, 무한 풀기가 함께 쓴다 ----------
  const isFrac = (p) => p.kind === 'choice' && !/다음 중/.test(p.q) && /^(\{(\d+ )?\d+\/\d+\}|\d+)$/.test(String(p.answer));
  const canWrite = (p) => p.kind === 'num' || isFrac(p);
  const value = (t) => { const m = /^\{(?:(\d+) )?(\d+)\/(\d+)\}$/.exec(String(t)); return m ? +(m[1] || 0) + m[2] / m[3] : +t; };
  // 기약분수, 대분수처럼 모양이 정해진 문제는 모양까지 같아야 하고, 나머지는 크기가 같으면 정답으로 본다.
  function same(p, v) {
    if (p.kind === 'num') return Math.abs(+v[0] - p.answer) < 1e-9;
    const [w, n, d] = v, t = n ? `{${w ? w + ' ' : ''}${n}/${d}}` : w; if (/기약분수|대분수로|가분수로|묶음 수로/.test(p.q)) return t === String(p.answer);
    return Math.abs(value(t) - value(p.answer)) < 1e-9;
  }
  function pad(p) {
    if (!canWrite(p)) return ['', '<div class="choices">' + p.choices.map((x, i) => `<button data-c="${i}">${math(x)}</button>`).join('') + '</div>'];
    const f = p.kind !== 'num';
    return [f ? '<div class="ans fr" aria-live="polite"><button data-v="0" aria-label="자연수 칸"></button><span class="frs"><button data-v="1" aria-label="분자 칸"></button><button data-v="2" aria-label="분모 칸"></button></span></div>' : '<div class="ans" aria-live="polite"></div>',
      '<div class="pad">' + [7, 8, 9, 4, 5, 6, 1, 2, 3, f ? '다음 칸' : '.', 0, '지우기'].map((k) => `<button data-k="${k}">${k}</button>`).join('') + '<button class="main" data-k="확인">확인</button></div>'];
  }
  function bind(root, p, send, panel) {
    T = { root, p, send, panel, v: p.kind === 'num' ? [''] : ['', '', ''], at: p.kind === 'num' ? 0 : 1, done: false }; paintAns();
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { if (!demo) key(b.dataset.k); }; });
    root.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { if (!demo && !T.done) { T.at = +b.dataset.v; paintAns(); } }; });
    root.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { if (!demo) picked(+b.dataset.c); }; });
  }
  function paintAns() { const a = T.root.querySelector('.ans'); if (!a) return; if (T.v.length === 1) a.textContent = T.v[0]; else a.querySelectorAll('[data-v]').forEach((b, i) => { b.textContent = T.v[i]; b.classList.toggle('on', i === T.at); }); }
  function picked(i) { if (!T || T.done) return; T.done = true; const p = T.p; T.send(p.choices[i] === p.answer, T.root.querySelectorAll('[data-c]')[i]); }
  function key(k) {
    if (!T || T.done || !canWrite(T.p)) return; const f = T.v.length > 1; let x = T.v[T.at];
    if (k === '확인') { const [w, n, d] = T.v; if (f ? !(n ? +d > 0 : w && !d) : !x || x === '.') { if (f) { T.at = n ? 2 : 1; paintAns(); } return; } T.done = true; T.send(same(T.p, T.v)); return; }
    if (k === '다음 칸') T.at = T.at === 1 ? 2 : T.at === 2 ? 0 : 1;
    else { if (k === '지우기') x = x.slice(0, -1); else if (k === '.') { if (!f && !x.includes('.')) x = (x || '0') + '.'; } else if (x.length < (f ? 4 : 8)) x = (x === '0' ? '' : x) + k; T.v[T.at] = x; }
    snd.tap(); paintAns();
  }
  function showPanel(q) {
    const el = $('panel'), [a, b] = pad(q.p); el.innerHTML = a + b; el.hidden = false; bind(el, q.p, (ok) => { hidePanel(); Core.reply(g, ok); }, true);
    View.floor(innerWidth > innerHeight ? 0 : el.offsetHeight + 8);
  }
  function hidePanel() { if ($('panel').hidden) return; $('panel').hidden = true; $('panel').innerHTML = ''; T = null; View.floor(0); }

  // ---------- 상자에서 아이템 고르기 ----------
  function openChest() {
    chest = Core.offer(g); snd.event(); const ids = Object.keys(Core.ITEMS);
    const html = `<img class="chest" src="images/chest.png" alt="" onerror="this.remove()"><h2>보물 상자가 열렸어요!</h2><p>하나를 골라요. 이번 판이 끝날 때까지 도와줘요.</p><div class="cards">${chest.map((k) => { const n = ids.indexOf(k); return `<button data-i="${k}"><i class="item" style="background-position:${n % 3 * 50}% ${Math.floor(n / 3) * 50}%"></i><span>${Core.ITEMS[k][0]}</span><small>${Core.ITEMS[k][1]}</small></button>`; }).join('')}</div>`;
    const keep = chest; open(html); chest = keep; const t0 = Date.now(); document.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { if (!demo && Date.now() - t0 > 350) takeItem(b.dataset.i); }; });
  }
  function takeItem(k) { if (!chest || !g) return; close(); Core.take(g, k); snd.build(); banner(`${Core.ITEMS[k][0]}! ${Core.ITEMS[k][1]}.`, 2.4); save(); }

  // ---------- 무한 풀기 ----------
  const FREE = 30; // 무한 풀기에서 한 문제를 맞히면 누적 점수에 더하는 점수
  function freeStart() { free = { units: S.units.slice(), redo: [], wrong: [], right: 0, total: 0, run: 0, best: 0 }; quiz = { prev: '' }; showProblem(); }
  function freeEnd() {
    const f = free; free = null; close(); if (!f || !f.total) { showTitle(); return; }
    save(); snd.win(); flush();
    open(`<h2>${f.total}문제를 풀었어요!</h2><table><tr><th>맞힌 문제</th><th>가장 길게 이어 맞힌 수</th><th>받은 별</th></tr><tr><td>${f.right}개</td><td>${f.best}개</td><td>${f.right}개</td></tr></table>${S.me && f.right ? `<p class="note">누적 점수에 ${fmt(f.right * FREE)}점을 더했어요.</p>` : ''}${f.wrong.length ? wrongTable(f.wrong) : '<p>틀린 문제가 하나도 없어요!</p>'}<div class="row end"><button class="main" id="f-go">더 풀기</button><button id="f-home">처음 화면</button></div>`);
    on('f-go', freeStart); on('f-home', showTitle);
  }
  // 문제 단계: 두 번 이어서 맞히면 한 단계 오르고, 두 번 이어서 틀리면 한 단계 내려간다.
  const level = (id) => (S.lv[id] || { n: 1 }).n;
  function learn(p, ok) {
    if (demo || !p.u) return ''; const z = S.lv[p.u] || (S.lv[p.u] = { n: 1, up: 0, down: 0 }), name = Units.byId(p.u).name;
    if (ok) { S.solved++; S.give++; if (free) S.sum += FREE; for (const k in Core.PETS) if (Core.PETS[k].need === S.solved) { newPet = `새 친구 ${Core.PETS[k].name}를 만났어요!`.replace('펭귄를', '펭귄을').replace('북극곰를', '북극곰을').replace('순록를', '순록을'); if (!S.pet) S.pet = k; } }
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
  function showProblem() {
    const z = quiz, p = z.p = nextProblem(free, 2, z.prev), [a, b] = pad(p); z.prev = p.q; z.done = false; T = null;
    open(`<h2>무한 풀기</h2><p class="note">${tag(p)}</p><div class="free"><span>${free.total}문제 중 ${free.right}개 맞힘${free.run > 1 ? `, ${free.run}개 이어서 맞히는 중` : ''}</span><button class="small" id="f-end">그만 풀기</button></div><div class="quiz"><div><div class="q">${math(p.q)}</div>${a}<div class="fb" id="q-fb" role="status"></div></div>${b}</div>`);
    on('f-end', freeEnd); bind($('modal'), p, answer, false);
  }
  addEventListener('keydown', (e) => {
    if (demo || e.ctrlKey || e.metaKey) return;
    if (chest) { if (/^[1-3]$/.test(e.key)) takeItem(chest[+e.key - 1]); return; }
    if (T && !T.done && (T.panel ? !modal : true)) {
      if (T.panel && /^Arrow/.test(e.key)) return;
      if (canWrite(T.p)) { const k = /^[0-9.]$/.test(e.key) ? e.key : { Backspace: '지우기', Enter: '확인', Tab: '다음 칸', '/': '다음 칸', ' ': '다음 칸' }[e.key]; if (k && !(k === '다음 칸' && T.v.length < 2)) { e.preventDefault(); key(k); } }
      else if (/^[1-4]$/.test(e.key) && T.p.choices[+e.key - 1] !== undefined) picked(+e.key - 1);
    } else if (g && !modal) { if (/^Arrow(Left|Right)$/.test(e.key)) { keys[e.key] = true; e.preventDefault(); } else if (/^[1-3]$/.test(e.key)) choose(+e.key - 1); else if (e.key === ' ') { e.preventDefault(); special(); } }
  });
  addEventListener('keyup', (e) => { delete keys[e.key]; });
  function answer(ok, btn) {
    const z = quiz; if (!z || z.done) return; z.done = true; const b = free, p = z.p;
    b.total++; if (ok) { b.right++; b.run++; b.best = Math.max(b.best, b.run); S.stars++; } else { b.run = 0; b.redo.push(p); if (!b.wrong.some((w) => w.q === p.q)) b.wrong.push({ q: p.q, answer: p.answer }); }
    const up = learn(p, ok), pet = newPet; newPet = ''; if (ok) snd.good(); else snd.bad();
    if (btn) { btn.classList.add(ok ? 'right' : 'miss'); if (!ok) document.querySelectorAll('[data-c]')[p.choices.indexOf(p.answer)].classList.add('right'); }
    const fb = $('q-fb'); fb.className = 'fb ' + (ok ? 'good' : 'bad'); const go = () => { if (quiz === z) showProblem(); };
    if (ok) { fb.textContent = `정답이에요! ${up} ${pet}`; setTimeout(go, up || pet ? 1900 : 750); }
    else { fb.innerHTML = `<span>아쉬워요. 정답은 ${math(fmt(p.answer))}</span><button id="q-next">알겠어요</button>`; $('q-next').onclick = go; setTimeout(() => $('q-next') && $('q-next').focus(), 250); }
    save();
  }
  function special() { if (g && !modal) Core.king(g); }
  on('b-special', () => { if (!demo) special(); });

  // ---------- 시범 ----------
  function demoStep() {
    if (chest) { if (++chest.n > 5 || (chest.n = chest.n || 1) > 5) takeItem(chest[0]); return; }
    if (T && !T.done && g.state === 'wait') { const p = T.p; if ((T.think = (T.think || 0) + 1) < 5) return; if (!canWrite(p)) { picked(p.choices.indexOf(p.answer)); return; } if (!T.list) { const m = /^\{(?:(\d+) )?(\d+)\/(\d+)\}$/.exec(String(p.answer)), d = (x) => String(x || '').split(''); T.list = p.kind === 'num' ? d(p.answer) : m ? [...d(m[2]), '다음 칸', ...d(m[3]), '다음 칸', ...d(m[1])] : ['다음 칸', '다음 칸', ...d(p.answer)]; T.list.push('확인'); } key(T.list.shift()); return; }
    if (modal) return; const q = Core.curGate(g);
    if (q && q.pick === null) { if (q.opts && g.state === 'wait' && (q.think = (q.think || 0) + 1) > 6) { Core.pick(g, q.ans); paintDoors(); } return; }
    Core.bot(g, 1); if (g.charge >= 100) special();
  }

  // ---------- 한 판이 끝나면 ----------
  function result() {
    const r = g, win = r.state === 'win', score = Core.score(r), star = Core.stars(r), was = demo, gifts = win ? 10 + r.gems : r.gems; g = null; demo = false;
    ['b-special', 'banner', 'ask', 'doors', 'demo', 'panel'].forEach((i) => { $(i).hidden = true; }); T = null; chestT = 0; View.floor(0); scene();
    if (!was) {
      S.g = null; S.stars += star; S.gifts += gifts; if (win) S.night = r.stage + 1;
      S.log.push({ score, night: r.stage, right: r.right, total: r.total, grade: S.grade, day: new Date().toLocaleDateString('ko-KR') }); S.log.sort((a, b) => b.score - a.score); S.log = S.log.slice(0, 10);
      S.sum += score; S.top = Math.max(S.top, score); S.topNight = Math.max(S.topNight, r.stage); // 이기든 지든 얻은 점수는 모두 쌓인다
      save(); flush();
    }
    if (win) snd.win(); else snd.bad();
    const hero = win && !was && r.stage === 1 ? '다음 판부터 등불 소녀 하늬가 함께 달려요!' : win && !was && r.stage === 2 ? '다음 판부터 얼음 마법사 서리가 함께 달려요!' : win ? '메리 크리스마스! 길은 계속 이어져요.' : '모은 별은 그대로 남아요. 상점에서 힘을 키워 다시 도전해요.';
    open(`${win ? '<img class="santa" src="images/santa.png" alt="">' : ''}<h2>${was ? '시범이 끝났어요' : win ? `선물 ${gifts}개를 되찾았어요!` : '부대가 눈에 파묻혔어요'}</h2><p>${was ? '이제 직접 달려 볼까요?' : hero}</p><table><tr><th>점수</th><th>맞힌 문제</th><th>남은 대원</th><th>받은 별</th></tr><tr><td>${fmt(score)}점</td><td>${r.right}/${r.total}</td><td>${r.n}명</td><td>${was ? 0 : star}개</td></tr></table>`
      + (S.me && !was ? `<p class="note">누적 점수에 ${fmt(score)}점을 더했어요.</p>` : '') + (r.fast || r.best > 2 ? `<p class="note">${[r.fast && `빨리 풀어서 받은 점수 ${fmt(r.fast)}점`, r.best > 2 && `가장 길게 이어 맞힌 수 ${r.best}개`].filter(Boolean).join(', ')}</p>` : '') + (r.wrong.length ? wrongTable(r.wrong) : r.total ? '<p>틀린 문제가 하나도 없어요!</p>' : '') + `<div class="row end"><button class="main" id="r-go">${was ? '직접 해 보기' : win ? '다음 판으로' : '다시 도전'}</button>${was ? '' : '<button id="r-shop">상점</button><button id="r-rank">순위</button>'}<button id="r-home">처음 화면</button></div>`);
    $('hud').hidden = true; on('r-go', () => play(was ? S.g : null)); on('r-shop', () => shop(showTitle)); on('r-rank', () => ranks(S.me ? 'person' : 'mine')); on('r-home', showTitle);
  }

  // ---------- 상점 ----------
  const GOODS = { men: ['대원 모으기', '대원 2명과 더 시작해요', 30], power: ['따끈한 코코아', '눈뭉치가 더 세져요', 40], charge: ['썰매 방울', '왕눈덩이가 더 빨리 커져요', 30], shield: ['눈꽃 방패', '한 판에 한 번씩 더 막아요', 50] };
  function shop(done) {
    open(`<h2>상점</h2><p>가진 별 ${S.stars}개. 문제를 맞히고 판을 깨면 별을 받아요. 산 물건은 다음 판부터 쓸 수 있어요.</p><div class="shop">${Object.entries(GOODS).map(([k, [n, d, c]]) => { const lv = S.up[k] || 0, cost = c * (lv + 1); return `<button data-s="${k}" ${lv >= 5 || S.stars < cost ? 'disabled' : ''}><span>${n} ${lv}/5</span><small>${d}</small><span>${lv >= 5 ? '다 갖췄어요' : `별 ${cost}개`}</span></button>`; }).join('')}</div><button id="s-x">닫기</button>`);
    document.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const k = b.dataset.s, lv = S.up[k] || 0; S.stars -= GOODS[k][2] * (lv + 1); S.up[k] = lv + 1; snd.build(); save(); shop(done); }; });
    on('s-x', done);
  }

  // ---------- 동물 친구 ----------
  function pets() {
    open(`<h2>동물 친구</h2><p>지금까지 ${fmt(S.solved)}문제를 맞혔어요. 많이 맞힐수록 새 친구를 만나요. 함께 달릴 친구를 골라요.</p><div class="cards two">${Object.entries(Core.PETS).map(([k, v]) => { const ok = S.solved >= v.need; return `<button data-p="${k}" class="${S.pet === k ? 'on' : ''}" ${ok ? '' : 'disabled'}><img class="pet" src="images/pet_${k}.png" alt="" onerror="this.remove()"><span>${v.name}</span><small>${ok ? v.say : `${v.need - S.solved}문제 더 맞히면 만나요`}</small></button>`; }).join('')}</div><button id="p-x">닫기</button>`);
    document.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { S.pet = S.pet === b.dataset.p ? null : b.dataset.p; snd.build(); save(); pets(); }; }); on('p-x', showTitle);
  }

  // ---------- 우리 반 트리 ----------
  const SPOT = [[50, 17], [44, 27], [56, 29], [48, 37], [38, 40], [60, 41], [52, 48], [34, 51], [66, 52], [44, 56], [58, 59], [28, 62], [72, 63], [37, 66], [50, 68], [64, 71], [22, 74], [78, 75], [31, 78], [44, 79], [57, 80], [70, 82], [17, 83], [83, 84]];
  async function tree(c) {
    const paint = (n, steps, who, more) => {
      let from = 0, i = 0; while (i < steps.length - 1 && n >= steps[i]) from = steps[i++]; const to = steps[i], lit = Math.min(SPOT.length, Math.floor((n - from) / (to - from) * SPOT.length));
      open(`<h2>${who} 트리</h2><div class="tree"><div class="pine"><img src="images/deco_tree.png" alt="">${SPOT.map(([x, y], k) => `<i class="${k < lit ? 'lit' : ''}" style="left:${x}%;top:${y}%"></i>`).join('')}</div><div><p>모두 합쳐 <b>${fmt(n)}문제</b>를 맞혔어요. 지금은 ${i + 1}번째 트리예요.</p><p>${n >= to ? '트리를 모두 밝혔어요! 정말 대단해요.' : `${fmt(to - n)}문제를 더 맞히면 트리의 불이 모두 켜져요.`}</p>${more}</div></div><button id="t-x">닫기</button>`); on('t-x', showTitle); on('k-join', klass);
    };
    const mine = [30, 80, 150, 300, 500, 1000, 2000, 5000];
    if (!Rank.on()) { paint(S.solved, mine, '나의', '<p class="note">지금은 이 기기에서 맞힌 문제만 모여요. 온라인 저장소를 연결하면 우리 반이 맞힌 문제가 함께 모여요.</p>'); return; }
    if (!S.me && !c) { paint(S.solved, mine, '나의', '<p class="note">우리 반에 들어가면 친구들과 함께 큰 트리를 밝혀요.</p><button id="k-join">우리 반 들어가기</button>'); return; }
    open('<h2>우리 반 트리</h2><p>불러오는 중이에요.</p>');
    try { await flush(); const n = await Rank.tree((c || S.me).code); if (modal && !g) paint(n, [200, 500, 1000, 2000, 4000, 8000, 15000, 30000], esc((c || S.me).name), c ? '' : `<p class="note">나는 ${fmt(S.solved)}문제를 보탰어요.</p>`); }
    catch (e) { if (modal && !g) paint(S.solved, mine, '나의', '<p class="note">우리 반 기록을 불러오지 못했어요. 인터넷을 확인하고 잠시 뒤에 다시 열어 주세요.</p>'); }
  }

  // ---------- 순위 ----------
  const who = () => (S.me.nick || `${S.me.no}번`);
  let sending = null;
  function flush() { return sending || (sending = push().finally(() => { sending = null; })); } // 겹쳐 보내면 점수가 두 번 쌓이므로 한 번에 하나만 보낸다
  async function push() {
    if (!Rank.on() || !S.me || (!S.sum && !S.give)) return;
    const me = S.me, add = Math.min(30000, S.sum), n = Math.min(300, S.give);
    try { const t = await Rank.add({ code: me.code, no: me.no, add, top: S.top, night: S.topNight, right: n }); if (S.me === me) { S.sum -= add; S.give -= n; me.total = +t; save(); } } catch (e) { /* 인터넷이 끊기면 다음에 다시 보낸다 */ }
  }
  let rankReq = 0;
  async function ranks(tab, grade = S.grade) {
    const id = ++rankReq, tabs = { mine: '이 기기 기록', class: '전국 학급', person: '전국 개인' };
    const top = `<h2>순위</h2><div class="row" style="margin-bottom:12px">${Object.entries(tabs).map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>`;
    const paint = (body) => { if (id !== rankReq) return; open(top + body + '<div class="row" style="margin-top:16px"><button id="k-x">닫기</button></div>'); document.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { snd.tap(); ranks(b.dataset.t, grade); }; }); on('k-x', () => { rankReq++; showTitle(); }); on('k-join', klass); document.querySelectorAll('[data-gr]').forEach((b) => { b.onclick = () => ranks(tab, +b.dataset.gr); }); };
    if (tab === 'mine') { paint(S.log.length ? `<table><tr><th>순위</th><th>판</th><th>맞힌 문제</th><th>날짜</th><th>점수</th></tr>${S.log.map((l, i) => `<tr><td>${i + 1}위</td><td>${l.night}판</td><td>${l.right}개</td><td>${esc(l.day)}</td><td>${fmt(l.score)}점</td></tr>`).join('')}</table>` : '<p>아직 기록이 없어요. 한 판을 마치면 여기에 남아요.</p>'); return; }
    if (!Rank.on()) { paint('<p>전국 순위는 아직 연결하지 않았어요. 연결하면 전국 학급과 친구들의 기록이 여기에 나와요.</p>'); return; }
    const grades = `<div class="row" style="margin-bottom:8px">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button class="small ${n === grade ? 'on' : ''}" data-gr="${n}">${n ? n + '학년' : '전체'}</button>`).join('')}</div>`;
    const mine = (v) => `<p>${S.me ? `<b>${esc(who())}</b> 누적 점수 ${v ? `<b>${fmt(+v.total + S.sum)}점</b>, ${v.grade}학년에서 ${fmt(+v.place)}위` : '불러오는 중이에요'}` : '우리 반에 들어가면 순위에 참여해요.'} <button class="small" id="k-join">${S.me ? '우리 반 보기' : '우리 반 들어가기'}</button></p>`;
    let me = mine(); paint(grades + me + '<p>불러오는 중이에요.</p>');
    try {
      await flush(); const [rows, my] = await Promise.all([Rank.list(tab, grade), S.me ? Rank.me(S.me.code, S.me.no) : []]);
      me = mine(my[0] || (S.me && { total: 0, grade: S.grade, place: '' })); if (S.me && !my[0]) me = `<p>아직 누적 점수가 없어요. 한 판 하면 순위에 들어가요! <button class="small" id="k-join">우리 반 보기</button></p>`;
      const cls = tab === 'class';
      paint(grades + me + '<p class="note">얻은 점수가 계속 쌓여요. 많이 할수록 순위가 올라가요.</p>' + (rows.length ? `<table><tr><th>순위</th><th>${cls ? '학급' : '별명'}</th><th>${cls ? '참여' : '최고 판'}</th><th>누적 점수</th></tr>${rows.map((r, i) => `<tr class="${S.me && r.class_name === S.me.name && (cls || r.no === S.me.no) ? 'me' : ''}"><td>${i + 1}위</td><td>${cls ? esc(r.class_name) : `${esc(r.nick || `${+r.no}번`)} <small>${esc(r.class_name)}</small>`}</td><td>${cls ? `${+r.members}명` : +r.night ? `${+r.night}판` : '무한 풀기'}</td><td>${fmt(+r.total)}점</td></tr>`).join('')}</table>` : '<p>아직 기록이 없어요. 첫 번째가 되어 보세요!</p>'));
    } catch (e) { paint(grades + me + '<p>순위를 불러오지 못했어요. 인터넷을 확인하고 잠시 뒤에 다시 열어 주세요.</p>'); }
  }

  // ---------- 우리 반: 선생님은 만들고, 학생은 들어간다 ----------
  const link = (code) => `${location.origin}${location.pathname}?c=${code}`;
  const fail = (e) => (/bad name/.test(e.message) ? '다른 별명으로 지어 주세요.' : /too many/.test(e.message) ? '지금 반을 만드는 선생님이 많아요. 잠시 뒤에 다시 해 주세요.' : '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.');
  function klass() {
    if (!Rank.on()) { tree(); return; }
    if (S.me) {
      open(`<h2>${esc(S.me.name)} ${S.me.no}번${S.me.nick ? ` ${esc(S.me.nick)}` : ''}</h2><p>내가 맞힌 문제가 우리 반 트리의 불이 돼요.</p><div class="cards halves"><button id="c-tree"><img class="pet" src="images/deco_tree.png" alt=""><span>우리 반 트리</span><small>다 함께 맞힌 문제를 봐요</small></button><button id="c-rank"><img class="pet" src="images/chest.png" alt=""><span>전국 순위</span><small>우리 반은 몇 위일까요?</small></button></div><div class="row"><button id="c-x">닫기</button><button id="c-nick">${S.me.nick ? '별명 바꾸기' : '별명 만들기'}</button><button id="c-qr">우리 반 QR</button><button id="c-in">반이나 번호 바꾸기</button>${S.made.length ? '<button id="c-made">내가 만든 반 코드</button>' : '<button id="c-new">선생님: 반 만들기</button>'}</div>`);
    } else if (S.made.length) { board(S.made.length - 1); return; } else {
      open('<h2>우리 반</h2><p>반 친구들과 함께 트리를 밝히고 전국 순위에 도전해요.</p><div class="cards halves"><button id="c-in"><img class="pet" src="images/pet_penguin.png" alt=""><span>학생이에요</span><small>숫자 다섯 개를 누르고 들어가요</small></button><button id="c-new"><img class="pet" src="images/santa.png" alt=""><span>선생님이에요</span><small>우리 반을 만들고 코드를 받아요</small></button></div><div class="row"><button id="c-x">닫기</button><button id="c-tree">나의 트리</button></div>');
    }
    on('c-x', showTitle); on('c-tree', tree); on('c-rank', () => ranks('class')); on('c-in', () => enter()); on('c-new', make); on('c-qr', () => poster(S.me, klass)); on('c-nick', () => nick(klass)); on('c-made', () => board(S.made.length - 1));
  }
  function make() {
    let grade = S.grade;
    open(`<h2>우리 반 만들기</h2><p>별명과 학년만 정하면 끝나요. 가입은 필요 없어요.</p><label>우리 반 별명<input id="n-name" class="wide" maxlength="12" autocomplete="off" placeholder="예: 반짝반짝 눈꽃반"></label><p class="note">별명은 전국 순위에 보여요. 학교 이름이나 사람 이름은 쓰지 마세요.</p><div class="grades" role="group" aria-label="학년">${[1, 2, 3, 4, 5, 6].map((n) => `<button data-n="${n}">${n}학년</button>`).join('')}</div><div class="fb bad" id="n-fb" role="status"></div><div class="row"><button class="main" id="n-ok">우리 반 만들기</button><button id="n-x">뒤로</button></div>`);
    const mark = () => document.querySelectorAll('[data-n]').forEach((b) => { const v = +b.dataset.n === grade; b.className = v ? 'on' : ''; b.setAttribute('aria-pressed', v); });
    document.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { snd.tap(); grade = +b.dataset.n; mark(); }; }); mark(); on('n-x', klass);
    on('n-ok', async () => {
      const name = $('n-name').value.trim().replace(/\s+/g, ' '), ok = $('n-ok'), fb = $('n-fb');
      if (!/^[가-힣A-Za-z0-9 ]{2,12}$/.test(name)) { fb.textContent = '별명은 한글, 영어, 숫자로 2글자부터 12글자까지 써 주세요.'; return; }
      ok.disabled = true; fb.textContent = '';
      try { const code = await Rank.make(name, grade); S.made.push({ code, name, grade }); save(); if (ok.isConnected) board(S.made.length - 1, true); }
      catch (e) { fb.textContent = fail(e); ok.disabled = false; }
    });
  }
  function board(i, isNew) {
    const c = S.made[i], url = link(c.code);
    open(`<h2>${esc(c.name)} ${c.grade}학년</h2><p>${isNew ? '우리 반이 만들어졌어요! ' : ''}아이들에게 QR이나 링크를 보여 주세요. 들어와서 자기 번호만 누르면 돼요.</p><div class="invite">${QR.svg(url)}<div><small>학급 코드</small><div class="code">${c.code}</div><button class="main" id="d-qr">QR 크게 보기</button><button id="d-print">QR과 코드 인쇄하기</button><button id="d-copy">링크 복사하기</button><input id="d-url" class="wide" readonly value="${esc(url)}" aria-label="우리 반 링크"><div id="d-fb" role="status"></div></div></div><p class="note">이 기기에서는 "우리 반"을 누르면 언제든 다시 볼 수 있어요. 다른 기기에서도 쓰려면 코드를 적어 두세요.</p>${S.made.length > 1 ? `<h3>내가 만든 다른 반</h3><div class="list">${S.made.map((m, k) => (k === i ? '' : `<button data-m="${k}">${esc(m.name)} ${m.grade}학년</button>`)).join('')}</div>` : ''}<div class="row end"><button id="d-x">닫기</button><button id="d-tree">우리 반 트리</button><button id="d-rank">전국 순위</button><button id="d-in">나도 참여하기</button><button id="d-new">반 하나 더 만들기</button></div>`);
    if (/[A-Z]/.test(c.code)) Rank.now(c.code).then((n) => { if (!n || n === c.code) return; const at = $('d-url') && $('d-url').value === url; c.code = n; save(); if (at) board(i, isNew); }).catch(() => {}); // 옛 영어 코드는 숫자 코드로 바꿔 보여 준다
    document.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { snd.tap(); board(+b.dataset.m); }; });
    on('d-x', showTitle); on('d-tree', () => tree(c)); on('d-rank', () => ranks('class')); on('d-new', make); on('d-qr', () => poster(c, () => board(i))); on('d-print', () => print(c)); on('d-in', () => (S.me ? enter() : number(c.code, { class_name: c.name, grade: c.grade })));
    on('d-copy', async () => { const u = $('d-url'); let ok = true; try { await navigator.clipboard.writeText(url); } catch (e) { u.select(); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } } if ($('d-fb')) $('d-fb').textContent = ok ? '복사했어요. 학급 알림장이나 채팅방에 붙여 넣으세요.' : '위의 주소를 길게 눌러 복사해 주세요.'; });
  }
  // 별명: 본명 대신 쓰는 이름. 순위에 보인다.
  const NICK1 = ['용감한', '반짝이는', '씩씩한', '신나는', '날쌘', '포근한', '웃는', '꼬마'], NICK2 = ['눈사람', '펭귄', '순록', '눈토끼', '북극곰', '썰매', '별님', '산타'];
  function nick(done) {
    const pick = (a) => a[Math.floor(Math.random() * a.length)], idea = () => { let t; do t = `${pick(NICK1)} ${pick(NICK2)}`; while (t.length > 8); return t; };
    open(`<h2>내 별명 정하기</h2><p>순위에 보일 별명이에요. <b>진짜 이름은 쓰지 않아요.</b></p><input id="w-in" class="wide" maxlength="8" autocomplete="off" aria-label="별명" placeholder="여덟 글자까지" value="${esc(S.me.nick || '')}"><h3>이런 별명은 어때요?</h3><div class="list" id="w-list"></div><div class="fb bad" id="w-fb" role="status"></div><div class="row"><button class="main" id="w-ok">이 별명으로 할래요</button><button id="w-more">다른 별명 보기</button><button id="w-x">${S.me.nick ? '그대로 두기' : '별명 없이 하기'}</button></div>`);
    const ideas = () => { const l = new Set(); while (l.size < 4) l.add(idea()); $('w-list').innerHTML = [...l].map((t) => `<button>${t}</button>`).join(''); $('w-list').querySelectorAll('button').forEach((b) => { b.onclick = () => { snd.tap(); $('w-in').value = b.textContent; $('w-fb').textContent = ''; }; }); };
    ideas(); on('w-more', ideas); on('w-x', done);
    const go = async () => {
      const v = $('w-in').value.trim().replace(/\s+/g, ' '), ok = $('w-ok'), fb = $('w-fb'), me = S.me; if (ok.disabled) return;
      if (!/^[가-힣A-Za-z0-9 ]{1,8}$/.test(v)) { fb.textContent = '별명은 한글, 영어, 숫자로 여덟 글자까지 써요.'; return; }
      if (/\d{3}/.test(v)) { fb.textContent = '숫자는 두 개까지만 이어서 쓸 수 있어요.'; return; }
      ok.disabled = true; fb.textContent = '';
      try { me.nick = await Rank.nick(me.code, me.no, v); save(); snd.win(); if (ok.isConnected) done(); } catch (e) { fb.textContent = fail(e); ok.disabled = false; }
    };
    on('w-ok', go); $('w-in').onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) go(); };
  }
  // TV에 크게 띄우거나 그림으로 저장해 나눠 주는 QR
  function poster(c, back) {
    const url = link(c.code);
    open(`<div class="poster">${QR.svg(url)}<div><h2>${esc(c.name)}</h2><p>카메라로 QR을 비추고<br>자기 번호를 눌러요!</p><small>학급 코드</small><div class="code">${esc(c.code)}</div><button class="main" id="q-print">인쇄하기</button><button id="q-save">그림으로 저장</button><button id="q-x">닫기</button><div class="note" id="q-fb" role="status"></div></div></div>`);
    on('q-x', back);
    on('q-save', async () => {
      const cv = await paper(c), d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
      cv.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${day}_${c.name}_QR.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); if ($('q-fb')) $('q-fb').textContent = '내려받기 폴더에 저장했어요. 알림장에 붙이세요.'; });
    });
    on('q-print', () => print(c));
  }
  async function print(c) { const im = $('paper'); im.src = (await paper(c)).toDataURL(); await im.decode(); window.print(); }
  // 인쇄와 저장에 같이 쓰는 안내 종이 한 장
  async function paper(c) {
    const m = QR.cells(link(c.code)), cv = document.createElement('canvas'), x = cv.getContext('2d'), B = 24, L = (1200 - m.length * B) / 2; cv.width = 1200; cv.height = 1500;
    x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 1500); x.fillStyle = '#000'; m.forEach((r, i) => r.forEach((v, k) => { if (v) x.fillRect(L + k * B, 270 + i * B, B, B); }));
    try { await document.fonts.load('80px Jua', c.name + '서리성수호대카메라로비추고자기번호를눌러요학급코드'); } catch (e) { /* 글꼴이 없으면 기본 글꼴로 쓴다 */ }
    const put = (t, size, y, color) => { x.fillStyle = color; x.textAlign = 'center'; x.font = `${size}px Jua, 'Malgun Gothic', sans-serif`; x.fillText(t, 600, y, 1100); };
    put('서리성 수호대', 56, 90, '#c9303a'); put(c.name, 96, 200, '#17274d'); put('카메라로 비추고 자기 번호를 눌러요!', 58, 1190, '#17274d'); put('학급 코드', 44, 1280, '#47608a'); put(c.code.split('').join(' '), 130, 1420, '#c9303a');
    return cv;
  }
  // 코드는 숫자 다섯 개다. 옛날에 만든 여섯 글자 코드는 링크로만 들어온다.
  async function find(code, fb) {
    try { const r = await Rank.info(code); if (!fb.isConnected) return true; if (r.length) { number(code, r[0]); return true; } fb.textContent = '없는 코드예요. 숫자를 다시 확인해 주세요.'; }
    catch (e) { fb.textContent = fail(e); }
    return false;
  }
  function enter(code = '') {
    let v = '', busy = false;
    open(`<h2>우리 반 들어가기</h2><div class="quiz"><div><p>선생님이 알려 준 <b>숫자 다섯 개</b>를 눌러요.</p><div class="pin" id="j-pin" role="status" aria-label="누른 숫자"></div><div class="fb bad" id="j-fb" role="status"></div></div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '지우기', 0].map((k) => `<button data-d="${k}">${k}</button>`).join('')}<button id="j-x">뒤로</button></div></div>`);
    const paint = () => { $('j-pin').innerHTML = [0, 1, 2, 3, 4].map((i) => `<span class="${i === v.length ? 'now' : ''}">${v[i] || ''}</span>`).join(''); };
    pinKey = async (k) => {
      if (busy) return; snd.tap(); const fb = $('j-fb'); fb.textContent = '';
      if (k === '지우기') v = v.slice(0, -1); else if (v.length < 5) v += k;
      paint(); if (v.length < 5 || k === '지우기') return;
      busy = true; const ok = await find(v, fb); busy = false;
      if (!ok && fb.isConnected) { snd.bad(); if (/없는 코드/.test(fb.textContent)) { v = ''; paint(); } }
    };
    document.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => pinKey(b.dataset.d); });
    on('j-x', () => (code ? showTitle() : klass())); paint();
    if (code) { $('j-fb').textContent = '우리 반을 찾고 있어요.'; busy = true; find(code, $('j-fb')).then(() => { busy = false; }); }
  }
  let pinKey = null;
  addEventListener('keydown', (e) => { if (!$('j-pin')) return; if (/^\d$/.test(e.key)) pinKey(e.key); else if (e.key === 'Backspace') pinKey('지우기'); });
  function number(code, c) {
    open(`<h2>${esc(c.class_name)}에 들어가요</h2><p>내 번호를 눌러요. 이름은 쓰지 않아요.</p><div class="nums">${Array.from({ length: 40 }, (_, i) => `<button data-no="${i + 1}">${i + 1}</button>`).join('')}</div><button id="o-x">그냥 둘러볼게요</button>`);
    on('o-x', showTitle);
    document.querySelectorAll('[data-no]').forEach((b) => { b.onclick = () => { snd.tap(); const no = +b.dataset.no;
      open(`<h2>${esc(c.class_name)} ${no}번이 맞나요?</h2><p id="o-who"></p><div class="row"><button class="main" id="o-ok">네, 맞아요</button><button id="o-no">다시 고를래요</button></div>`);
      const at = $('o-who'); let old = null;
      const known = Rank.me(code, no).then((r) => { old = r[0] || null; if (old && old.nick && at.isConnected) at.textContent = `이 번호는 "${old.nick}" 별명을 쓰고 있어요. 내 별명이 아니면 번호를 다시 확인해요.`; }).catch(() => {});
      on('o-no', () => number(code, c)); on('o-ok', async () => {
        $('o-ok').disabled = true; await known; if (!at.isConnected) return;
        const first = !S.me, same = S.me && S.me.code === code && S.me.no === no; S.me = { code, no, name: c.class_name, nick: old && old.nick || '' };
        if (!same && !first) { S.sum = 0; S.give = 0; S.top = 0; S.topNight = 0; } // 처음 들어갈 때는 그동안 얻은 점수와 맞힌 문제도 보탠다
        if (S.grade !== c.grade) { S.grade = c.grade; pickDefault(); }
        save(); flush(); snd.win(); if (S.me.nick) showTitle(); else nick(showTitle);
      }); }; });
  }

  // ---------- 화면 갱신 ----------
  function hud() {
    const b = g.boss, k = [g.stage, g.n, g.arm, g.lv, g.score, g.i, Math.floor(g.charge), g.state, b && Math.ceil(b.hp / b.max * 200), g.shield, Math.ceil(g.av), g.run, g.dash > 0, g.robot, g.tri, g.frost > 0].join(); if (k === hudKey) return; hudKey = k;
    $('h-stage').textContent = `${g.stage}판`; $('h-arm').textContent = `${Core.ARMS[g.arm].name} ${g.lv}단계`; $('h-score').textContent = fmt(Core.score(g));
    $('h-bar').className = b ? 'boss' : ''; $('h-fill').style.width = (b ? b.hp / b.max * 100 : g.i / g.plan.length * 100) + '%'; $('h-name').textContent = b ? `${b.name} ${fmt(Math.ceil(b.hp))}` : '대장까지';
    const c = $('h-av'); c.textContent = g.av > 60 ? '눈사태 멀어요' : g.av > 30 ? '눈사태가 다가와요' : '눈사태 조심!'; c.className = 'stat' + (g.av > 60 ? '' : g.av > 30 ? ' gold' : ' red');
    $('h-run').hidden = g.run < 2; $('h-run').textContent = g.dash > 0 ? '무적 질주!' : g.run >= 3 ? `불꽃 ${g.run}연속` : `${g.run}연속 정답`; $('h-run').className = 'stat' + (g.run >= 3 ? ' fire' : '');
    const it = [g.shield > 0 && `방패 ${g.shield}`, g.tri > 0 && '세 갈래', g.robot > 0 && `로봇 ${g.robot}`, g.frost > 0 && '꽁꽁'].filter(Boolean).join(', '); $('h-item').hidden = !it; $('h-item').textContent = it;
    $('b-special').hidden = !(b && g.state === 'boss'); $('b-special').classList.toggle('ready', g.charge >= 100); $('b-special').firstElementChild.style.height = g.charge + '%';
  }
  const EVENT = { santa: '산타 할아버지가 선물을 떨어뜨렸어요! 달려가서 주워요.', gold: '보물 눈덩이다! 도망가기 전에 맞혀요.', aurora: '오로라가 떴어요! 부대가 두 배로 세져요.' };
  function effects(x, live) {
    for (const f of x.fx.splice(0)) {
      if (f.t === 'needGate') { if (live) { const p = nextProblem(x, 0, ''), k = f.kind || (canWrite(p) && Math.random() < .5 + .04 * (p.lv || 1) ? 'wall' : 'gate'); Core.gate(x, p, { kind: k, gold: f.gold, limit: speedOf(p, k !== 'gate') }); snd.event(); if (k === 'duel') snd.warn(); } continue; }
      View.fx(f, x); if (f.t === 'event' && f.k === 'santa') View.sled(); if (!live) continue;
      if (f.t === 'shot') snd.shot(); if (f.t === 'pop' && Core.MONS[f.k] && Core.MONS[f.k].hp > 12) snd.boom(); if (f.t === 'hit' || f.t === 'slam') snd.hit(); if (f.t === 'arm' || f.t === 'gift') snd.build(); if (f.t === 'warn') { snd.warn(); if (x.stage < 3) banner('빨간 자리를 피해요!', 1.4); }
      if (f.t === 'wave') banner(f.s, 1.6); if (f.t === 'trap') { snd.warn(); banner(f.s, 2.2); } if (f.t === 'boost') snd.build(); if (f.t === 'boom') snd.boom(); if (f.t === 'ouch') snd.hit();
      if (f.t === 'event') { snd.event(); banner(EVENT[f.k]); } if (f.t === 'gate') gateResult(f); if (f.t === 'chest') chestT = 1.1; if (f.t === 'dash') { snd.win(); banner('5연속 정답! 무적 질주!', 2.5); } if (f.t === 'snowslide') { snd.hit(); banner('눈사태가 덮쳤어요! 문제를 맞히면 멀어져요.', 3); } if (f.t === 'boss') { snd.event(); banner(`${x.boss.name}이 나타났어요! 선물을 되찾아요.`); }
    }
  }
  function frame(now) {
    const raw = (now - last) / 1000 || 0, dt = Math.min(.05, raw); last = now; time += dt; carol(dt);
    if (raw < .5 && !document.hidden) { slow = slow * .97 + (raw > .03 ? .03 : 0); if (slow > .6 && lite < 3) { slow = -.5; ease(lite + 1); } } // 초당 33장보다 느린 때가 이어지면 한 단계 가볍게
    if (bannerT > 0 && !modal && (bannerT -= dt) <= 0) $('banner').hidden = true;
    if (askT > 0 && !modal && (askT -= dt) <= 0 && !(g && Core.curGate(g))) $('ask').hidden = true;
    if (g && chestT > 0 && !modal && (chestT -= dt) <= 0 && (g.state === 'run' || g.state === 'boss')) { if (Core.curGate(g)) chestT = .5; else openChest(); }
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
  if (/^(localhost|127)/.test(location.hostname)) window.__test = { get g() { return g; }, get quiz() { return quiz; }, get T() { return T; }, get chest() { return chest; }, key, picked, same, canWrite, openChest, showTitle, get S() { return S; }, get demo() { return demo; }, special, demoStep, step: (t) => { for (let i = 0; i < t * 60 && !modal && g && g.state !== 'win' && g.state !== 'lose'; i++) { Core.update(g, 1 / 60); effects(g, true); } } };
  { let v = 0; try { v = +localStorage.getItem('winter-run-lite') || 0; } catch {} if (!v && (navigator.deviceMemory <= 3 || navigator.hardwareConcurrency <= 4)) v = 1; if (v > 1) v--; if (v) ease(Math.min(3, v)); } // 잠깐 느렸던 기기가 계속 흐리지 않게, 켤 때마다 한 단계 되돌려 본다
  showTitle(); flush(); requestAnimationFrame(frame);
  // 선생님이 준 링크(?c=코드)로 열면 바로 번호 고르기로 간다
  const invited = (new URLSearchParams(location.search).get('c') || '').toUpperCase();
  if (/^([A-Z0-9]{6}|\d{5})$/.test(invited)) { history.replaceState(null, '', location.pathname); if (Rank.on() && !(S.me && S.me.code === invited)) enter(invited); }
})();
