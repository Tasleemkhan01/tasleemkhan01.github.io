(() => {
const M = DATA.live, PAIRS = DATA.pairs, $ = i => document.getElementById(i);
const f = n => Math.round(n).toLocaleString('en-GB'), rd = v => f(v < 1e4 ? Math.round(v / 100) * 100 : Math.round(v / 1000) * 1000), sum = a => a.reduce((x, y) => x + y, 0);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, q = Math.PI / 180, PINK = '#ff5c7c', ROOT = '#e58a5c';
const C = ['PL', 'TR', 'RO', 'BG', 'XK', 'RS', 'BA', 'MK', 'MA'], ORD = ['PL', 'RO', 'BG', 'RS', 'XK', 'MK', 'BA', 'MA', 'TR'], ix = c => 3 + ORD.indexOf(c);
const N = { PL: ['Poland', 50.9, 19.6], RO: ['Romania', 44.6, 26], BG: ['Bulgaria', 42.6, 24.6], RS: ['Serbia', 44.7, 20.4], XK: ['Kosovo', 42.6, 21], MK: ['North Macedonia', 41.4, 21.9], BA: ['Bosnia', 43.9, 18], MA: ['Morocco', 33.8, -6.4], TR: ['Turkey', 41, 29] };
const G = { PL: 0, MA: 2, TR: 3 }, HUB = ['FRA', 'MUC'], ERR = { XK: 1.57, MK: 1.79, BA: 2.4 }, SEATS = 231 * 2 * 52 * .85;
// Half of the back-tested routes carried between 0.70 and 1.55 times the prediction. Three countries were worse, so they get wider ranges
const LOW = .7006, HIGH = 1.5503, span = (c, v) => ERR[c] ? [v / ERR[c], v * ERR[c]] : [v * LOW, v * HIGH], range = (c, v) => span(c, v).map(rd).join(' to ');
// Countries added after the 2024 Eurostat data, from public route lists read in December 2026. Holiday airports are left out
const NEW = { HHN: ['XK', 'BA'], BER: ['XK', 'BA'], CGN: ['XK', 'RO', 'RS'], DUS: ['RO', 'BG', 'BA', 'MA'], HAM: ['BG', 'XK', 'RS', 'BA', 'MK'], HAJ: ['RS'], FKB: ['XK'], NUE: ['RS', 'MA'], STR: ['BG', 'BA', 'MK'], NRN: ['PL', 'BA'] }, added = (a, c) => !!NEW[a]?.includes(c);
// Best year since 2015 on routes that are open today, from Eurostat avia_par_de (larger routes only, holiday airports left out)
const PAST = { CGNPL: [175980, 2022, 'Katowice, Warsaw and Gdańsk'], NUEPL: [78650, 2019, 'Warsaw and Kraków'], HHNPL: [74873, 2017, 'Katowice and Gdańsk'], HAJPL: [57488, 2019, 'Warsaw'], FDHTR: [53969, 2015, 'Istanbul'], FMOTR: [45827, 2016, 'Istanbul'], FKBTR: [39051, 2016, 'Istanbul'], FKBPL: [31870, 2018, 'Warsaw'], NRNRS: [30976, 2017, 'Niš'], NRNRO: [30552, 2017, 'Timișoara'], HAJMK: [43710, 2019, 'Skopje'], NUEBA: [25679, 2023, 'Banja Luka'], FDHBA: [33168, 2018, 'Tuzla'], BREMA: [25282, 2018, 'Fès'], BREPL: [23683, 2019, 'Gdańsk'], FDHRS: [18235, 2017, 'Belgrade'] };
const before = (a, c, tot) => { const p = PAST[a + c]; return (p ? `Flown before: ${rd(p[0])} passengers in ${p[1]}, the best year since 2015 (${p[2]}).${tot > p[0] * 1.5 ? ' The model is far above that, so I would trust the past figure more.' : tot < p[0] ? ' That is more than the model expects.' : ''}` : `Eurostat shows no flights here since 2015${['TR', 'BG', 'MA'].includes(c) ? ', holiday airports aside' : ''}. It only lists the larger routes.`) + (c === 'PL' && ['HAJ', 'BRE', 'LEJ'].includes(a) ? ' Many people here may drive to Poland, which the model does not count.' : ''); };
const ALL = M.ap;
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
// Which airports a new route's passengers use now, as shares
const leak = (a, c) => { const L = Math.exp(M.p[4]), O = Math.exp(M.p[5]), s = M.sup[c], r = {}; M.d.forEach((d, i) => { const w = {}; let den = O; for (const k in s) if (k !== a) den += w[k] = s[k][0] ** M.p[6] * Math.exp(-D[k][i] / L); const x = Math.exp(-D[a][i] / L), n = d[ix(c)] * x / (den + x); for (const k in w) r[k] = (r[k] || 0) + n * w[k] / den; }); const t = sum(Object.values(r)); return Object.entries(r).map(([k, v]) => [k, v / t]).sort((x, y) => y[1] - x[1]); };
const tween = (el, v, fmt = rd) => { const from = el._v || 0, t0 = performance.now(); el._v = v; cancelAnimationFrame(el._r); if (still) { el.textContent = fmt(v); return; } const go = t => { const u = Math.min(1, Math.max(0, (t - t0) / 1400)), e = 1 - (1 - u) ** 4; el.textContent = u < 1 ? f(from + (v - from) * e) : fmt(v); if (u < 1) el._r = requestAnimationFrame(go); }; el._r = requestAnimationFrame(go); };

// If WebGL is missing, a still picture stands in and everything else keeps working
const none = box => { box.classList.add('nogl'); return { to: {}, look() {}, flows() {}, routes() {}, labels() {}, traffic() {}, people() {}, kick() {}, at() {}, cv: box.querySelector('canvas') }; };
const make = id => { try { return new Globe($(id)); } catch (e) { return none($(id)); } };
const wide = () => innerWidth > 1080;

// Story
const sky = make('sky'), LINKS = []; for (const c of C) for (const a in M.sup[c]) LINKS.push({ a, from: ll(a), to: to(c), w: Math.sqrt(M.sup[c][a][1] / 2e6) });
const FHT = flow('HHN', 'PL'); let opened = false, scene = '', com = 'PL';
const near100 = 100, today = () => { const s = M.sup.PL, L = Math.exp(M.p[4]), r = {}; for (const k of ['FRA', 'DTM']) r[k] = []; M.d.forEach((d, i) => { let den = Math.exp(M.p[5]); const w = {}; for (const k in s) den += w[k] = s[k][0] ** M.p[6] * Math.exp(-D[k][i] / L); for (const k in r) r[k].push(D.HHN[i] <= near100 ? d[ix('PL')] * w[k] / den : 0); }); return Object.entries(r).map(([a, F]) => ({ key: 'near' + a, to: ll(a), F, col: a === 'FRA' ? ROOT : '#7f9be0', hot: a === 'FRA' ? '' : '#c9d6ff' })); };
// All nine countries together: which airport each district's passengers use today
const forest = () => { const L = Math.exp(M.p[4]), O = Math.exp(M.p[5]), r = {}; for (const c of C) { const s = M.sup[c], g = Math.exp(M.p[G[c] ?? 1]) * M.mult[ORD.indexOf(c)]; M.d.forEach((d, i) => { let den = O; const w = {}; for (const k in s) den += w[k] = s[k][0] ** M.p[6] * Math.exp(-D[k][i] / L); for (const k in w) (r[k] ??= Array(M.d.length).fill(0))[i] += g * d[ix(c)] * w[k] / den; }); } return Object.entries(r).map(([a, F]) => ({ a, key: 'all' + a, to: ll(a), F, col: ROOT })); };
// The opening view shows one airport at a time: its roots, then its flights, then the next airport
const TURN = ['FRA', 'HAM', 'STR', 'DUS', 'BER', 'MUC']; let woods = null, turn = 0, timer = 0;
const plant = () => { woods ??= forest().filter(w => TURN.includes(w.a)).sort((x, y) => TURN.indexOf(x.a) - TURN.indexOf(y.a)); const w = woods[turn % woods.length]; Roots.keep(w.key, w.F, ...w.to, .004); sky.traffic(LINKS.filter(l => l.a === w.a)); sky.flows([w]); sky.labels([ap(w.a, 'low', A[w.a][1], 20), ...(wide() ? C : ['PL', 'TR', 'MA', 'RO']).filter(c => M.sup[c][w.a]).map((c, i) => dest(c, 9 - i))]); };
const cycle = () => { clearTimeout(timer); if (still || !sky.r) return; timer = setTimeout(() => { if (scene !== 'traffic') return; if (document.hidden) return cycle(); sky.to = { traffic: 0, people: 0, flow: 0 }; timer = setTimeout(() => { if (scene !== 'traffic') return; turn++; plant(); sky.to = { ...HERO }; cycle(); }, 1100); }, 7500); };
const HERO = { traffic: 1, people: 0, flow: .7 };
const card = s => document.querySelector(`[data-s=${s}]>div`).offsetHeight;
const free = s => (W, H) => wide() ? [70, W * .03, 40, W * .47] : [64, 10, Math.min(H * .74, card(s) + 26), 10];
const dest = (c, pri = 1) => ({ id: 'd' + c, lat: N[c][1], lon: N[c][2], text: N[c][0], cls: 'dest', pri }), ap = (a, cls = '', text = '', pri = 0) => ({ id: a, lat: A[a][2], lon: A[a][3], text, cls, pri });
const VIEW = {
  traffic: () => ({ box: wide() ? [-6, 34, 31, 55] : [-8, 33, 31, 55], pad: (W, H) => wide() ? [70, W * .01, 0, W * .38] : [70, 6, card('traffic') * .78, 6], tilt: 34, head: wide() ? 8 : 4 }),
  people: () => ({ box: [5.800, 47.300, 15.100, 55], pad: free('people'), tilt: 52, head: -14, zoom: 1.1 }),
  home: () => { const d = M.d[home.i], P = [[d[1], d[2]], ...home.top.map(t => ll(t[0])), ...(A[home.near] ? [ll(home.near)] : [])], la = P.map(p => p[0]), lo = P.map(p => p[1]), m = .5; return { box: [Math.min(...lo) - m * 1.500, Math.min(...la) - m, Math.max(...lo) + m * 1.500, Math.max(...la) + m], pad: free('home'), tilt: 40, head: -6 }; },
  today: () => ({ box: [5.900, 49, 9.700, 51.900], pad: free('today'), tilt: 44, head: 10 }),
  open: () => ({ box: [5.500, 47.200, 20, 53.600], pad: free('open'), tilt: 46, head: 14 })
};
// One district: which airports its travellers use, by the same shares as the model
const NAME = M.d.map((d, i) => { const same = M.d.filter(x => x[0] === d[0]); return d[0].replace('Regionalverband ', '') + (same.length > 1 ? same[0] === d ? ' (city)' : ' (district)' : ''); });
const home = { i: NAME.indexOf('Koblenz'), c: 'PL', top: [], near: '' };
const homeCalc = () => { const d = M.d[home.i], s = M.sup[home.c], L = Math.exp(M.p[4]), w = Object.keys(s).map(k => [k, s[k][0] ** M.p[6] * Math.exp(-D[k][home.i] / L)]), t = sum(w.map(x => x[1])); home.top = w.map(([k, v]) => [k, v / t]).sort((x, y) => y[1] - x[1]).slice(0, 3); home.all = ALL.map(a => [km(a[2], a[3], d[1], d[2]), a]).sort((x, y) => x[0] - y[0]); home.near = home.all[0][1][0]; };
const homeMap = () => { const d = M.d[home.i], P = Math.round; sky.flows([]); sky.routes(home.top.map(([k]) => ({ key: home.i + k + home.c, from: [d[1], d[2]], to: ll(k) }))); sky.labels([{ id: 'home', lat: d[1], lon: d[2], text: NAME[home.i], cls: 'me', pri: 9 }, ...home.top.map(([k, v], i) => ap(k, 'low', `${A[k][1]} ${P(v * 100)}%`, 8 - i)), ...(A[home.near] && !home.top.some(t => t[0] === home.near) ? [ap(home.near, 'off', A[home.near][1], 4)] : [])]); };
const homeShow = () => { homeCalc(); const d = M.d[home.i], n = d[ix(home.c)], [dist, a] = home.all[0], s = M.sup[home.c][a[0]], nu = added(a[0], home.c), cn = N[home.c][0], first = home.top[0];
  $('ht').textContent = `${f(n)} ${n === 1 ? 'citizen' : 'citizens'} of ${cn} ${n === 1 ? 'lives' : 'live'} here. The nearest airport is ${a[1]}, ${Math.round(dist)} km away. ${s ? `It had flights to ${cn} in 2024.` : nu ? `It has added flights to ${cn} since 2024.` : `It had no regular flights to ${cn} in 2024${['TR', 'BG', 'MA'].includes(home.c) ? ', holiday routes aside' : ''}.`} ${first[0] === a[0] ? 'The model spreads travellers like this:' : `The model sends the largest share to ${A[first[0]][1]}, ${Math.round(D[first[0]][home.i])} km away:`}`;
  $('hb').innerHTML = home.top.map(([k, v]) => `<span>${A[k][1]}</span><i><b style="width:${v * 100}%"></b></i><span>${Math.round(v * 100)}%</span>`).join('');
  if (scene === 'home') { homeMap(); sky.look(VIEW.home(), 1800); } };
$('hc').innerHTML = C.map(c => `<option value="${c}">${N[c][0]}</option>`).join('');
// District field: a list of all districts that narrows down while you type
const flat = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').trim(), FLAT = NAME.map(flat), ABC = NAME.map((n, i) => i).sort((a, b) => NAME[a].localeCompare(NAME[b], 'de'));
const ALIAS = { munich: 'muenchen', cologne: 'koeln', nuremberg: 'nuernberg', hanover: 'hannover' };
const match = t => { const x = ALIAS[flat(t)] || flat(t), W = x.split(/\s+/); if (!x) return ABC; const rank = n => n === x || n === x + ' (city)' ? 0 : n.startsWith(x) ? 1 : n.split(/[\s\-/(]+/).some(w => w.startsWith(x)) ? 2 : W.every(w => n.includes(w)) ? 3 : 9; return ABC.map(i => [rank(FLAT[i]), i]).filter(r => r[0] < 9).sort((a, b) => a[0] - b[0]).map(r => r[1]); };
const hd = $('hd'), hl = $('hds'); let act = -1; hd.value = NAME[home.i];
const mark = k => { act = k; [...hl.children].forEach((li, i) => li.classList.toggle('act', i === k)); const li = hl.children[k]; if (!li?.id) { hd.removeAttribute('aria-activedescendant'); return; } hd.setAttribute('aria-activedescendant', li.id); if (li.offsetTop < hl.scrollTop || li.offsetTop + li.offsetHeight > hl.scrollTop + hl.clientHeight) hl.scrollTop = li.offsetTop - hl.clientHeight / 3; };
const fill = t => { const R = match(t); hl.innerHTML = R.length ? R.map(i => `<li role="option" id="hd${i}" data-i="${i}" aria-selected="${i === home.i}">${NAME[i]}</li>`).join('') : '<li class="none">No district with that name</li>'; hl.scrollTop = 0; hl.hidden = false; hd.setAttribute('aria-expanded', 'true'); mark(t ? 0 : R.indexOf(home.i)); };
const shut = () => { hl.hidden = true; hd.setAttribute('aria-expanded', 'false'); hd.removeAttribute('aria-activedescendant'); hd.value = NAME[home.i]; };
const choice = i => { home.i = +i; shut(); homeShow(); };
// On a phone the keyboard covers the lower half, so move the page up until the list can be seen
const room = () => setTimeout(() => { if (hl.hidden) return; const v = window.visualViewport, d = hl.getBoundingClientRect().bottom + 12 - (v ? v.height + v.offsetTop : innerHeight), top = hd.getBoundingClientRect().top - 90; if (d > 0 && top > 0) scrollBy({ top: Math.min(d, top), behavior: still ? 'instant' : 'smooth' }); }, 350);
const open = () => { fill(''); hd.select(); room(); };
hd.addEventListener('focus', open); hd.addEventListener('click', () => { if (hl.hidden) open(); }); hd.addEventListener('input', () => fill(hd.value));
hd.addEventListener('blur', () => { const t = hd.value; if (!hl.hidden && t.trim() && t !== NAME[home.i]) { const i = match(t)[0]; if (i >= 0) return choice(i); } shut(); });
hd.addEventListener('keydown', e => { const n = hl.querySelectorAll('[data-i]').length, k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); if (hl.hidden) fill(''); else if (n) mark((act + k + n) % n); } else if (e.key === 'Enter' && !hl.hidden) { e.preventDefault(); const li = hl.children[act]; if (li?.dataset.i) choice(li.dataset.i); } else if (e.key === 'Escape') shut(); });
hl.addEventListener('mousedown', e => e.preventDefault()); hl.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choice(li.dataset.i); });
$('hc').addEventListener('change', e => { home.c = e.target.value; homeShow(); });
const stage = (s, ms) => { const key = s === 'open' && !opened ? 'shut' : s; if (key === scene) return; const was = scene; scene = key; const v = key === 'shut' ? 'today' : key;
  sky.to = v === 'traffic' ? { ...HERO } : { traffic: 0, people: +(v === 'people'), flow: +(v === 'today' || v === 'open') }; clearTimeout(timer); sky.fine = v === 'traffic';
  if (v === 'traffic') { sky.routes([]); if (sky.r) plant(); cycle(); }
  if (v === 'people') { sky.routes([]); sky.labels([]); sky.people(ix(com)); }
  if (v === 'home') homeMap();
  if (v === 'today') { sky.routes([]); if (was !== 'today' && was !== 'shut') sky.flows(today()); sky.labels([ap('HHN', 'me', 'Frankfurt-Hahn', 5), ap('FRA', 'low', 'Frankfurt', 4), ap('DTM', 'low', 'Dortmund', 3)]); }
  if (v === 'open') { sky.flows([{ key: 'HHNPL', to: ll('HHN'), F: FHT, col: ROOT }]); sky.routes([{ key: 'HHNPL', from: ll('HHN'), to: [50.470, 19.080] }]); sky.labels([ap('HHN', 'me', 'Frankfurt-Hahn', 5), { ...dest('PL', 4), lat: 50.470, lon: 19.080, text: 'Katowice' }]); }
  sky.look(VIEW[v === 'today' && s === 'open' ? 'today' : v](), ms ?? (v === 'open' ? 3400 : 2600)); };
homeShow();
// Open high above the Atlantic, then come down to Europe
sky.look({ box: [-75, -30, 40, 70], pad: () => [0, 0, 0, 0], tilt: 0, head: 0 }, 0); if (sky.cv) { const start = () => sky.W ? stage('traffic', 4200) : requestAnimationFrame(start); if (sky.r) requestAnimationFrame(start); else scene = 'x'; }
const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && scene) stage(e.target.dataset.s); }, { rootMargin: '-60% 0px -39% 0px' }); document.querySelectorAll('.step').forEach(s => seen.observe(s));
$('chips').innerHTML = C.map(c => `<button data-c="${c}">${N[c][0]}</button>`).join('');
const choose = c => { com = c; document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c)); const k = ix(c), t = [...M.d].sort((a, b) => b[k] - a[k]).slice(0, 3).map(d => d[0].replace('Regionalverband ', '')); tween($('cn'), sum(M.d.map(d => d[k])), f); $('ct').textContent = `citizens of ${N[c][0]} live in Germany (Census 2022), most of them in ${t[0]}, ${t[1]} and ${t[2]}.`; if (scene === 'people') sky.people(k); };
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.c); }); choose('PL');
$('ob').addEventListener('click', () => { opened = !opened; $('on').style.visibility = opened ? '' : 'hidden'; $('ob').textContent = opened ? 'Switch it off again' : 'Open Hahn to Poland';
  if (opened) { tween($('on'), sum(FHT)); $('ot').textContent = 'That is how many passengers a year the model expects, enough for about 2 flights a week. That is the middle estimate. The range is 29,000 to 65,000.'; } else { $('on')._v = 0; $('ot').textContent = 'One flight from Hahn to Poland. Press the button and watch the roots grow back.'; }
  stage('open'); });

const PL = c => `<svg viewBox="-12 -10 24 20"><path fill="${c}" d="M10.500 0L9.200 1.100 6 1.400 2.300 1.500-2.600 8.600H-4.700L-2.600 1.500-6.200 1.200-8 3.600H-9.400L-8.600 0-9.400-3.600H-8L-6.200-1.200-2.600-1.500-4.700-8.600H-2.600L2.300-1.500 6-1.400 9.200-1.100Z"/></svg>`;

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
  map.flows([{ key: st.a + st.c, to: ll(st.a), F, col: ROOT }]); map.routes([...rows.filter(x => x.s || x.n).map(x => ({ key: st.a + x.k, from: ll(st.a), to: to(x.k), old: 1 })), ...st.on.map(c => ({ key: st.a + c, from: ll(st.a), to: to(c) }))]); marks();
  const b = [5.500, 47, 15.300, 55.200]; if (st.on.includes(st.c) || r.s || r.n) { b[0] = Math.min(b[0], N[st.c][2] - 1); b[1] = Math.min(b[1], N[st.c][1] - 1.500); b[2] = Math.max(b[2], N[st.c][2] + 2); }
  map.look({ box: b, pad: (W, H) => wide() ? [90, W * .04, Math.min(H * .4, 390), Math.min(W * .47, 640)] : [28, 12, 30, 12], tilt: wide() ? 36 : 28, head: 4 }, 2200);
  $('what').textContent = r.s ? `${nm} had flights to ${tn} in 2024. ${rd(r.v)} people used them. The model says ${rd(tot)}.` : r.n ? `${nm} has added flights to ${tn} since the 2024 data, so this gap is already being filled. There is no full year of passenger numbers yet.` : `${tn} from ${nm}: ${rd(tot)} passengers a year (range ${range(st.c, tot)}), ${wk(tot)}. Most come from ${topOf(F)}.${st.c === 'BA' ? ' Treat this one with care: the model was too high in all four Bosnia tests.' : ''} ${before(st.a, st.c, tot)}`;
  const S = sum(rows.filter(x => st.on.includes(x.k)).map(x => x.v)), miss = rows.filter(x => !x.s && !x.n).length; tween($('sum'), S); $('sumt').textContent = st.on.length ? `passengers a year on ${st.on.length === 1 ? 'one new route' : st.on.length + ' new routes'}, ${wk(S)}. About ${Math.min(99, Math.round(100 * sum(st.on.map(c => sum(flow(st.a, c)) * rival(st.a, c))) / S))}% of them would come from other airports. ${miss - st.on.length ? `${miss - st.on.length} more to open.` : 'You opened everything the model covers.'}` : `passengers a year so far. ${nm} has ${miss === 1 ? 'one of these nine countries' : miss + ' of these nine countries'} left to open.`; pass(); };
const pass = () => { const r = rows.find(x => x.k === st.c && !x.s && !x.n) || rows.find(x => !x.s && !x.n), c = r.k, F = flow(st.a, c), tot = sum(F), nb = [...Object.keys(M.sup[c]), ...Object.keys(NEW).filter(k => added(k, c))].filter(k => k !== st.a).map(k => [km(...ll(st.a), ...ll(k)), k]).sort((x, y) => x[0] - y[0])[0];
  $('pa').textContent = A[st.a][1]; $('pf').textContent = st.a; $('pt').textContent = c === 'MK' ? 'N. Macedonia' : N[c][0];
  $('pd').innerHTML = [['Passengers a year', rd(tot)], ['Range', range(c, tot)], ['Flights a week', wk(tot).replace(/ flights? a week/, '').replace(/^./, x => x.toUpperCase())], ['Nearest competitor', `${A[nb[1]][1]}, ${Math.round(nb[0])} km`]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('pb').textContent = before(st.a, c, tot); $('pl').innerHTML = leak(st.a, c).slice(0, 4).map(([k, v]) => `<span>${A[k][1]}</span><i><b style="width:${v * 100}%"></b></i><span>${Math.round(v * 100)}%</span>`).join('');
  document.querySelectorAll('#gaps button').forEach(b => b.setAttribute('aria-current', b.dataset.a === st.a && b.dataset.c === c)); $('ps').textContent = `Route case: ${A[st.a][1]} to ${N[c][0]}`; $('pu').textContent = `tasleemkhan01.github.io/rootline/#airport-${st.a}-${c}`.toLowerCase();
  $('ph').innerHTML = Roots.svg(Roots.keep(st.a + c, F, ...ll(st.a)), ...ll(st.a), { land: 1 }); $('pp').textContent = `Most come from ${topOf(F)}.`;
  risk = { c, tot }; riskShow(true); };
// How often the back-test errors would still leave enough passengers for this many weekly flights
let risk = null; const RATIO = PAIRS.map(p => p[2] / p[3]);
const riskShow = fresh => { const { c, tot } = risk, tn = N[c][0], hit = n => RATIO.filter(q => q * tot >= n * SEATS).length; if (fresh) st.wk = Math.max(1, Math.min(7, Math.floor(tot * LOW / SEATS))); const n = st.wk, h = hit(n);
  $('rk').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(k => `<button data-n="${k}" aria-pressed="${k === n}">${k}</button>`).join('');
  $('rt').textContent = `${['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][n - 1]} ${n === 1 ? 'flight a week needs' : 'flights a week need'} about ${rd(n * SEATS)} passengers a year. If the model is as wrong here as it was in its tests, ${A[st.a][1]} to ${tn} gets there in ${h} of 64 cases.${ERR[c] ? ` Be more careful with ${tn}: the model was less accurate there.` : ''}`;
  if (!$('rf').children.length) $('rf').innerHTML = PL('currentColor').repeat(64); [...$('rf').children].forEach((x, i) => x.classList.toggle('lit', i < h));
  $('ask').href = `mailto:taslim_khan@uni-koblenz.de?subject=${encodeURIComponent(`Rootline: ${A[st.a][1]} to ${tn}`)}&body=${encodeURIComponent(`Hello Taslim,\n\nI looked at ${A[st.a][1]} to ${tn} on your website.\n\n`)}`; };
$('rk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.wk = +b.dataset.n; riskShow(); $('rk').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); });
const pick = a => { st.a = a; $('ap').value = a; st.on = st.on.filter(c => !M.sup[c][a] && !added(a, c));
  rows = C.map(k => { const s = M.sup[k][a]; return { k, s, n: !s && added(a, k), v: s ? s[1] : sum(flow(a, k)) }; }).sort((x, y) => (x.n ? 2 : +!!x.s) - (y.n ? 2 : +!!y.s) || (!x.s && !x.n && !!PAST[a + y.k] - !!PAST[a + x.k]) || y.v - x.v); if (!rows.some(r => r.k === st.c && !r.s && !r.n)) st.c = rows[0].k;
  if (!$('rows').children.length) $('rows').innerHTML = '<button class="row"><span class="fl" aria-hidden="true"></span><span class="fl" aria-hidden="true"></span><span class="tag" aria-hidden="true"></span></button>'.repeat(9);
  [...$('rows').children].forEach((b, i) => { const r = rows[i]; b.dataset.c = r.k; flap(b.children[0], r.k === 'MK' ? 'N. Macedonia' : N[r.k][0], 12, 0, i * 70); flap(b.children[1], r.n ? 'NEW' : r.v < 1e6 ? rd(r.v) : (r.v / 1e6).toFixed(2) + 'M', 7, 1, i * 70 + 120); }); show(); };
$('rows').addEventListener('click', e => { const b = e.target.closest('.row'); if (!b) return; const c = b.dataset.c, r = rows.find(r => r.k === c); if (!r.s && !r.n) { st.on = st.on.includes(c) ? st.on.filter(x => x !== c) : [...st.on, c]; flap(b.children[1], rd(r.v), 7, 1); } st.c = c; show(); });
// Routes flown before: the largest first. Countries where the model is less accurate are left out
const rootPrint = (a, c, o) => Roots.svg(Roots.keep(a + c, flow(a, c), ...ll(a)), ...ll(a), o);
const GAPS = Object.entries(PAST).map(([k, p]) => ({ a: k.slice(0, 3), c: k.slice(3), v: p[0], y: p[1], t: p[2] })).filter(g => !ERR[g.c] && g.v >= 3e4 && A[g.a] && !M.sup[g.c][g.a] && !added(g.a, g.c)).sort((x, y) => y.v - x.v), GM = GAPS.map(g => sum(flow(g.a, g.c))), GT = Math.max(...GM, ...GAPS.map(g => g.v));
$('gaps').innerHTML = GAPS.map((g, i) => `<li><button data-a="${g.a}" data-c="${g.c}"><span class="rp"></span><b>${A[g.a][1].replace("/", "/<wbr>")}</b><span>${N[g.c][0]}<small>${g.t}</small></span><i aria-hidden="true"><s style="width:${g.v / GT * 100}%"></s><u style="width:${GM[i] / GT * 100}%"></u></i><em>${rd(g.v)}<small>in ${g.y}</small></em><em class="m">${rd(GM[i])}<small>model now</small></em></button></li>`).join('');
const sow = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; sow.unobserve(e.target); const b = e.target; b.querySelector('.rp').innerHTML = rootPrint(b.dataset.a, b.dataset.c, { land: 1 }); }), { rootMargin: '300px' }); document.querySelectorAll('#gaps button').forEach(b => sow.observe(b));
$('gaps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; change(b.dataset.a); st.c = b.dataset.c; st.on = [st.c]; show(); document.querySelector('.pass').scrollIntoView({ behavior: still ? 'instant' : 'smooth', block: 'start' }); });
if (window === top) { $('pr').hidden = false; const T = document.title; $('pr').addEventListener('click', () => { document.title = `Rootline ${A[st.a][1]} to ${N[risk.c][0]}`.replace(/\//g, '-'); print(); document.title = T; }); }
const change = a => { st.on = []; st.c = null; pick(a); }; $('ap').addEventListener('change', e => change(e.target.value));
const near = e => { const b = map.cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = 26, r = null; for (const a of M.ap) { if (HUB.includes(a[0])) continue; const p = map.at(a[0]); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; r = a[0]; } } return r; };
$('try').addEventListener('pointermove', e => { const n = e.target === map.cv ? near(e) : null; if (n !== hov) { hov = n; map.cv.style.cursor = n ? 'pointer' : ''; marks(); } }); map.cv.addEventListener('click', e => { const n = near(e); if (n && n !== st.a) change(n); });
// A link ending in #airport-fmm opens the page on that airport
const hash = () => { const m = location.hash.toUpperCase().match(/^#AIRPORT-(\w{3})(?:-(\w\w))?$/), c = m?.[2], a = m?.[1]; if (A[a] && !HUB.includes(a)) { change(a); if (N[c] && !M.sup[c][a] && !added(a, c)) { st.c = c; st.on = [c]; show(); } $('try').scrollIntoView({ behavior: 'instant' }); return 1; } };
addEventListener('hashchange', hash); if (!hash()) pick(st.a);
if (/github\.io$/.test(location.hostname)) { $('cl').hidden = false; $('cl').addEventListener('click', () => { const u = location.origin + location.pathname + `#airport-${st.a}-${risk.c}`.toLowerCase(); navigator.clipboard.writeText(u).then(() => { $('cl').textContent = 'Link copied'; setTimeout(() => $('cl').textContent = 'Copy link to this route', 1800); }, () => $('cl').textContent = u); }); }

// Hahn case
const L = ['Within 50 km', '50 to 100 km', '100 to 150 km', 'Beyond 150 km'], O = [1, .72, .46, .25];
$('cases').innerHTML = [['Poland', '#ffc76b', '42,000', '29,000 to 65,000', 'two', [4871, 10349, 13350, 13121]], ['Turkey', '#ff5c7c', '67,000', '47,000 to 103,000', 'three', [3705, 20700, 26037, 16204]]].map(([n, c, v, r, w, d]) => { const s = sum(d); return `<div class="case" style="--c:${c}"><h3>${n}</h3><div class="num" style="background:none;color:${c}">${v}</div><p>passengers a year in both directions, enough for about ${w} flights a week. Range ${r}.</p><div class="bar" aria-hidden="true">${d.map((x, i) => `<i style="width:${x / s * 100}%;background:${c};opacity:${O[i]}"></i>`).join('')}</div><div class="key">${d.map((x, i) => `<span style="--o:${O[i]}">${L[i]}</span><span>${f(Math.round(x / 100) * 100)}</span>`).join('')}</div></div>`; }).join('');

// Passengers between Hahn and Poland, both directions, from Eurostat avia_par_de. 2018 covers January to October
const PLY = { 2005: [77871, 'Katowice and Warsaw'], 2006: [148359, 'Gdańsk, Katowice and Warsaw'], 2007: [209435, 'Gdańsk, Katowice, Wrocław, Warsaw and Kraków'], 2008: [133650, 'Gdańsk, Katowice and Wrocław'], 2009: [125394, 'Gdańsk, Katowice and Wrocław'], 2010: [125612, 'Gdańsk, Katowice and Wrocław'], 2011: [44113, 'Katowice. In March, Ryanair dropped Gdańsk and Wrocław and blamed the new €8 ticket tax.'], 2012: [41520, 'Katowice'], 2013: [66020, 'Katowice and Warsaw'], 2014: [30472, 'Katowice'], 2015: [52370, 'Katowice and Gdańsk'], 2016: [65365, 'Katowice and Gdańsk'], 2017: [74873, 'Katowice and Gdańsk'], 2018: [33927, 'Katowice, until October. Wizz Air left and I found no published reason. Gdańsk had ended in March.'] };
const YEARS = Array.from({ length: 20 }, (_, i) => 2005 + i); let yr = 2007, ran = 0;
$('hy').innerHTML = YEARS.map(y => `<button data-y="${y}" aria-label="${y}: ${PLY[y] ? f(PLY[y][0]) : 'none'}"><i style="height:${PLY[y] ? PLY[y][0] / 209435 * 100 : 0}%"></i><span>${y % 5 && y !== 2018 ? '' : y}</span></button>`).join('');
$('hp').innerHTML = rootPrint('HHN', 'PL', { land: 1 });
const year = y => { yr = y; const p = PLY[y]; $('hp').style.setProperty('--k', p ? Math.sqrt(p[0] / 209435) * 1.25 : 0); $('hp').classList.toggle('dead', !p); $('hn').textContent = y; $('hv').textContent = p ? f(p[0]) : '0'; $('hs').textContent = p ? 'passengers. ' + p[1].replace(/[^.]$/, '$&.') : 'passengers in the counts. The community is still there, the flights are not.'; $('hy').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === y)); };
year(2007); const stop = () => { clearInterval(ran); ran = -1; };
$('hy').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { stop(); year(+b.dataset.y); } }); $('hy').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') { stop(); year(+b.dataset.y); } });
if (!still) new IntersectionObserver((e, o) => { if (!e.at(-1).isIntersecting || ran) return; o.disconnect(); let y = 2005; year(y); ran = setInterval(() => { if (y >= 2020) { stop(); return; } year(++y); }, 620); }, { threshold: .5 }).observe($('hy'));

// Would Katowice pay? Wizz Air's cost per seat, year to March 2026, scaled to 842 km in two published ways, plus the ticket tax
const KM = 842, CENT = .0476, STAGE = 1717, SEATC = [CENT * STAGE * (KM + 722) / (STAGE + 722), CENT * STAGE * Math.sqrt(KM / STAGE)], YS = 2 * 52 * 2 * 231, TICKET = 118;
const cost = () => { const p = +$('kp').value, [a, b] = SEATC.map(s => Math.round(2 * s * YS / p + 13.030)), x = a - TICKET, y = b - TICKET, m = (x + y) / 2; $('kv').textContent = f(p); $('kf').textContent = Math.round(p / YS * 100) + '%'; $('kn').textContent = `€${a} to €${b}`; $('kx').textContent = y <= 0 ? 'nothing' : `€${Math.max(0, x)} to €${y}`; const i = m < 40 ? 0 : m < 60 ? 1 : 2; $('kt').textContent = ['This could work. Wizz Air earns about €36 from bags, seats and other extras per passenger and flight, although on longer flights.', 'This is tight. It needs strong sales of bags and seats, or higher fares.', 'This is likely a loss.'][i]; $('kc').dataset.i = i; $('kb').style.width = Math.min(100, p / YS * 100) + '%'; };
$('kp').addEventListener('input', cost); cost(); $('kq').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('kp').value = b.dataset.p; cost(); } });

// Guess
const REAL = 33927, MOD = 28239, pc = v => 6 + (v - 5e3) / 95e3 * 88, gv = () => $('gv').textContent = f(+$('g').value); gv();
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

// Mark the current section in the menu
const links = [...document.querySelectorAll('header nav a')], spy = new IntersectionObserver(es => es.forEach(e => links.forEach(l => { if (l.hash === '#' + e.target.id) e.isIntersecting ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); })), { rootMargin: '-45% 0px -54% 0px' }); links.forEach(l => spy.observe(document.querySelector(l.hash)));
})();
