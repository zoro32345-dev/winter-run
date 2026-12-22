// 순위 담당. 점수는 한 밤이 끝날 때만 보내고, 순위는 1분에 한 번까지만 새로 불러온다.
(function (root) {
  const cfg = root.RANK_CONFIG || {}, cache = {};
  const on = () => !!(cfg.url && cfg.key);
  async function rpc(name, body) {
    const r = await fetch(`${cfg.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('rank ' + r.status);
    return r.json();
  }
  const list = async (kind, grade) => {
    const id = kind + grade, hit = cache[id];
    if (hit && Date.now() - hit.t < 60000) return hit.v;
    const v = await rpc(kind === 'class' ? 'winter_rank_class' : 'winter_rank_person', { p_grade: grade || null });
    cache[id] = { t: Date.now(), v }; return v;
  };
  root.Rank = {
    on, list,
    tree: async (code) => { const hit = cache['tree' + code]; if (hit && Date.now() - hit.t < 60000) return hit.v; const v = +(await rpc('winter_tree', { p_code: code })) || 0; cache['tree' + code] = { t: Date.now(), v }; return v; },
    find: (code) => rpc('winter_find_class', { p_code: code }),
    send: (x) => rpc('winter_submit', { p_code: x.code, p_no: x.no, p_score: Math.min(100000, Math.round(x.score)), p_night: Math.min(1000, x.night), p_right: x.right }),
  };
})(window);
