// A night globe: land drawn from Natural Earth borders, towns as points of light, people as columns, routes as glowing arcs.
(() => {
const T = window.THREE, DATA = window.DATA, R = 100, q = Math.PI / 180;
const V = (lat, lon, r = R) => new T.Vector3(r * Math.cos(lat * q) * Math.sin(lon * q), r * Math.sin(lat * q), r * Math.cos(lat * q) * Math.cos(lon * q));
const small = Math.min(innerWidth, innerHeight) < 600;

// Land textures. Each patch covers a box of longitude and latitude.
function patch(box, width, paint) {
  const [x0, y0, x1, y1] = box, c = document.createElement('canvas'), k = width / (x1 - x0);
  c.width = width; c.height = Math.round((y1 - y0) * k);
  const x = c.getContext('2d');
  const path = ps => { x.beginPath(); for (const p of ps) { p.forEach(([lo, la], i) => x[i ? 'lineTo' : 'moveTo']((lo - x0) * k, (y1 - la) * k)); x.closePath(); } };
  paint(x, path, c, k);
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace;
  const nx = Math.max(2, Math.round((x1 - x0) / 1.5)), ny = Math.max(2, Math.round((y1 - y0) / 1.5)), P = [], U = [], I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = V(y1 - (y1 - y0) * j / ny, x0 + (x1 - x0) * i / nx); P.push(v.x, v.y, v.z); U.push(i / nx, 1 - j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return new T.Mesh(g, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}
const NEAR = [-22, 24, 52, 66];
const lands = () => {
  const L = '#131d3d';
  const world = patch([-180, -90, 180, 90], 2048, (x, path, c, k) => { path(DATA.world); x.fillStyle = L; x.fill(); x.clearRect((NEAR[0] + 180) * k, (90 - NEAR[3]) * k, (NEAR[2] - NEAR[0]) * k, (NEAR[3] - NEAR[1]) * k); });
  const near = patch(NEAR, small ? 2048 : 4096, (x, path, c, k) => {
    path([...DATA.geo.eu, ...DATA.geo.de]); x.shadowColor = '#4f86ff'; x.shadowBlur = k * .5; x.fillStyle = L; x.fill(); x.shadowBlur = 0;
    x.strokeStyle = '#3a5496'; x.lineWidth = Math.max(1, k * .035); x.stroke();
  });
  const de = patch([4, 46, 17, 56.500], 2048, (x, path, c, k) => {
    path(DATA.geo.de); x.shadowColor = '#7fa6ff'; x.shadowBlur = k * .28; x.fillStyle = '#1c2a58'; x.fill(); x.shadowBlur = 0; x.strokeStyle = '#9dbaff'; x.lineWidth = k * .018; x.stroke();
  });
  world.renderOrder = 1; near.renderOrder = 2; de.renderOrder = 3; return [world, near, de];
};
// The same land from real data: elevation as moonlit relief and city lights from the VIIRS satellite, baked by earth/bake.py
const real = (box, land, light, order) => { const m = patch(box, 2, () => {}); m.material.dispose(); [land, light].forEach(t => { t.anisotropy = 8; }); m.renderOrder = order;
  m.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: land }, l: { value: light }, dim: { value: 1 }, op: { value: 0 } }, vertexShader: `varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D a,l;uniform float dim,op;varying vec2 u;varying vec3 p;void main(){float f=pow(1.-max(0.,dot(normalize(p),normalize(cameraPosition-p))),3.2);float g=texture2D(l,u).r;vec3 c=texture2D(a,u).rgb*1.12+mix(vec3(1.,.55,.2),vec3(1.,.9,.72),smoothstep(.15,.95,g))*(g*1.25+g*g*.5)*dim+vec3(.16,.34,.95)*f*.85;vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);gl_FragColor=vec4(c,e.x*e.y*op);}` }); return m; };
const outline = () => { const m = patch([4, 46, 17, 56.500], 2048, (x, path, c, k) => { path(DATA.geo.de); x.shadowColor = '#7fa6ff'; x.shadowBlur = k * .12; x.strokeStyle = '#8fb0ffcc'; x.lineWidth = k * .014; x.stroke(); }); m.renderOrder = 4; return m; };
const add = o => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...o });

function towns() {
  const s = atob(window.LIGHTS), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const d = new DataView(b.buffer), n = b.length / 5, P = new Float32Array(n * 3), S = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = V(d.getInt16(i * 5 + 2, true) / 180, d.getInt16(i * 5, true) / 180, R + .03); P.set([v.x, v.y, v.z], i * 3); S[i] = d.getUint8(i * 5 + 4) / 255; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('s', new T.BufferAttribute(S, 1));
  const m = add({
    uniforms: { k: { value: 1 }, pr: { value: 1 }, dim: { value: 1 }, t: { value: 0 } },
    vertexShader: `attribute float s;uniform float k,pr,t;varying float a;varying float vs;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float px=(.075+1.25*s*s*s)*k/-p.z;gl_PointSize=clamp(px,1.5,54.)*pr;a=min(1.,px/1.5)*(.55+1.1*s)*(.9+.1*sin(t*1.7+position.x*37.+position.y*91.));vs=s;}`,
    fragmentShader: `uniform float dim;varying float a;varying float vs;void main(){float r=length(gl_PointCoord-.5)*2.;float g=exp(-r*r*5.)*(1.-smoothstep(.8,1.,r));vec3 c=mix(vec3(1.,.62,.27),vec3(1.,.87,.66),vs);gl_FragColor=vec4(c*g*a*dim,1.);}`
  });
  const o = new T.Points(g, m); o.renderOrder = 5; return o;
}

// Arcs drawn as soft ribbons with a comet of light travelling along each one
function ribbons(list, n) {
  const P = [], D = [], A = [], C = [], I = []; let base = 0; const v = new T.Vector3(), w = new T.Vector3();
  for (const l of list) {
    const c = new T.Color(l.col);
    for (let i = 0; i <= n; i++) { const u = i / n; bend(l, u, v); bend(l, Math.min(1, u + .01), w); if (u > .985) { bend(l, u - .01, w); w.sub(v).negate(); } else w.sub(v);
      for (const s of [-1, 1]) { P.push(v.x, v.y, v.z); D.push(w.x, w.y, w.z); A.push(s, u, l.w, l.ph); C.push(c.r, c.g, c.b); } }
    for (let i = 0; i < n; i++) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } base += (n + 1) * 2;
  }
  const g = new T.BufferGeometry(), F = (k, a, z) => g.setAttribute(k, new T.Float32BufferAttribute(a, z)); F('position', P, 3); F('dir', D, 3); F('a', A, 4); F('c', C, 3); g.setIndex(I);
  const m = add({ side: T.DoubleSide,
    uniforms: { res: { value: new T.Vector2(1, 1) }, t: { value: 0 }, grow: { value: 1 }, op: { value: 1 }, wide: { value: 1 }, sp: { value: .2 }, base: { value: .4 }, tail: { value: 9 } },
    vertexShader: `attribute vec3 dir,c;attribute vec4 a;uniform vec2 res;uniform float wide;varying vec4 va;varying vec3 vc;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.),q=projectionMatrix*modelViewMatrix*vec4(position+dir,1.);vec2 d=(q.xy/q.w-p.xy/p.w)*res;d=normalize(d+vec2(1e-6,0.));float w=(1.6+a.z*4.5)*wide;p.xy+=vec2(-d.y,d.x)*a.x*w/res*p.w;gl_Position=p;va=a;vc=c;}`,
    fragmentShader: `uniform float t,grow,op,sp,base,tail;varying vec4 va;varying vec3 vc;void main(){if(1.-va.y>grow)discard;float e=1.-abs(va.x),core=pow(e,3.),h=fract(t*sp+va.w),d=h-va.y;if(d<0.)d+=1.;float run=exp(-d*tail);vec3 col=mix(vc,vec3(1.,.96,.9),run*.75);gl_FragColor=vec4(col*(core*(base*(.35+va.z*.65)+run*1.25)+e*e*.12)*op,1.);}` });
  const o = new T.Mesh(g, m); o.renderOrder = 7; o.frustumCulled = false; return o;
}
// Root systems lying on the land. Thickness is passengers, light runs from the districts to the airport
function veins(sets) {
  const P = [], D = [], A = [], C = [], I = [], v = new T.Vector3(), w = new T.Vector3(); let base = 0; const all = Math.max(...sets.map(s => s.sum)), far = Math.max(...sets.map(s => Math.max(...s.L.map(l => l[0][3]))));
  for (const s of sets) { const tip = new T.Color(s.col), hot = new T.Color(s.hot || '#ffd58a'), k = new T.Color(), top = Math.max(...s.L.map(l => l.at(-1)[2])); for (const l of s.L) { const ph = Math.random() * .25;
    l.forEach((p, i) => { const g = window.Roots.geo(p), o = l[Math.min(l.length - 1, i + 1)], z = l[Math.max(0, i - 1)], go = window.Roots.geo(o), gz = window.Roots.geo(z), f = p[2] * s.sum / all, m = Math.sqrt(p[2] / top); v.copy(V(g[0], g[1], R + .035)); w.copy(V(go[0], go[1], R + .035)).sub(V(gz[0], gz[1], R + .035)); k.copy(tip).lerp(hot, m); for (const e of [-1, 1]) { P.push(v.x, v.y, v.z); D.push(w.x, w.y, w.z); A.push(e, 1 - p[3] / far, Math.sqrt(f) * Math.min(1, (i + 1) / 4), ph); C.push(k.r, k.g, k.b); } });
    for (let i = 0; i < l.length - 1; i++) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } base += l.length * 2; } }
  const g = new T.BufferGeometry(), F = (n, a, z) => g.setAttribute(n, new T.Float32BufferAttribute(a, z)); F('position', P, 3); F('dir', D, 3); F('a', A, 4); F('c', C, 3); g.setIndex(I);
  const m = add({ side: T.DoubleSide, uniforms: { res: { value: new T.Vector2(1, 1) }, t: { value: 0 }, grow: { value: 1 }, op: { value: 1 }, wide: { value: 12 } },
    vertexShader: `attribute vec3 dir,c;attribute vec4 a;uniform vec2 res;uniform float wide;varying vec4 va;varying vec3 vc;varying float px;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.),q=projectionMatrix*modelViewMatrix*vec4(position+dir,1.);vec2 d=(q.xy/q.w-p.xy/p.w)*res;d=normalize(d+vec2(1e-6,0.));px=1.1+a.z*wide;float w=px*2.6+2.;p.xy+=vec2(-d.y,d.x)*a.x*w/res*p.w;gl_Position=p;va=a;vc=c;}`,
    fragmentShader: `uniform float t,grow,op;varying vec4 va;varying vec3 vc;varying float px;void main(){if(1.-va.y>grow)discard;float w=px*2.6+2.,r=abs(va.x)*w,core=1.-smoothstep(px*.5,px*.5+1.3,r),halo=pow(max(0.,1.-r/w),2.6);float h=fract(t*.22+va.w),d=h-va.y;if(d<0.)d+=1.;float run=exp(-d*7.);float edge=smoothstep(0.,.06,grow-(1.-va.y))+step(.999,grow);vec3 col=vc*(.62+run*.55)+vec3(.35)*run*core;gl_FragColor=vec4((col*core*.95+vc*halo*.2)*op*clamp(edge,.0,1.)+vec3(1.,.95,.8)*core*op*(1.-clamp(edge,0.,1.)),1.);}` });
  const o = new T.Mesh(g, m); o.renderOrder = 7; o.frustumCulled = false; return o;
}
const bend = (l, u, out) => { const k = 1 - u; return out.set(k * k * l.a.x + 2 * u * k * l.m.x + u * u * l.b.x, k * k * l.a.y + 2 * u * k * l.m.y + u * u * l.b.y, k * k * l.a.z + 2 * u * k * l.m.z + u * u * l.b.z); };
const arc = (a, b, lift, o) => { const s = a.distanceTo(b), m = a.clone().add(b).multiplyScalar(.5).normalize().multiplyScalar(R + s * lift); return { a, b, m, s, ...o }; };

const PLANE = (() => { const p = [[10.500, 0], [9.200, 1.100], [6, 1.400], [2.300, 1.500], [-2.600, 8.600], [-4.700, 8.600], [-2.600, 1.500], [-6.200, 1.200], [-8, 3.600], [-9.400, 3.600], [-8.600, 0]]; const s = new T.Shape(); [...p, ...p.slice(1, -1).reverse().map(([x, y]) => [x, -y])].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new T.ShapeGeometry(s); })();

class Globe {
  constructor(box) {
    this.box = box; const c = this.cv = box.querySelector('canvas');
    this.r = new T.WebGLRenderer({ canvas: c, antialias: !small, alpha: true, powerPreference: 'high-performance' });
    this.pr = Math.min(small ? 1.7 : 1.75, devicePixelRatio || 1); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(35, 1, .5, 900);
    const S = this.scene;
    this.ball = new T.Mesh(new T.SphereGeometry(R - .12, 96, 64), new T.ShaderMaterial({ vertexShader: `varying vec3 n,p;void main(){n=normalize(position);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 n,p;void main(){vec3 v=normalize(cameraPosition-p);float f=pow(1.-max(0.,dot(n,v)),3.2);vec3 m=normalize(vec3(-.5,.75,.45));float sp=pow(max(0.,dot(n,normalize(v+m))),26.);gl_FragColor=vec4(vec3(.012,.022,.058)+vec3(.16,.34,.95)*f*.9+vec3(.07,.13,.34)*sp,1.);}` })); S.add(this.ball);
    const drawn = lands(); drawn.forEach(m => S.add(m)); this.photo = []; this.realEarth(drawn);
    this.air = new T.Mesh(new T.SphereGeometry(R * 1.055, 96, 64), add({ side: T.BackSide, vertexShader: `varying vec3 n,p;void main(){n=normalize(position);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 n,p;void main(){vec3 v=normalize(p-cameraPosition);float b=length(cross(cameraPosition,v))/${R}.;float g=1.-clamp((b-1.)/.055,0.,1.);gl_FragColor=vec4(mix(vec3(.12,.3,1.),vec3(.55,.75,1.),pow(g,6.))*pow(g,3.)*.85,1.);}` })); S.add(this.air);
    const st = []; for (let i = 0; i < 1500; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(700); st.push(v.x, v.y, v.z); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(st, 3)); S.add(this.stars = new T.Points(sg, new T.PointsMaterial({ color: '#b9c8ff', size: 1.4, sizeAttenuation: false, transparent: true, opacity: .6 })));
    S.add(this.towns = towns()); this.pillars();
    this.groupFlow = new T.Group(); this.groupTraffic = new T.Group(); this.groupOpen = new T.Group(); S.add(this.groupFlow, this.groupTraffic, this.groupOpen);
    this.on = { traffic: 0, people: 0, flow: 0 }; this.to = { traffic: 0, people: 0, flow: 0 }; this.grow = 1; this.opens = []; this.marks = new Map(); this.time = 0; this.mx = this.my = this.px = this.py = 0;
    this.lab = document.createElement('div'); this.lab.className = 'labels'; this.lab.setAttribute('aria-hidden', 'true'); box.append(this.lab);
    this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    addEventListener('pointermove', e => { this.mx = e.clientX / innerWidth - .5; this.my = e.clientY / innerHeight - .5; }, { passive: true });
    new ResizeObserver(() => { this.size(); this.kick(); }).observe(c);
    new IntersectionObserver(e => { this.vis = e.at(-1).isIntersecting; this.kick(); }).observe(c);
  }
  // The drawn land shows first, the satellite pictures replace it once they have loaded
  realEarth(drawn) { const L = new T.TextureLoader(), z = small || this.box.id === 'map' ? '-s' : ''; Promise.all(['land-near' + z, 'light-near' + z, 'land-de', 'light-de'].map(f => L.loadAsync(f + '.webp'))).then(([a, b, c, d]) => { this.photo = [real(NEAR, a, b, 2), real([4, 46, 17, 56.500], c, d, 3)]; const o = outline(); this.scene.add(...this.photo, o); const t0 = performance.now(), go = t => { const u = this.still ? 1 : Math.min(1, Math.max(0, (t - t0) / 900)); this.photo.forEach(m => m.material.uniforms.op.value = u); if (u < 1) requestAnimationFrame(go); else { drawn.slice(1).forEach(m => { this.scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); }); this.kick(); } }; go(t0); }, () => {}); }
  size() { const W = this.W = this.cv.clientWidth, H = this.H = this.cv.clientHeight; if (!W || !H) return; this.r.setPixelRatio(this.pr); this.r.setSize(W, H, false); this.cam.aspect = W / H; if (this.view) { this.goal = this.aim(this.view); if (!this.fly) this.c = { ...this.goal }; } }
  // Fit a box of the map into the free part of the canvas
  aim({ box, pad, tilt = 0, head = 0, zoom = 1 }) { const p = pad(this.W, this.H), w = this.W - p[1] - p[3], h = this.H - p[0] - p[2], lat = (box[1] + box[3]) / 2, lon = (box[0] + box[2]) / 2, hh = (box[3] - box[1]) * q * R, ww = (box[2] - box[0]) * q * R * Math.cos(lat * q), k = 2 * Math.tan(this.cam.fov * q / 2), d = Math.max(hh * this.H / h, ww * this.H / w) / k / zoom; return { lat, lon, d, tilt, head, ox: (this.W / 2 - (p[3] + w / 2)) / this.W, oy: (this.H / 2 - (p[0] + h / 2)) / this.H }; }
  look(view, ms = 2400) { this.view = view; if (!this.W) return; this.goal = this.aim(view); if (!this.c || !ms || this.still) { this.c = { ...this.goal }; this.fly = null; } else this.fly = { a: { ...this.c }, t: 0, ms }; this.kick(); }
  place() { const c = this.c, n = V(c.lat, c.lon, 1), e = new T.Vector3(Math.cos(c.lon * q), 0, -Math.sin(c.lon * q)), no = new T.Vector3().crossVectors(n, e), sway = this.still ? 0 : Math.sin(this.time * .16) * 2.2, h = (c.head + sway + this.px * 5) * q, t = Math.max(0, c.tilt + this.py * -4) * q, f = no.multiplyScalar(Math.cos(h)).addScaledVector(e, Math.sin(h)), C = n.clone().multiplyScalar(R);
    this.cam.position.copy(C).addScaledVector(n, Math.cos(t) * c.d).addScaledVector(f, -Math.sin(t) * c.d); this.cam.up.copy(f).multiplyScalar(Math.cos(t)).addScaledVector(n, Math.sin(t)); this.cam.near = c.d * .08; this.cam.far = c.d + 1000; this.cam.lookAt(C); this.cam.setViewOffset(this.W, this.H, c.ox * this.W, c.oy * this.H, this.W, this.H); this.cam.updateMatrixWorld(); }
  pillars() { const D = DATA.live.d, g = new T.InstancedBufferGeometry(), b = new T.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); g.index = b.index; g.setAttribute('position', b.attributes.position); const P = [], h = new Float32Array(D.length); D.forEach(d => { const v = V(d[1], d[2], R + .02); P.push(v.x, v.y, v.z); });
    g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('h0', new T.InstancedBufferAttribute(h, 1)); g.setAttribute('h1', new T.InstancedBufferAttribute(h.slice(), 1)); g.instanceCount = D.length;
    this.bars = new T.Mesh(g, add({ side: T.DoubleSide, uniforms: { mixv: { value: 1 }, op: { value: 0 }, foc: { value: new T.Vector3(0, 1, 0) }, rad: { value: -2 } }, vertexShader: `attribute vec3 at;attribute float h0,h1;uniform float mixv,op,rad;uniform vec3 foc;varying float y,hh,on;void main(){on=smoothstep(rad-.00002,rad+.00002,dot(normalize(at),foc));vec3 n=normalize(at),e=normalize(vec3(n.z,0.,-n.x)),f=cross(n,e);hh=mix(h0,h1,mixv)*op;y=position.y;float w=.05+.05*sqrt(hh);vec3 p=at+e*position.x*w+f*position.z*w+n*position.y*hh;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `uniform float op;varying float y,hh,on;void main(){vec3 c=mix(vec3(.05,.075,.15),mix(vec3(.95,.42,.24),vec3(1.,.86,.62),y*y),on);gl_FragColor=vec4(c*(.22+.75*y*y)*op*smoothstep(0.,.03,hh),1.);}` })); this.bars.renderOrder = 6; this.bars.frustumCulled = false; this.scene.add(this.bars); }
  people(col) { const a = this.bars.geometry.attributes, m = Math.max(...DATA.live.d.map(d => d[col])), u = this.bars.material.uniforms.mixv, k = u.value; DATA.live.d.forEach((d, i) => { a.h0.array[i] += (a.h1.array[i] - a.h0.array[i]) * k; a.h1.array[i] = 4.4 * (d[col] / m) ** .62; }); a.h0.needsUpdate = a.h1.needsUpdate = true; u.value = this.still ? 1 : 0; this.kick(); }
  // A circle of so many km around an airport. Columns outside it turn blue. Called without a place, it goes away
  ring(lat, lon, km) { const u = this.bars.material.uniforms; if (this.loop) { this.scene.remove(this.loop); this.loop.geometry.dispose(); this.loop.material.dispose(); this.loop = null; } if (lat === undefined) { u.rad.value = -2; return; } const c = V(lat, lon, 1), a = km / 6371, e = new T.Vector3(0, 1, 0).cross(c).normalize(), n = new T.Vector3().crossVectors(c, e), P = []; for (let i = 0; i <= 160; i++) { const w = i / 160 * Math.PI * 2; P.push(c.clone().multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a) * Math.cos(w)).addScaledVector(n, Math.sin(a) * Math.sin(w)).multiplyScalar(R + .05)); } u.foc.value.copy(c); u.rad.value = Math.cos(a); this.loop = new T.Line(new T.BufferGeometry().setFromPoints(P), new T.LineBasicMaterial({ color: '#ffd58a', transparent: true, opacity: .8 })); this.loop.renderOrder = 8; this.loop.frustumCulled = false; this.scene.add(this.loop); this.kick(); }
  clear(g) { for (const o of [...g.children]) { g.remove(o); if (o.geometry !== PLANE) o.geometry.dispose(); o.material.dispose?.(); } }
  traffic(list) { this.clear(this.groupTraffic); const L = list.map(l => arc(V(...l.from), V(...l.to), .24, { w: l.w * .55, col: '#ffb169', ph: Math.random(), u: 0 })); const r = ribbons(L, 34); r.material.uniforms.base.value = .3; r.material.uniforms.sp.value = .09; r.material.uniforms.tail.value = 7; this.groupTraffic.add(r); this.tr = L; this.fleet = new T.InstancedMesh(PLANE, new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide, transparent: true }), L.length); this.fleet.frustumCulled = false; this.fleet.renderOrder = 9; this.groupTraffic.add(this.fleet); }
  // sets: [{key, to:[lat,lon], F:[passengers per district], col}]
  flows(sets) { this.clear(this.groupFlow); const S = sets.map(s => ({ ...s, sum: s.F.reduce((a, b) => a + b, 0) })).filter(s => s.sum > 0).map(s => ({ ...s, L: window.Roots.keep(s.key, s.F, ...s.to) })).filter(s => s.L.length); if (!S.length) return; this.groupFlow.add(veins(S)); this.grow = this.still ? 1 : 0; this.kick(); }
  // list: [{key,from,to,old}]
  routes(list) { const was = Object.fromEntries(this.opens.map(o => [o.key, o.u])); this.clear(this.groupOpen); this.opens = list.map(l => ({ ...arc(V(...l.from), V(...l.to), .26, { w: l.lone ? .6 : l.old || l.thin ? .12 : .75, col: l.old ? '#7f9be0' : '#ffd27a', ph: 0 }), ...l, u: was[l.key] ?? l.u ?? (l.old ? Math.random() : 0) })); for (const o of this.opens) { const r = ribbons([o], 48); r.material.uniforms.base.value = o.old ? .3 : .75; r.material.uniforms.sp.value = 0; o.rib = r; o.mesh = new T.Mesh(PLANE, new T.MeshBasicMaterial({ color: o.old ? '#c9d6ff' : '#fff3d6', side: T.DoubleSide })); o.mesh.renderOrder = 9; this.groupOpen.add(r, o.mesh); } this.kick(); }
  // marks: [{id,lat,lon,text,cls}]
  labels(list) { const keep = new Set(); for (const m of list) { keep.add(m.id); let o = this.marks.get(m.id); if (!o) { const el = document.createElement('div'); el.innerHTML = '<i></i><span></span>'; this.lab.append(el); o = { el }; this.marks.set(m.id, o); } o.p = V(m.lat, m.lon, R + .05); o.n = V(m.lat, m.lon, 1); o.m = m; o.el.className = 'mark ' + (m.cls || ''); o.el.lastChild.textContent = m.text || ''; } for (const [k, o] of this.marks) if (!keep.has(k)) { o.el.remove(); this.marks.delete(k); } this.kick(); }
  at(id) { const o = this.marks.get(id); return o && o.xy; }
  fit(o, mesh, u, px, M) { const p = bend(o, u, new T.Vector3()), z = bend(o, Math.min(1, u + .006), new T.Vector3()).sub(bend(o, Math.max(0, u - .006), new T.Vector3())).normalize(), n = p.clone().normalize(), y = new T.Vector3().crossVectors(n, z).normalize(), up = new T.Vector3().crossVectors(z, y), d = p.distanceTo(this.cam.position), s = px * d * 2 * Math.tan(this.cam.fov * q / 2) / this.H / 20 * Math.min(1, u * 10, (1 - u) * 10) + 1e-5; M.makeBasis(z, y, up).scale(new T.Vector3(s, s, s)).setPosition(p); if (mesh) { mesh.matrixAutoUpdate = false; mesh.matrix.copy(M); } }
  kick() { if (!this.W || !this.c) return; if (this.still || !this.vis) { Object.assign(this.on, this.to); this.grow = 1; this.bars.material.uniforms.mixv.value = 1; if (this.goal) this.c = { ...this.goal }; this.fly = null; if (this.vis || this.still) this.draw(0); return; } if (this.raf) return; let last = performance.now(), slow = 0, n = 0; const go = t => { if (!this.vis) { this.raf = 0; return; } const raw = t - last, dt = Math.min(50, Math.max(0, raw)); last = t; if (n++ > 20) { slow = slow * .95 + raw * .05; if (slow > 30 && this.pr > .9) { this.pr = Math.max(.8, this.pr * .8); slow = 0; n = 0; this.size(); } } this.step(dt); this.draw(dt); this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go); }
  step(dt) { this.time += dt / 1000; const k = 1 - Math.exp(-dt / 320); for (const i in this.on) this.on[i] += (this.to[i] - this.on[i]) * k; this.px += (this.mx - this.px) * k * .3; this.py += (this.my - this.py) * k * .3; this.grow = Math.min(1, this.grow + dt / 2600); const mv = this.bars.material.uniforms.mixv; mv.value = Math.min(1, mv.value + dt / 1100);
    if (this.fly) { const y = this.fly, g = this.goal; y.t = Math.min(1, y.t + dt / y.ms); const u = y.t, e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; for (const i in g) this.c[i] = i === 'd' ? y.a.d * (g.d / y.a.d) ** e : y.a[i] + (g[i] - y.a[i]) * e; if (u >= 1) this.fly = null; }
    for (const o of this.opens) o.u = (o.u + dt / (o.old ? 9000 : 5200)) % 1; }
  draw() { if (!this.W) return; this.place(); const H = this.H, kpx = H / (2 * Math.tan(this.cam.fov * q / 2)), tu = this.towns.material.uniforms, on = this.on, M = new T.Matrix4(); tu.k.value = kpx; tu.pr.value = this.pr; tu.t.value = this.time; const dim = 1 - .72 * Math.max(on.people, on.flow * (this.fine ? .3 : .75)); this.photo.forEach(m => m.material.uniforms.dim.value = dim); tu.dim.value = dim * (this.photo.length ? .3 : 1); this.bars.material.uniforms.op.value = on.people; this.bars.visible = on.people > .01; if (this.loop) this.loop.material.opacity = on.people * .8;
    const set = (r, op, grow) => { const u = r.material.uniforms; if (!u?.res) return; u.res.value.set(this.W, H); u.t.value = this.time; u.op.value = op; u.grow.value = grow; };
    this.groupTraffic.visible = on.traffic > .01; this.groupTraffic.children.forEach(r => set(r, on.traffic, 1)); this.groupFlow.visible = on.flow > .01; const g = 1 - (1 - this.grow) ** 3; const km = kpx * .0157 / this.c.d; this.groupFlow.children.forEach(r => { set(r, on.flow, g); r.material.uniforms.wide.value = this.fine ? 3.2 : Math.max(small ? 4 : 5, Math.min(small ? 14 : 24, 13 * km)); });
    if (this.fleet && on.traffic > .01) { this.tr.forEach((l, i) => { this.fit(l, null, (this.time * .09 + l.ph) % 1, 16 * on.traffic, M); this.fleet.setMatrixAt(i, M); }); this.fleet.instanceMatrix.needsUpdate = true; }
    for (const o of this.opens) { set(o.rib, 1, 1); this.fit(o, o.mesh, this.still && !o.old && o.u === 0 ? .55 : o.u, o.lone ? 28 : o.old ? 14 : 34, M); }
    this.r.render(this.scene, this.cam); const v = new T.Vector3(), used = [];
    for (const o of [...this.marks.values()].sort((a, b) => (b.m.pri || 0) - (a.m.pri || 0))) { const seen = v.copy(this.cam.position).sub(o.p).dot(o.n) > 0; v.copy(o.p).project(this.cam); const x = (v.x + 1) / 2 * this.W, y = (1 - v.y) / 2 * H; o.xy = seen ? [x, y] : null; o.el.style.opacity = seen ? 1 : 0; o.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const w = (o.m.text || '').length * 4.4 + 8, ly = y + (/me/.test(o.m.cls) ? -28 : /low|dest/.test(o.m.cls) ? 20 : -20), nudge = x < w ? w - x : x > this.W - w ? this.W - w - x : 0, hit = o.m.text && (Math.abs(nudge) > w * .6 || used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - ly) < 22)); o.el.lastChild.style.marginLeft = nudge.toFixed(1) + 'px'; if (o.m.text && seen && !hit) used.push([x, ly, w]); o.el.lastChild.style.visibility = hit ? 'hidden' : ''; } }
}
window.Globe = Globe;
})();
