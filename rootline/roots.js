// Root systems: every district's passengers travel to one airport, and lines that go the same way grow together.
// It is a branched transport problem: moving many people along one line costs less per head than along many lines.
(() => {
const DATA = window.DATA, q = Math.PI / 180, KX = 111.2 * Math.cos(51 * q), KY = 111.2, xy = (lat, lon) => [lon * KX, lat * KY];
let G = null;
// A slightly irregular net of points over Germany, so that the lines look grown and not ruled
const net = () => {
  if (G) return G; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, D = DATA.live.d.map(d => xy(d[1], d[2])), P = [], step = 15.5;
  for (let y = 47.2 * KY, j = 0; y < 55.1 * KY; y += step * .866, j++) for (let x = 5.8 * KX + (j % 2) * step / 2; x < 15.1 * KX; x += step) { const p = [x + (rnd() - .5) * step * .75, y + (rnd() - .5) * step * .75]; if (D.some(d => (d[0] - p[0]) ** 2 + (d[1] - p[1]) ** 2 < 900)) P.push(p); }
  const E = P.map(() => []); for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d < step * 1.75) { const e = { d: d * (.8 + rnd() * .4), f: 0 }; E[i].push([j, e]); E[j].push([i, e]); } }
  const near = p => { let m = 1e9, r = 0; P.forEach((o, i) => { const d = (o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2; if (d < m) { m = d; r = i; } }); return r; };
  return G = { P, E, near, D, at: D.map(near) };
};
const dijkstra = (E, root, n) => { const dist = new Float64Array(n).fill(1e18), up = new Int32Array(n).fill(-1), via = Array(n), order = [], done = new Uint8Array(n), H = [[0, root]]; dist[root] = 0;
  const push = x => { let i = H.push(x) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; };
  while (H.length) { const [d, i] = pop(); if (done[i]) continue; done[i] = 1; order.push(i); for (const [j, e] of E[i]) { const v = d + e.c; if (v < dist[j]) { dist[j] = v; up[j] = i; via[j] = e; push([v, j]); } } } return { up, via, order }; };
// F: passengers per district. Returns lines from the finest tip to the trunk: points [x, y, flow, distance to the airport], in km
const grow = (F, lat, lon, cut = .0005) => {
  const { P, E, near, D, at } = net(), n = P.length, A = xy(lat, lon), root = near(A), T = F.reduce((a, b) => a + b, 0), EDGES = new Set(E.flat().map(x => x[1])); let t, fl;
  for (const e of EDGES) { e.f = 0; e.c = e.d; }
  for (let k = 0; k < 7; k++) { t = dijkstra(E, root, n); fl = new Float64Array(n); F.forEach((v, i) => fl[at[i]] += v); for (let i = t.order.length - 1; i > 0; i--) fl[t.up[t.order[i]]] += fl[t.order[i]];
    const now = new Map(); for (let i = 1; i < t.order.length; i++) now.set(t.via[t.order[i]], fl[t.order[i]]); for (const e of EDGES) { e.f = e.f * .45 + (now.get(e) || 0) / T * .55; e.c = e.d * (.0025 + e.f) ** -.47; } }
  const live = i => fl[i] > T * cut, kids = P.map(() => []), Q = P.map(p => [...p]), len = new Float64Array(n); Q[root] = A;
  for (const i of t.order) if (i !== root && live(i)) kids[t.up[i]].push(i);
  kids.forEach(k => k.sort((a, b) => fl[b] - fl[a]));
  for (let r = 0; r < 4; r++) for (const i of t.order) if (i !== root && live(i) && kids[i].length) { const u = Q[t.up[i]], k = Q[kids[i][0]]; Q[i] = [Q[i][0] * .4 + (u[0] + k[0]) * .3, Q[i][1] * .4 + (u[1] + k[1]) * .3]; }
  for (const i of t.order) if (i !== root && live(i)) len[i] = len[t.up[i]] + Math.hypot(Q[i][0] - Q[t.up[i]][0], Q[i][1] - Q[t.up[i]][1]);
  const L = []; const walk = (start, from) => { const c = from >= 0 ? [from, start] : [start]; let i = start; while (kids[i].length) { kids[i].slice(1).forEach(k => walk(k, i)); i = kids[i][0]; c.push(i); } if (c.length < 2) return; const pt = c.map((j, m) => [Q[j][0], Q[j][1], fl[m ? j : c[1]] / T, len[j]]), S = [], N = 3;
    for (let a = 0; a < pt.length - 1; a++) { const p0 = pt[Math.max(0, a - 1)], p1 = pt[a], p2 = pt[a + 1], p3 = pt[Math.min(pt.length - 1, a + 2)]; for (let s = 0; s < N; s++) { const u = s / N, u2 = u * u, u3 = u2 * u, h = z => .5 * (2 * p1[z] + (p2[z] - p0[z]) * u + (2 * p0[z] - 5 * p1[z] + 4 * p2[z] - p3[z]) * u2 + (3 * p1[z] - p0[z] - 3 * p2[z] + p3[z]) * u3); S.push([h(0), h(1), p1[2] + (p2[2] - p1[2]) * u, p1[3] + (p2[3] - p1[3]) * u]); } } S.push(pt.at(-1)); L.push(S.reverse()); };
  const top = kids[root]; top.forEach(k => walk(k, root)); return L;
};
const memo = new Map(), keep = (key, F, lat, lon, cut) => { if (!memo.has(key)) memo.set(key, grow(F, lat, lon, cut)); return memo.get(key); };
const geo = p => [p[1] / KY, p[0] / KX];
// The same root system as a flat drawing
const svg = (L, lat, lon, o = {}) => { const x0 = 5.6 * KX, y1 = 55.25 * KY, W = 15.2 * KX - x0, H = y1 - 47.1 * KY, X = p => (p[0] - x0).toFixed(1) + ' ' + (y1 - p[1]).toFixed(1), B = {}; const top = Math.max(...L.map(l => l.at(-1)[2]));
  for (const l of L) for (let i = 0; i < l.length - 1; i++) { const w = Math.max(0, Math.min(11, Math.round(11 * (l[i][2] / top) ** .5))); let b = B[w] ??= [], e = b.at(-1); if (e && e.l === l && e.i === i) { e.d += 'L' + X(l[i + 1]); e.i = i + 1; } else b.push({ l, i: i + 1, d: 'M' + X(l[i]) + 'L' + X(l[i + 1]) }); }
  const a = xy(lat, lon), hue = w => { const u = w / 11, m = (x, y) => Math.round(x + (y - x) * u); return `rgb(${m(255, 255)},${m(84, 208)},${m(122, 118)})`; };
  return `<svg class="roots" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" aria-hidden="true">${o.land ? `<path class="land" d="${DATA.geo.de.map(r => 'M' + r.map(([lo, la]) => X(xy(la, lo))).join('L') + 'Z').join('')}"/>` : ''}${Object.entries(B).map(([w, b]) => `<path d="${b.map(e => e.d).join('')}" style="--c:${hue(+w)};--w:${(1.3 + w * w * .115 + w * .32).toFixed(1)}"/>`).join('')}<circle cx="${(a[0] - x0).toFixed(1)}" cy="${(y1 - a[1]).toFixed(1)}" r="13"/></svg>`; };
window.Roots = { grow, keep, svg, geo };
})();
