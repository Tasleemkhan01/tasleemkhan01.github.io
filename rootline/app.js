(() => {
const M = DATA.live, PAIRS = DATA.pairs, $ = i => document.getElementById(i);
const f = n => Math.round(n).toLocaleString('en-GB'), rd = v => f(v < 1e4 ? Math.round(v / 100) * 100 : Math.round(v / 1000) * 1000), sum = a => a.reduce((x, y) => x + y, 0);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, q = Math.PI / 180, PINK = '#ff5c7c';
const C = ['TR', 'PL', 'RO', 'BG', 'XK', 'RS', 'BA', 'MK', 'MA'], ORD = ['PL', 'RO', 'BG', 'RS', 'XK', 'MK', 'BA', 'MA', 'TR'], ix = c => 3 + ORD.indexOf(c);
const N = { PL: ['Poland', 50.9, 19.6], RO: ['Romania', 44.6, 26], BG: ['Bulgaria', 42.6, 24.6], RS: ['Serbia', 44.7, 20.4], XK: ['Kosovo', 42.6, 21], MK: ['North Macedonia', 41.4, 21.9], BA: ['Bosnia', 43.9, 18], MA: ['Morocco', 33.8, -6.4], TR: ['Turkey', 41, 29] };
const G = { PL: 0, MA: 2, TR: 3 }, HUB = ['FRA', 'MUC'], ERR = { XK: 1.57, MK: 1.79, BA: 2.4 }, SEATS = 189 * 2 * 52 * .8;
// Half of the back-tested routes carried between 0.70 and 1.55 times the prediction. Three countries were worse, so they get wider ranges
const LOW = .7006, HIGH = 1.5503, span = (c, v) => ERR[c] ? [v / ERR[c], v * ERR[c]] : [v * LOW, v * HIGH], range = (c, v) => span(c, v).map(rd).join(' to ');
// Countries added after the 2024 Eurostat data, from public route lists read in December 2026. Holiday airports are left out
const NEW = { HHN: ['XK', 'BA'], BER: ['XK', 'BA'], CGN: ['XK', 'RO', 'RS'], DUS: ['RO', 'BG', 'BA', 'MA'], HAM: ['BG', 'XK', 'RS', 'BA', 'MK'], HAJ: ['RS'], FKB: ['XK'], NUE: ['RS', 'MA'], STR: ['BG', 'BA', 'MK'], NRN: ['PL', 'BA'] }, added = (a, c) => !!NEW[a]?.includes(c);
// Five airports had no diaspora flights in 2024, so the model could not be tested there
M.ap = M.ap.filter(a => !['DRS', 'ERF', 'PAD', 'RLG', 'SCN'].includes(a[0]));
const A = Object.fromEntries(M.ap.map(a => [a[0], a])), ll = a => [A[a][2], A[a][3]], to = c => [N[c][1], N[c][2]];
const km = (a, o, b, p) => 12742 * Math.asin(Math.sqrt(Math.sin((b - a) * q / 2) ** 2 + Math.cos(a * q) * Math.cos(b * q) * Math.sin((p - o) * q / 2) ** 2));
const D = {}; for (const a in A) D[a] = M.d.map(d => km(A[a][2], A[a][3], d[1], d[2]));
// Same model as the back-test: trips per person x people x this airport's share against all airports serving the country
const flow = (a, c) => { const T = Math.exp(M.p[G[c] ?? 1]), L = Math.exp(M.p[4]), O = Math.exp(M.p[5]), s = { [a]: [1], ...M.sup[c] }, m = M.mult[ORD.indexOf(c)];
  return M.d.map((d, i) => { let den = O, w = 0; for (const k in s) { const v = s[k][0] ** M.p[6] * Math.exp(-D[k][i] / L); den += v; if (k === a) w = v; } return 2 * T * d[ix(c)] * m * w / den; }); };
// Share of a new route's passengers who fly from another airport today, not people who would otherwise stay at home
const rival = (a, c) => { const L = Math.exp(M.p[4]), O = Math.exp(M.p[5]), s = M.sup[c]; let all = 0, extra = 0; M.d.forEach((d, i) => { let den = O; for (const k in s) if (k !== a) den += s[k][0] ** M.p[6] * Math.exp(-D[k][i] / L); const w = Math.exp(-D[a][i] / L), n = d[ix(c)]; all += n * w / (den + w); extra += n * (O / den - O / (den + w)); }); return 1 - extra / all; };
const tween = (el, v, fmt = rd) => { const from = el._v || 0, t0 = performance.now(); el._v = v; cancelAnimationFrame(el._r); if (still) { el.textContent = fmt(v); return; } const go = t => { const u = Math.min(1, Math.max(0, (t - t0) / 1400)), e = 1 - (1 - u) ** 4; el.textContent = u < 1 ? f(from + (v - from) * e) : fmt(v); if (u < 1) el._r = requestAnimationFrame(go); }; el._r = requestAnimationFrame(go); };

// If WebGL is missing, a still picture stands in and everything else keeps working
const none = box => { box.classList.add('nogl'); return { to: {}, look() {}, flows() {}, routes() {}, labels() {}, traffic() {}, people() {}, kick() {}, at() {}, cv: box.querySelector('canvas') }; };
const make = id => { try { return new Globe($(id)); } catch (e) { return none($(id)); } };
const wide = () => innerWidth > 1080;

// Story
const sky = make('sky'), LINKS = []; for (const c of C) for (const a in M.sup[c]) LINKS.push({ from: ll(a), to: to(c), w: Math.sqrt(M.sup[c][a][1] / 2e6) }); sky.traffic(LINKS);
const FHT = flow('HHN', 'TR'); let opened = false, scene = '', com = 'TR';
const today = () => { const s = M.sup.TR, L = Math.exp(M.p[4]), r = {}; for (const k of ['FRA', 'CGN', 'DUS', 'STR']) r[k] = []; M.d.forEach((d, i) => { let den = Math.exp(M.p[5]); const w = {}; for (const k in s) den += w[k] = s[k][0] ** M.p[6] * Math.exp(-D[k][i] / L); for (const k in r) r[k].push(D.HHN[i] <= 100 ? d[ix('TR')] * w[k] / den : 0); }); return Object.entries(r).map(([a, F]) => ({ to: ll(a), F, col: '#ffc98a' })); };
const card = s => document.querySelector(`[data-s=${s}]>div`).offsetHeight;
const free = s => (W, H) => wide() ? [70, W * .03, 40, W * .47] : [64, 10, Math.min(H * .66, card(s) + 30), 10];
const dest = (c, pri = 1) => ({ id: 'd' + c, lat: N[c][1], lon: N[c][2], text: N[c][0], cls: 'dest', pri }), ap = (a, cls = '', text = '', pri = 0) => ({ id: a, lat: A[a][2], lon: A[a][3], text, cls, pri });
const VIEW = {
  traffic: () => ({ box: wide() ? [-6, 34, 31, 55] : [-8, 33, 31, 55], pad: (W, H) => wide() ? [70, W * .02, 0, W * .3] : [70, 6, card('traffic') * .78, 6], tilt: 34, head: wide() ? 8 : 4 }),
  people: () => ({ box: [5.800, 47.300, 15.100, 55], pad: free('people'), tilt: 52, head: -14, zoom: 1.1 }),
  today: () => ({ box: [5.700, 48.500, 9.900, 51.500], pad: free('today'), tilt: 44, head: 10 }),
  open: () => ({ box: [5, 39, 31, 54], pad: free('open'), tilt: 40, head: 22, zoom: .84 })
};
const stage = (s, ms) => { const key = s === 'open' && !opened ? 'shut' : s; if (key === scene) return; const was = scene; scene = key; const v = key === 'shut' ? 'today' : key;
  sky.to = { traffic: +(v === 'traffic'), people: +(v === 'people'), flow: +(v === 'today' || v === 'open') };
  if (v === 'traffic') { sky.routes([]); sky.labels((wide() ? C : ['TR', 'PL', 'MA', 'RO']).map((c, i) => dest(c, 9 - i))); }
  if (v === 'people') { sky.routes([]); sky.labels([]); sky.people(ix(com)); }
  if (v === 'today') { sky.routes([]); if (was !== 'today' && was !== 'shut') sky.flows(today()); sky.labels([ap('HHN', 'me', 'Frankfurt-Hahn', 5), ap('FRA', 'low', 'Frankfurt', 4), ap('CGN', '', 'Cologne/Bonn', 3), ap('DUS', '', 'Düsseldorf', 2), ap('STR', '', 'Stuttgart', 1)]); }
  if (v === 'open') { sky.flows([{ to: ll('HHN'), F: FHT, col: PINK }]); sky.routes([{ key: 'HHNTR', from: ll('HHN'), to: to('TR') }]); sky.labels([ap('HHN', 'me', 'Frankfurt-Hahn', 5), dest('TR', 4)]); }
  sky.look(VIEW[v === 'today' && s === 'open' ? 'today' : v](), ms ?? (v === 'open' ? 3400 : 2600)); };
// Open high above the Atlantic, then come down to Europe
sky.look({ box: [-75, -30, 40, 70], pad: () => [0, 0, 0, 0], tilt: 0, head: 0 }, 0); if (sky.cv) { const start = () => sky.W ? stage('traffic', 4200) : requestAnimationFrame(start); if (sky.r) requestAnimationFrame(start); else scene = 'x'; }
const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && scene) stage(e.target.dataset.s); }, { rootMargin: '-60% 0px -39% 0px' }); document.querySelectorAll('.step').forEach(s => seen.observe(s));
$('chips').innerHTML = C.map(c => `<button data-c="${c}">${N[c][0]}</button>`).join('');
const choose = c => { com = c; document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c)); const k = ix(c), t = [...M.d].sort((a, b) => b[k] - a[k]).slice(0, 3).map(d => d[0].replace('Regionalverband ', '')); tween($('cn'), sum(M.d.map(d => d[k])), f); $('ct').textContent = `citizens of ${N[c][0]} live in Germany (Census 2022), most of them in ${t[0]}, ${t[1]} and ${t[2]}.`; if (scene === 'people') sky.people(k); };
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.c); }); choose('TR');
$('ob').addEventListener('click', () => { opened = !opened; $('on').style.visibility = opened ? '' : 'hidden'; $('ob').textContent = opened ? 'Switch it off again' : 'Open Hahn to Turkey';
  if (opened) { tween($('on'), sum(FHT)); $('ot').textContent = 'That is how many passengers a year the model expects, enough for about 4 flights a week. That is the middle estimate. The range is 47,000 to 103,000.'; } else { $('on')._v = 0; $('ot').textContent = 'One flight from Hahn to Turkey. Press the button and see who comes.'; }
  stage('open'); });

// Playground
const saved = window.claude?.hot?.data || {}, st = { a: A[saved.a] && !HUB.includes(saved.a) ? saved.a : 'HHN', c: saved.c, on: saved.on || [] }; window.claude?.hot?.snapshot?.(() => st);
const map = make('map'); map.to = { traffic: 0, people: 0, flow: 1 }; let rows = [], hov = null;
$('ap').innerHTML = M.ap.filter(a => !HUB.includes(a[0])).sort((a, b) => a[1].localeCompare(b[1])).map(a => `<option value="${a[0]}">${a[1]} (${a[0]})</option>`).join('');
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const flap = (el, txt, n, right, delay = 0) => { txt = txt.toUpperCase(); txt = right ? txt.padStart(n) : txt.padEnd(n); if (el.children.length !== n) el.innerHTML = '<b></b>'.repeat(n); clearInterval(el._t); const cs = [...el.children]; if (still) { cs.forEach((c, i) => c.textContent = txt[i]); return; }
  const t0 = performance.now() + delay; el._t = setInterval(() => { const t = performance.now() - t0; if (t < 0) return; let left = 0; cs.forEach((c, i) => { if (t > 180 + i * 42) c.textContent = txt[i]; else { left = 1; c.textContent = txt[i] === ' ' && !c.textContent.trim() ? ' ' : AZ[Math.random() * 36 | 0]; } }); if (!left) clearInterval(el._t); }, 55); };
const paint = () => $('rows').querySelectorAll('.row').forEach(b => { const r = rows.find(r => r.k === b.dataset.c), on = st.on.includes(r.k); b.className = 'row ' + (r.s || r.n ? 'old' : on ? 'on' : 'new'); b.setAttribute('aria-current', r.k === st.c); b.querySelector('.tag').textContent = r.s ? 'Flew in 2024' : r.n ? 'Since 2024' : on ? 'Opened' : 'Open'; b.setAttribute('aria-label', r.n ? `${N[r.k][0]}, added since 2024` : `${N[r.k][0]}, ${rd(r.v)} passengers a year, ${r.s ? 'flew in 2024' : on ? 'opened, press to close' : 'press to open'}`); });
const topOf = (F, n = 3) => { const t = F.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => M.d[x[1]][0].replace('Regionalverband ', '')); return t.slice(0, -1).join(', ') + ' and ' + t.at(-1); };
const wk = v => { const w = v / SEATS; return w < 1 ? 'less than one flight a week' : Math.round(w) === 1 ? 'about one flight a week' : `about ${Math.round(w)} flights a week`; };
const marks = () => map.labels([...M.ap.map(a => ap(a[0], a[0] === st.a ? 'me' : HUB.includes(a[0]) ? 'off' : '', a[0] === st.a || a[0] === hov ? a[1] : '', a[0] === st.a ? 9 : 8)), ...[...new Set([st.c, ...st.on, ...rows.filter(x => x.s || x.n).map(x => x.k)])].map(c => dest(c, c === st.c ? 7 : 1))]);
const show = () => { paint(); const r = rows.find(r => r.k === st.c), F = flow(st.a, st.c), tot = sum(F), nm = A[st.a][1], tn = N[st.c][0];
  map.flows([{ to: ll(st.a), F, col: PINK }]); map.routes([...rows.filter(x => x.s || x.n).map(x => ({ key: st.a + x.k, from: ll(st.a), to: to(x.k), old: 1 })), ...st.on.map(c => ({ key: st.a + c, from: ll(st.a), to: to(c) }))]); marks();
  const b = [5.500, 47, 15.300, 55.200]; if (st.on.includes(st.c) || r.s || r.n) { b[0] = Math.min(b[0], N[st.c][2] - 1); b[1] = Math.min(b[1], N[st.c][1] - 1.500); b[2] = Math.max(b[2], N[st.c][2] + 2); }
  map.look({ box: b, pad: (W, H) => wide() ? [90, W * .04, Math.min(H * .4, 390), Math.min(W * .47, 640)] : [28, 12, 30, 12], tilt: wide() ? 36 : 28, head: 4 }, 2200);
  $('what').textContent = r.s ? `${nm} had flights to ${tn} in 2024. ${rd(r.v)} people used them. The model says ${rd(tot)}.` : r.n ? `${nm} has added flights to ${tn} since the 2024 data, so this gap is already being filled. There is no full year of passenger numbers yet.` : `${tn} from ${nm}: ${rd(tot)} passengers a year (range ${range(st.c, tot)}), ${wk(tot)}. Most come from ${topOf(F)}.${st.c === 'BA' ? ' Treat this one with care: the model was too high in all four Bosnia tests.' : ''}`;
  const S = sum(rows.filter(x => st.on.includes(x.k)).map(x => x.v)), miss = rows.filter(x => !x.s && !x.n).length; tween($('sum'), S); $('sumt').textContent = st.on.length ? `passengers a year on ${st.on.length === 1 ? 'one new route' : st.on.length + ' new routes'}, ${wk(S)}. About ${Math.min(99, Math.round(100 * sum(st.on.map(c => sum(flow(st.a, c)) * rival(st.a, c))) / S))}% of them would come from other airports. ${miss - st.on.length ? `${miss - st.on.length} more to open.` : 'You opened everything the model covers.'}` : `passengers a year so far. ${nm} has ${miss === 1 ? 'one of these nine countries' : miss + ' of these nine countries'} left to open.`; pass(); };
const pass = () => { const r = rows.find(x => x.k === st.c && !x.s && !x.n) || rows.find(x => !x.s && !x.n), c = r.k, F = flow(st.a, c), tot = sum(F), nb = [...Object.keys(M.sup[c]), ...Object.keys(NEW).filter(k => added(k, c))].filter(k => k !== st.a).map(k => [km(...ll(st.a), ...ll(k)), k]).sort((x, y) => x[0] - y[0])[0];
  $('pa').textContent = A[st.a][1]; $('pf').textContent = st.a; $('pt').textContent = c === 'MK' ? 'N. Macedonia' : N[c][0];
  $('pd').innerHTML = [['Passengers a year', rd(tot)], ['Range', range(c, tot)], ['Flights a week', wk(tot).replace(/ flights? a week/, '').replace(/^./, x => x.toUpperCase())], ['Nearest competitor', `${A[nb[1]][1]}, ${Math.round(nb[0])} km`]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  const B = Array(16).fill(0); F.forEach((v, i) => { const k = D[st.a][i] / 25 | 0; if (k < 16) B[k] += v; }); const m = Math.max(...B); if ($('ph').children.length !== 16) $('ph').innerHTML = '<i></i>'.repeat(16); [...$('ph').children].forEach((x, i) => x.style.height = B[i] / m * 100 + '%'); $('pp').textContent = `Most come from ${topOf(F)}.`; };
const pick = a => { st.a = a; $('ap').value = a; st.on = st.on.filter(c => !M.sup[c][a] && !added(a, c));
  rows = C.map(k => { const s = M.sup[k][a]; return { k, s, n: !s && added(a, k), v: s ? s[1] : sum(flow(a, k)) }; }).sort((x, y) => (x.n ? 2 : +!!x.s) - (y.n ? 2 : +!!y.s) || y.v - x.v); if (!rows.some(r => r.k === st.c && !r.s && !r.n)) st.c = rows[0].k;
  if (!$('rows').children.length) $('rows').innerHTML = '<button class="row"><span class="fl" aria-hidden="true"></span><span class="fl" aria-hidden="true"></span><span class="tag" aria-hidden="true"></span></button>'.repeat(9);
  [...$('rows').children].forEach((b, i) => { const r = rows[i]; b.dataset.c = r.k; flap(b.children[0], r.k === 'MK' ? 'N. Macedonia' : N[r.k][0], 12, 0, i * 70); flap(b.children[1], r.n ? 'NEW' : rd(r.v), 7, 1, i * 70 + 120); }); show(); };
$('rows').addEventListener('click', e => { const b = e.target.closest('.row'); if (!b) return; const c = b.dataset.c, r = rows.find(r => r.k === c); if (!r.s && !r.n) { st.on = st.on.includes(c) ? st.on.filter(x => x !== c) : [...st.on, c]; flap(b.children[1], rd(r.v), 7, 1); } st.c = c; show(); });
const change = a => { st.on = []; st.c = null; pick(a); }; $('ap').addEventListener('change', e => change(e.target.value));
const near = e => { const b = map.cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = 26, r = null; for (const a of M.ap) { if (HUB.includes(a[0])) continue; const p = map.at(a[0]); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; r = a[0]; } } return r; };
$('try').addEventListener('pointermove', e => { const n = e.target === map.cv ? near(e) : null; if (n !== hov) { hov = n; map.cv.style.cursor = n ? 'pointer' : ''; marks(); } }); map.cv.addEventListener('click', e => { const n = near(e); if (n && n !== st.a) change(n); });
// A link ending in #airport-fmm opens the page on that airport
const hash = () => { const a = location.hash.match(/^#airport-(\w{3})$/)?.[1].toUpperCase(); if (A[a] && !HUB.includes(a)) { change(a); $('try').scrollIntoView({ behavior: 'instant' }); return 1; } };
addEventListener('hashchange', hash); if (!hash()) pick(st.a);
if (/github\.io$/.test(location.hostname)) { $('cl').hidden = false; $('cl').addEventListener('click', () => { const u = location.origin + location.pathname + '#airport-' + st.a.toLowerCase(); navigator.clipboard.writeText(u).then(() => { $('cl').textContent = 'Link copied'; setTimeout(() => $('cl').textContent = 'Copy link to this airport', 1800); }, () => $('cl').textContent = u); }); }

// Hahn case
const L = ['Within 50 km', '50 to 100 km', '100 to 150 km', 'Beyond 150 km'], O = [1, .72, .46, .25];
$('cases').innerHTML = [['Turkey', '#ff5c7c', '67,000', '47,000 to 103,000', 'four', [3705, 20700, 26037, 16204]], ['Poland', '#ffc76b', '42,000', '29,000 to 65,000', 'three', [4871, 10349, 13350, 13121]]].map(([n, c, v, r, w, d]) => { const s = sum(d); return `<div class="case" style="--c:${c}"><h3>${n}</h3><div class="num" style="background:none;color:${c}">${v}</div><p>passengers a year in both directions, enough for about ${w} flights a week. Range ${r}.</p><div class="bar" aria-hidden="true">${d.map((x, i) => `<i style="width:${x / s * 100}%;background:${c};opacity:${O[i]}"></i>`).join('')}</div><div class="key">${d.map((x, i) => `<span style="--o:${O[i]}">${L[i]}</span><span>${f(Math.round(x / 100) * 100)}</span>`).join('')}</div></div>`; }).join('');

// Guess
const REAL = 33927, MOD = 28239, pc = v => 6 + (v - 5e3) / 95e3 * 88, gv = () => $('gv').textContent = f(+$('g').value); gv();
const PL = c => `<svg viewBox="-12 -10 24 20"><path fill="${c}" d="M10.500 0L9.200 1.100 6 1.400 2.300 1.500-2.600 8.600H-4.700L-2.600 1.500-6.200 1.200-8 3.600H-9.400L-8.600 0-9.400-3.600H-8L-6.200-1.200-2.600-1.500-4.700-8.600H-2.600L2.300-1.500 6-1.400 9.200-1.100Z"/></svg>`;
$('g').addEventListener('input', () => { gv(); if ($('rw').innerHTML) { $('rw').innerHTML = ''; $('gt').textContent = ''; } });
$('gb').addEventListener('click', () => { const g = +$('g').value, e = Math.abs(g - REAL), me = REAL - MOD, hi = pc(g) > 55;
  $('rw').innerHTML = [[g, '#ffffff', `<span style="top:16px;${hi ? 'right' : 'left'}:-26px">You: ${f(g)}</span>`], [MOD, '#ffc76b', `<span style="top:192px;right:-4px;text-align:right">Model<br>${rd(MOD)}</span>`], [REAL, PINK, `<span style="top:192px;left:12px">Real<br>${rd(REAL)}</span>`]].map(([v, c, s], i) => `<div class="mk" style="--k:${c};transition-delay:${i * .25}s" data-v="${pc(v)}">${PL(c)}${s}</div>`).join('');
  $('rw').offsetWidth; $('rw').querySelectorAll('.mk').forEach(m => m.style.left = m.dataset.v + '%');
  $('gt').textContent = (e < me ? 'You beat the model.' : e === me ? 'You and the model were equally close.' : 'The model was closer than you.') + ' It was never shown the real figure, and it came out about 5,700 passengers too low, or 17%. It estimates a full year and the route only ran for ten months, so the true gap is wider.'; });

// Scatter
const svg = $('plot'); let gp = still ? 1 : 0;
const chart = () => { const W = svg.clientWidth, H = svg.clientHeight, l = 52, r = 14, t = 30, b = 50, a = Math.log(12e3), z = Math.log(25e5), x = v => l + (Math.log(v) - a) / (z - a) * (W - l - r), y = v => H - b - (Math.log(v) - a) / (z - a) * (H - t - b), T = [[2e4, '20k'], [1e5, '100k'], [5e5, '500k'], [2e6, '2m']], lo = 12e3, hi = 25e5;
  svg.innerHTML = `<defs><radialGradient id="gw"><stop stop-color="#ffc76b" stop-opacity=".55"/><stop offset="1" stop-color="#ffc76b" stop-opacity="0"/></radialGradient><radialGradient id="gk"><stop stop-color="#ff5c7c" stop-opacity=".8"/><stop offset="1" stop-color="#ff5c7c" stop-opacity="0"/></radialGradient></defs><path d="M${x(lo)} ${y(lo)}L${x(lo)} ${y(lo * 2)}L${x(hi / 2)} ${y(hi)}H${x(hi)}V${y(hi / 2)}L${x(lo * 2)} ${y(lo)}Z" fill="#7f9cff" opacity=".13"/><path d="M${x(lo)} ${y(lo)}L${x(hi)} ${y(hi)}" stroke="#adb9d8" stroke-dasharray="2 7" stroke-linecap="round" stroke-width="2"/>` + T.map(([v, s]) => `<path d="M${l} ${y(v)}H${W - r}" stroke="#fff" opacity=".1"/><text x="${l - 10}" y="${y(v) + 5}" text-anchor="end">${s}</text><text x="${x(v)}" y="${H - b + 22}" text-anchor="middle">${s}</text>`).join('') + `<text x="${l}" y="16">Predicted passengers</text><text x="${W - r}" y="${H - 4}" text-anchor="end">Actual passengers, 2024</text>` +
  PAIRS.map((p, i) => [p, i]).sort((u, v) => (u[0][0] === 'Frankfurt-Hahn') - (v[0][0] === 'Frankfurt-Hahn')).map(([p, i]) => { const h = p[0] === 'Frankfurt-Hahn', X = x(p[2]), Y = y(p[2]) + (y(p[3]) - y(p[2])) * gp; return `<circle data-i="${i}" cx="${X}" cy="${Y}" r="${h ? 26 : 18}" fill="url(#${h ? 'gk' : 'gw'})"/><circle data-i="${i}" cx="${X}" cy="${Y}" r="${h ? 7 : 4.500}" fill="${h ? PINK : '#ffe3b5'}"/>`; }).join(''); };
new ResizeObserver(chart).observe(svg);
const io = new IntersectionObserver(e => { if (e.at(-1).isIntersecting && !gp) { io.disconnect(); const t0 = performance.now(), go = t => { const u = Math.min(1, Math.max(0, (t - t0) / 1600)); gp = Math.max(.001, 1 - (1 - u) ** 3); chart(); if (u < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); } }, { threshold: .4 }); io.observe(svg);
const tip = e => { const p = PAIRS[e.target.dataset?.i]; if (p) $('read').textContent = `${p[0]} to ${p[1]}: ${f(p[2])} actual, ${f(Math.round(p[3] / 100) * 100)} predicted`; }; svg.addEventListener('pointerover', tip); svg.addEventListener('click', tip);
})();
