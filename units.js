// 학년별 단원과 문제 만들기. 숫자를 매번 새로 뽑아서 문제가 끝없이 나온다.
// num: 숫자판으로 답하기, choice: 보기 네 개 중 고르기. 글 속 {3/4}, {1 2/3}은 분수로 그려진다.
(function (root) {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const one = (...fs) => fs[R(0, fs.length - 1)]();
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a * b) / gcd(a, b);
  const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const num = (q, a) => ({ q, kind: 'num', answer: a });

  // 분수를 글로. reduce=false면 약분하지 않는다(약분을 배우기 전 4학년용).
  function fr(n, d, reduce = true, mixed = true) {
    if (reduce) { const g = gcd(n, d); n /= g; d /= g; }
    if (n % d === 0) return String(n / d);
    if (mixed && n > d) return `{${Math.floor(n / d)} ${n % d}/${d}}`;
    return `{${n}/${d}}`;
  }
  function val(s) {
    const m = /^\{(?:(\d+) )?(\d+)\/(\d+)\}$/.exec(s);
    if (m) return +(m[1] || 0) + m[2] / m[3];
    return Number(String(s).replace('%', ''));
  }
  // 정답과 값이 같거나 서로 값이 같은 보기는 뺀다.
  function pickFrom(q, answer, wrongs) {
    const list = [answer], seen = [val(answer)];
    for (const w of wrongs) {
      const v = val(w);
      if (list.length === 4) break;
      if (!(v > 0) || seen.some((x) => Math.abs(x - v) < 1e-9)) continue;
      list.push(w); seen.push(v);
    }
    return { q, kind: 'choice', answer, choices: mix(list) };
  }
  function fracQ(q, n, d, wrongs = [], reduce = true) {
    const near = [[n + 1, d], [n - 1, d], [n + 2, d], [n, d + 1], [n + 3, d], [n + 4, d]].filter((x) => x[0] > 0);
    return pickFrom(q, fr(n, d, reduce), [...wrongs.filter((x) => x[0] > 0 && x[1] > 0), ...near].map((x) => fr(x[0], x[1], reduce)));
  }
  // 소수는 정수로 계산한 뒤 점을 찍어 오차를 막는다.
  function de(n, p) {
    if (!p) return String(n);
    const s = String(n).padStart(p + 1, '0');
    return (s.slice(0, -p) + '.' + s.slice(-p)).replace(/\.?0+$/, '');
  }
  const eul = (n) => ('013678'.includes(String(n).slice(-1)) ? '을' : '를');

  const U = [];
  const add = (grade, sem, name, gen) => U.push({ id: `${grade}-${sem}-${U.length}`, grade, sem, name, gen });

  add(1, 1, '9까지의 덧셈과 뺄셈', () => {
    const a = R(1, 8), b = R(1, 9 - a), t = a + b;
    return one(() => num(`${a} + ${b} = ?`, t), () => num(`${t} - ${b} = ?`, a),
      () => num(`눈사람이 ${a}개 있어요. ${b}개를 더 만들면 모두 몇 개일까요?`, t),
      () => num(`고드름 ${t}개 중에서 ${b}개가 녹았어요. 몇 개 남았을까요?`, a));
  });
  add(1, 2, '10 만들기, 받아올림과 받아내림', () => {
    const k = R(1, 9), a = R(2, 9), b = R(11 - a, 9), t = a + b;
    return one(() => num(`${k} + □ = 10 에서 □는?`, 10 - k), () => num(`${a} + ${b} = ?`, t), () => num(`${t} - ${b} = ?`, a),
      () => num(`눈덩이를 ${a}개 굴리고 ${b}개 더 굴렸어요. 모두 몇 개일까요?`, t));
  });
  add(2, 1, '두 자리 수의 덧셈과 뺄셈', () => {
    const a = R(15, 89), b = R(12, 78), t = a + b;
    return one(() => num(`${a} + ${b} = ?`, t), () => { const x = R(31, 99), y = R(12, x - 5); return num(`${x} - ${y} = ?`, x - y); },
      () => num(`눈송이를 어제 ${a}개, 오늘 ${b}개 모았어요. 모두 몇 개일까요?`, t));
  });
  add(2, 1, '묶어 세기와 곱셈', () => {
    const a = R(2, 9), b = R(2, 6);
    return one(() => num(`눈뭉치가 ${a}개씩 ${b}묶음 있어요. 모두 몇 개일까요?`, a * b), () => num(`${a}의 ${b}배는 얼마일까요?`, a * b),
      () => num(`${Array(b).fill(a).join(' + ')} = ?`, a * b));
  });
  add(2, 2, '곱셈구구', () => {
    const a = R(2, 9), b = R(1, 9);
    return one(() => num(`${a} × ${b} = ?`, a * b), () => num(`${a} × □ = ${a * b} 에서 □는?`, b),
      () => num(`장갑이 한 상자에 ${a}켤레씩 ${b}상자 있어요. 모두 몇 켤레일까요?`, a * b));
  });
  add(3, 1, '세 자리 수의 덧셈과 뺄셈', () => {
    const a = R(125, 799), b = R(116, 698);
    return one(() => num(`${a} + ${b} = ?`, a + b), () => { const x = R(300, 999), y = R(110, x - 50); return num(`${x} - ${y} = ?`, x - y); });
  });
  add(3, 1, '나눗셈', () => {
    const a = R(2, 9), b = R(2, 9);
    return one(() => num(`${a * b} ÷ ${a} = ?`, b), () => num(`귤 ${a * b}개를 ${a}명이 똑같이 나누면 한 명이 몇 개씩 가질까요?`, b),
      () => num(`털실 ${a * b}뭉치를 ${a}뭉치씩 묶으면 몇 묶음이 될까요?`, b));
  });
  add(3, 1, '(두 자리 수) × (한 자리 수)', () => {
    const a = R(12, 98), b = R(2, 9);
    return one(() => num(`${a} × ${b} = ?`, a * b), () => num(`얼음 벽돌이 한 줄에 ${a}개씩 ${b}줄 있어요. 모두 몇 개일까요?`, a * b));
  });
  add(3, 2, '(두 자리 수) × (두 자리 수)', () => { const a = R(12, 89), b = R(11, 49); return num(`${a} × ${b} = ?`, a * b); });
  add(3, 2, '나머지가 있는 나눗셈', () => {
    const b = R(3, 9), q = R(3, 19), r = R(1, b - 1), n = b * q + r;
    return one(() => num(`${n} ÷ ${b} 의 몫은?`, q), () => num(`${n} ÷ ${b} 의 나머지는?`, r),
      () => num(`어떤 수를 ${b}${b === 3 || b === 6 ? '으로' : '로'} 나누면 몫이 ${q}, 나머지가 ${r}예요. 어떤 수는?`.replace(/([13678])예요/, '$1이에요'), n));
  });
  add(4, 1, '큰 수의 곱셈과 나눗셈', () => {
    const b = R(12, 48), q = R(5, 28);
    return one(() => { const a = R(112, 489); return num(`${a} × ${b} = ?`, a * b); }, () => num(`${b * q} ÷ ${b} = ?`, q),
      () => { const r = R(1, b - 1); return num(`${b * q + r} ÷ ${b} 의 나머지는?`, r); });
  });
  add(4, 2, '분모가 같은 분수의 덧셈과 뺄셈', () => {
    const d = R(4, 11), f = (n) => fr(n, d, false);
    return one(
      () => { const a = R(1, d - 1), b = R(1, d - 1); return fracQ(`${f(a)} + ${f(b)} = ?`, a + b, d, [[a + b, d * 2]], false); },
      () => { const a = R(2, d - 1), b = R(1, a - 1); return fracQ(`${f(a)} - ${f(b)} = ?`, a - b, d, [[a + b, d]], false); },
      () => { const a = d * R(2, 4) + R(1, d - 1), b = d + R(1, d - 1); return a > b ? fracQ(`${f(a)} - ${f(b)} = ?`, a - b, d, [[a - b + d, d]], false) : fracQ(`${f(a)} + ${f(b)} = ?`, a + b, d, [[a + b - d, d]], false); });
  });
  add(4, 2, '소수의 덧셈과 뺄셈', () => {
    const p = R(1, 2), m = p === 1 ? [12, 98] : [105, 899];
    let a = R(...m), b = R(...m); if (a < b) [a, b] = [b, a]; if (a === b) a += 3;
    return one(() => num(`${de(a, p)} + ${de(b, p)} = ?`, +de(a + b, p)), () => num(`${de(a, p)} - ${de(b, p)} = ?`, +de(a - b, p)));
  });
  add(5, 1, '자연수의 혼합 계산', () => {
    const a = R(2, 9), b = R(2, 9), c = R(2, 9), n = R(12, 40);
    return one(() => num(`${n} + ${a} × ${b} = ?`, n + a * b), () => num(`(${a} + ${b}) × ${c} = ?`, (a + b) * c),
      () => num(`${a * b + n} - ${a} × ${b} = ?`, n), () => num(`${n} + ${a * b} ÷ ${a} - ${c} = ?`, n + b - c),
      () => num(`${n * 2} - (${a} + ${b}) + ${c} = ?`, n * 2 - a - b + c));
  });
  add(5, 1, '약수와 배수', () => {
    const g = R(2, 9), pairs = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [1, 3]][R(0, 5)], a = g * pairs[0], b = g * pairs[1];
    return one(() => num(`${a}와 ${b}의 최대공약수는?`.replace(/^(\d+)와/, (_, n) => n + ('013678'.includes(n.slice(-1)) ? '과' : '와')), gcd(a, b)),
      () => num(`${a}와 ${b}의 최소공배수는?`.replace(/^(\d+)와/, (_, n) => n + ('013678'.includes(n.slice(-1)) ? '과' : '와')), lcm(a, b)),
      () => { const n = R(6, 36); let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return num(`${n}의 약수는 모두 몇 개일까요?`, c); },
      () => { const n = R(3, 12), k = R(4, 9); return num(`${n}의 배수를 작은 수부터 쓸 때 ${k}번째 수는?`, n * k); });
  });
  add(5, 1, '약분과 통분', () => {
    let d = R(3, 9), n = R(1, d - 1); while (gcd(n, d) > 1) { d = R(3, 9); n = R(1, d - 1); }
    const k = R(2, 6);
    return one(() => fracQ(`{${n * k}/${d * k}} 의 기약분수는?`, n, d, [[n, d + 1], [n + 1, d], [n * k, d]]),
      () => num(`{${n}/${d}} = {□/${d * k}} 에서 □는?`, n * k),
      () => { const a = [2, 3, 4, 6][R(0, 3)], b = [5, 8, 9, 10][R(0, 3)]; return num(`{1/${a}}과 {1/${b}}을 통분할 때, 가장 작은 공통분모는?`, lcm(a, b)); });
  });
  const two = () => { let b = R(2, 8), d = R(3, 9); while (b === d) d = R(3, 9); let a = R(1, b - 1), c = R(1, d - 1); return [a, b, c, d]; };
  add(5, 1, '분모가 다른 분수의 덧셈과 뺄셈', () => {
    let [a, b, c, d] = two(); const s = `{${a}/${b}}`, t = `{${c}/${d}}`, diff = a * d - c * b;
    if (diff === 0 || R(0, 1)) return fracQ(`${s} + ${t} = ?`, a * d + c * b, b * d, [[a + c, b + d]]);
    return diff > 0 ? fracQ(`${s} - ${t} = ?`, diff, b * d, [[a * d + c * b, b * d]]) : fracQ(`${t} - ${s} = ?`, -diff, b * d, [[a * d + c * b, b * d]]);
  });
  add(5, 2, '수의 범위와 어림하기', () => {
    const n = R(1201, 9899), pl = [['십', 10], ['백', 100], ['천', 1000]][R(0, 2)], [w, u] = pl;
    return one(() => num(`${n}을 올림하여 ${w}의 자리까지 나타내면?`.replace(/^(\d+)을/, (_, x) => x + eul(x)), Math.ceil(n / u) * u),
      () => num(`${n}을 버림하여 ${w}의 자리까지 나타내면?`.replace(/^(\d+)을/, (_, x) => x + eul(x)), Math.floor(n / u) * u),
      () => num(`${n}을 반올림하여 ${w}의 자리까지 나타내면?`.replace(/^(\d+)을/, (_, x) => x + eul(x)), Math.round(n / u) * u),
      () => { const a = R(5, 40), k = R(3, 9), i = R(0, 3), t = [['이상', '이하', k + 1], ['이상', '미만', k], ['초과', '이하', k], ['초과', '미만', k - 1]][i]; return num(`${a} ${t[0]} ${a + k} ${t[1]}인 자연수는 모두 몇 개일까요?`, t[2]); });
  });
  add(5, 2, '분수의 곱셈', () => {
    const [a, b, c, d] = two();
    return one(() => fracQ(`{${a}/${b}} × {${c}/${d}} = ?`, a * c, b * d, [[a * d, b * c], [a + c, b + d]]),
      () => { const k = R(2, 9); return fracQ(`{${a}/${b}} × ${k} = ?`, a * k, b, [[a, b * k]]); });
  });
  add(5, 2, '소수의 곱셈', () => {
    const a = R(2, 9), b = R(12, 48);
    return one(() => num(`${de(b, 1)} × ${a} = ?`, +de(a * b, 1)), () => num(`${de(a, 1)} × ${de(b, 1)} = ?`, +de(a * b, 2)), () => num(`${b} × ${de(a, 1)} = ?`, +de(a * b, 1)));
  });
  add(6, 1, '(분수) ÷ (자연수)', () => {
    const [a, b] = two(), k = R(2, 7);
    return one(() => fracQ(`{${a}/${b}} ÷ ${k} = ?`, a, b * k, [[a * k, b], [a, b + k]]), () => { const n = R(2, 9), m = R(3, 9); return fracQ(`${n} ÷ ${m} = ?`, n, m, [[m, n]]); });
  });
  add(6, 1, '(소수) ÷ (자연수)', () => {
    const k = R(2, 9), q = R(12, 98), p = R(1, 2);
    return num(`${de(q * k, p)} ÷ ${k} = ?`, +de(q, p));
  });
  add(6, 1, '비와 비율', () => {
    const b = [4, 5, 10, 20, 25, 50][R(0, 5)], a = R(1, b - 1), pc = a * 100 / b;
    return one(() => num(`비 ${a} : ${b}의 비율을 백분율로 나타내면 몇 %일까요?`, pc), () => num(`비 ${a} : ${b}의 비율을 소수로 나타내면?`, +de(pc, 2)),
      () => { const n = R(2, 9) * 100, p = R(1, 9) * 10; return num(`${n}원의 ${p}%는 몇 원일까요?`, n * p / 100); });
  });
  add(6, 2, '(분수) ÷ (분수)', () => {
    const [a, b, c, d] = two();
    return one(() => fracQ(`{${a}/${b}} ÷ {${c}/${d}} = ?`, a * d, b * c, [[a * c, b * d], [b * c, a * d]]), () => { const k = R(2, 8); return fracQ(`${k} ÷ {${c}/${d}} = ?`, k * d, c, [[k * c, d]]); });
  });
  add(6, 2, '(소수) ÷ (소수)', () => {
    const b = R(2, 9), q = R(3, 48);
    return one(() => num(`${de(b * q, 1)} ÷ ${de(b, 1)} = ?`, q), () => num(`${de(b * q, 2)} ÷ ${de(b, 1)} = ?`, +de(q, 1)), () => { const c = R(11, 29), k = R(2, 9); return num(`${de(c * k, 2)} ÷ ${de(c, 2)} = ?`, k); });
  });
  add(6, 2, '비례식과 비례배분', () => {
    const a = R(1, 5), b = a + R(1, 4), k = R(2, 9);
    return one(() => num(`${a} : ${b} = ${a * k} : □ 에서 □는?`, b * k), () => num(`${a} : ${b} = □ : ${b * k} 에서 □는?`, a * k),
      () => num(`눈송이 ${(a + b) * k}개를 형과 동생이 ${b} : ${a}로 나누면 형은 몇 개를 가질까요?`.replace(/(\d)로 나/, (_, n) => n + ({ 3: '으로', 6: '으로', 0: '으로' }[n] || '로') + ' 나'), b * k));
  });

  // 3학년 2학기 '분수와 소수'. 저장된 단원 번호가 밀리지 않게 맨 뒤에 더한다.
  // 유형은 교과서 차시(분수로 나타내기, 분수만큼, 진분수·가분수·대분수, 크기 비교, 소수)를 따르고 숫자와 문장은 새로 만든다.
  const im = (n, d) => fr(n, d, false, false), mx = (n, d) => fr(n, d, false, true);
  const cmp = (q, a, b) => ({ q: `${q} 에서 ○에 알맞은 것은?`, kind: 'choice', answer: a > b ? '&gt;' : a < b ? '&lt;' : '=', choices: ['&gt;', '=', '&lt;'] });
  const eun = (n) => ('013678'.includes(String(n).slice(-1)) ? '은' : '는');
  add(3, 2, '분수', () => {
    const d = R(3, 12), k = R(2, 8), w = d * k, a = R(2, d - 1);
    const [thing, unit, verb] = [['귤', '개', '먹었어요'], ['연필', '자루', '동생에게 주었어요'], ['색종이', '장', '썼어요'], ['구슬', '개', '친구에게 주었어요'], ['딱지', '장', '잃어버렸어요'], ['쿠키', '개', '나누어 주었어요']][R(0, 5)];
    const [what, len] = [['색 테이프', 'm'], ['리본', 'cm'], ['산책길', 'km'], ['털실', 'm']][R(0, 3)];
    return one(
      () => pickFrom(`구슬 ${w}개를 ${k}개씩 묶었어요. ${a * k}개는 전체의 얼마인지 묶음 수로 나타내면?`, im(a, d), [[a, d + 1], [d - a, d], [a, k], [a + 1, d + 2], [1, d], [a, d + 3]].map((x) => im(...x))),
      () => num(`${w}의 {1/${d}}은 얼마일까요?`, k),
      () => num(`${w}의 {${a}/${d}}${eun(a)} 얼마일까요?`, a * k),
      () => num(`${what} ${w} ${len}의 {${a}/${d}}만큼은 몇 ${len}일까요?`, a * k),
      () => num(`${thing} ${w}${unit}의 {${a}/${d}}만큼을 ${verb}. 몇 ${unit}일까요?`, a * k),
      () => num(`${thing} ${w}${unit}의 {${a}/${d}}만큼을 ${verb}. 남은 것은 몇 ${unit}일까요?`, w - a * k),
      () => num(`{1/${d}}이 ${a}개이면 {□/${d}}예요. □는?`, a),
      () => { const g = R(1, 6), r = R(1, d - 1); return num(`${mx(d * g + r, d)}${eun(r)} {1/${d}}이 몇 개일까요?`, d * g + r); },
      () => num(`{${d + a}/${d}}${eun(d + a)} {1/${d}}이 몇 개일까요?`, d + a),
      () => { const x = R(4, 9), im1 = im(x + R(0, 5), x), ps = mix([[1, 3], [2, 5], [3, 7], [5, 8], [4, 9], [7, 10]]).slice(0, 3); return pickFrom('다음 중 가분수는 어느 것일까요?', im1, ps.map((p) => im(...p))); },
      () => { const n = d * R(1, 6) + R(1, d - 1); return pickFrom(`${im(n, d)}${eul(n)} 대분수로 나타내면?`, mx(n, d), [n + 1, n - 1, n + d, n - d, n + 2, n + d + 1].filter((x) => x > d && x % d).map((x) => mx(x, d))); },
      () => { const g = R(1, 6), r = R(1, d - 1), n = d * g + r; return pickFrom(`${mx(n, d)}${eul(r)} 가분수로 나타내면?`, im(n, d), [g + r, g * r, n + 1, n - 1, n + d, n + 2, n + 3].filter((x) => x > 0 && x % d).map((x) => im(x, d))); },
      () => { const x = d + R(1, 12), y = R(0, 5) ? x + R(-3, 3) : x; return cmp(`${im(x, d)} ○ ${im(y, d)}`, x, y); },
      () => { const x = d * R(1, 4) + R(1, d - 1), y = R(0, 4) ? d * R(1, 4) + R(1, d - 1) : x; return cmp(`${im(x, d)} ○ ${mx(y, d)}`, x, y); },
      () => { const x = d * R(1, 5) + R(1, d - 1), y = d * R(1, 5) + R(1, d - 1); return cmp(`${mx(x, d)} ○ ${mx(y, d)}`, x, y); },
      () => { const x = R(2, 15), y = x + R(1, 6); return R(0, 1) ? cmp(`{1/${x}} ○ {1/${y}}`, 1 / x, 1 / y) : cmp(`{1/${y}} ○ {1/${x}}`, 1 / y, 1 / x); });
  });
  add(3, 2, '소수', () => {
    const w = R(0, 3) ? R(1, 9) : R(10, 29), t = R(1, 9), n = w * 10 + t, v = +de(n, 1);
    return one(() => num(`{${w} ${t}/10}${eul(t)} 소수로 나타내면?`, v), () => num(`0.1이 ${n}개이면 얼마일까요?`, v), () => num(`${v}${eun(t)} 0.1이 몇 개일까요?`, n),
      () => num(`${n} mm는 몇 cm일까요?`, v), () => num(`${w}과 ${de(t, 1)}만큼인 수를 소수로 쓰면?`.replace(/^(\d*[2459])과/, '$1와'), v),
      () => num(`${v} cm는 몇 mm일까요?`, n), () => num(`{${t}/10}${eul(t)} 소수로 나타내면?`, +de(t, 1)), () => num(`{1/10}이 ${n}개인 수를 소수로 쓰면?`, v),
      () => { const m = R(11, 99); return cmp(`${mx(n, 10)} ○ ${de(m % 10 ? m : m + 1, 1)}`, n, m % 10 ? m : m + 1); },
      () => { const m = R(0, 5) ? (R(0, 1) ? n + R(-4, 4) : R(11, 299)) : n; return cmp(`${v} ○ ${de(m, 1)}`, n, m); });
  });

  // ---------- 문제 단계(1~10) ----------
  // 수의 크기, 받아올림과 받아내림, 식의 길이로 어려운 정도를 어림한다.
  const TOP = 10;
  function carries(a, b, minus) { let c = 0, k = 0; while (a > 0 || b > 0) { const x = a % 10, y = b % 10; c = minus ? (x - y - c < 0 ? 1 : 0) : (x + y + c > 9 ? 1 : 0); k += c; a = Math.floor(a / 10); b = Math.floor(b / 10); } return k; }
  function score(p) {
    const q = p.q, ns = (q.match(/\d+(?:\.\d+)?/g) || []).map((x) => +x.replace('.', '').replace(/0+$/, '') || 0); let s = 0;
    for (const n of ns) { s += Math.log2(1 + n); for (const d of String(n)) if (+d > 5) s += 0.25; }
    for (const m of q.matchAll(/(\d+(?:\.\d+)?) ([+-]) (\d+(?:\.\d+)?)/g)) { const f = Math.max(...[m[1], m[3]].map((x) => (x.split('.')[1] || '').length)); s += 1.6 * carries(Math.round(m[1] * 10 ** f), Math.round(m[3] * 10 ** f), m[2] === '-'); }
    s += (q.match(/ [+\-×÷] /g) || []).length * 0.6 + (/\(/.test(q) ? 0.8 : 0) + (/□/.test(q) ? 0.8 : 0) + (/남은|나머지|어떤 수/.test(q) ? 1.2 : 0) + (/[가-힣]{2,} .*[가-힣]{2,}/.test(q) ? 0.6 : 0);
    if (p.kind === 'num') s += 0.5 * Math.log2(1 + Math.abs(+String(p.answer).replace('.', '')));
    return s;
  }
  const lines = {}; // 단원마다 300문제를 뽑아 쉬운 것부터 줄 세운 점수
  function make(id, level) {
    const u = U.find((x) => x.id === id) || U[0], L = Math.max(1, Math.min(TOP, level || 1)), t = (L - 1) / (TOP - 1);
    const line = lines[u.id] || (lines[u.id] = Array.from({ length: 300 }, () => score(u.gen())).sort((a, b) => a - b));
    const lo = L === 1 ? -Infinity : line[Math.floor(299 * 0.68 * t)], hi = L === TOP ? Infinity : line[Math.floor(299 * (0.32 + 0.68 * t))]; let best = null, gap = Infinity;
    for (let i = 0; i < 80; i++) { const p = u.gen(), s = score(p), d = s < lo ? lo - s : s > hi ? s - hi : 0; if (d < gap) { gap = d; best = p; } if (!d) break; }
    best.u = u.id; best.lv = L; return best;
  }

  root.Units = { list: U, byId: (id) => U.find((u) => u.id === id), make, score, TOP };
})(globalThis);
