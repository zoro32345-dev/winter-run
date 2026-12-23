// 학급 링크를 QR 그림으로 바꾼다. 78글자까지의 주소만 쓰므로 한 가지 크기(4판, 33칸)로 고정했다.
(function (root) {
  const N = 33, DATA = 80, EC = 20;
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  function cells(text) {
    const bytes = [...new TextEncoder().encode(text)]; if (bytes.length > 78) return null;
    let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join('') + '0000';
    const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
    let gen = [1]; for (let i = 0; i < EC; i++) { const next = Array(gen.length + 1).fill(0); gen.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); gen = next; }
    const rem = [...data, ...Array(EC).fill(0)]; for (let i = 0; i < DATA; i++) { const f = rem[i]; if (f) gen.forEach((c, j) => { rem[i + j] ^= mul(c, f); }); }
    bits = [...data, ...rem.slice(DATA)].map((b) => b.toString(2).padStart(8, '0')).join('') + '0000000';
    const m = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = v ? 1 : 0; };
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([r, c]) => { for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const d = Math.max(Math.abs(i - 3), Math.abs(j - 3)); set(r + i, c + j, d !== 2 && d < 4); } });
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(26 + i, 26 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
    for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const f = 0b111011111000100; // 오류 복구 L, 무늬 0번
    for (let i = 0; i < 15; i++) {
      const v = (f >> i) & 1;
      set(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, v); set(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, v);
    }
    set(N - 8, 8, 1);
    let k = 0, up = true;
    for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (m[r][x] === null) m[r][x] = +bits[k++] ^ ((r + x) % 2 === 0 ? 1 : 0); } up = !up; }
    return m;
  }
  root.QR = { svg(text) { const m = cells(text); if (!m) return ''; let d = ''; m.forEach((row, r) => row.forEach((v, c) => { if (v) d += `M${c + 4} ${r + 4}h1v1h-1z`; })); return `<svg class="qr" viewBox="0 0 ${N + 8} ${N + 8}" role="img" aria-label="우리 반 링크 QR" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${N + 8}v${N + 8}H0z"/><path fill="#000" d="${d}"/></svg>`; }, cells };
})(window);
