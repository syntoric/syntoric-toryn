/* The nine bad AIs in Toryn's story. Needs THREE r128.
   Family trait: near-black faceted bodies with hot edges round a dark core, moving in snaps where the guardian glides.
   Everything else (body, place of the mind, habit, ending) belongs to one kind only.
   Threats.make(kind) -> group with userData.tick(t, dim, light, fade). dim 0 = alive, 1 = neutralised, and back again. fade 1 = dissolved.
     userData.open 0..1 opens up rogue, vuln and malware for study. userData.flip -1 mirrors it left to right.
   Threats.troupe(scene) -> update(state, e, t, light, ctx): how the cast acts with the guardian. ctx is optional: { ribbon, avoid, work, tall, view }.
     update.star = kind of the lead in detect, study and contain (else null). Each group also carries userData.kind and userData.dim.
   Threats.gallery(grid, canvas) -> draw(t, force): one canvas, one view per card. */
(function () {
const { sin, cos, PI, abs, max, min, floor, sqrt, atan2, hypot, exp } = Math, TAU = 2 * PI;
const mix = (a, b, k) => a + (b - a) * k, cl = x => max(0, min(1, x)), ss = x => { x = cl(x); return x * x * (3 - 2 * x); };
const rnd = n => { const x = sin(n * 127.1 + 3.7) * 43758.5453; return x - floor(x); }, fr = x => x - floor(x);
const jk = (x, q = .22) => floor(x) + ss(fr(x) / q); // moves in snaps: a quick turn, then a hold

/* ---------- shaders: one program for every solid part, one for waves, one for the dark cores ---------- */
const FRAG = `uniform float t,dim,lt,fade;varying vec3 vp,vl,vb,vc;
float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
void main(){if(fade>0.&&h(floor(vl*26.)+7.)<fade)discard;float heat=vc.x,hue=vc.y;
#ifdef GRID
if(fract(vb.x*5.)>.9)discard;float u=fract(vb.x*5.)/.9;float e=max(1.-smoothstep(0.,fwidth(vb.x)*8.,min(u,1.-u)),1.-smoothstep(0.,fwidth(vb.y)*1.8,1.-vb.y));e=max(e,(1.-smoothstep(0.,fwidth(vb.y)*9.,fract(vb.y*9.)))*.45);float g=vb.y*vb.y*vb.y*vb.y*1.2;
#else
if(vc.z>0.&&h(floor(vl*34.))<vc.z)discard;vec3 e3=smoothstep(vec3(0.),fwidth(vb)*1.5+1e-4,vb);float e=1.-min(min(e3.x,e3.y),e3.z);float g=pow(max(0.,1.-min(min(vb.x,vb.y),vb.z)),7.);
#endif
vec3 n=normalize(cross(dFdx(vp),dFdy(vp))+vec3(0.,0.,1e-12));if(n.z<0.)n=-n;float f=max(0.,1.-abs(dot(n,normalize(-vp)))),k=max(0.,.5+.5*dot(n,normalize(vec3(-.55,.75,.35))));
vec3 a=hue<1.01?mix(vec3(1.,.47,.16),vec3(1.,.13,.5),hue):hue<2.5?vec3(.16,.8,.74):vec3(.95,.93,.85);
float b=step(.86,fract(vl.y*7.-t*.7)); // a scan band crawling through the body
vec3 c=a*a*(.05+.34*k*k*k)+a*(f*f*f*.45+g*.22+b*.1)+mix(a,vec3(1.,.82,.66),.35)*e*(.55+.45*heat)+a*heat*.6+vec3(1.,.75,.65)*pow(k,14.)*.3+a*step(.982,h(floor(vl*44.)+floor(t*5.)))*.55*(1.-e);
vec3 z=vec3(.44,.49,.62)*(.36+.8*k*k)+e*.24;
if(lt>.5){c=mix(hue>1.01?a*.55:vec3(.17,.03,.09),hue>1.01?a:a*a*.62,k*k*.6+heat*.55)+a*e*.35;z=vec3(.5,.53,.6)*(.5+.5*k)-e*.1;}
gl_FragColor=vec4(mix(c,z,dim),1.);}`;
const VERT = `attribute vec3 bc;varying vec3 vp,vl,vb,vc;void main(){vb=bc;vc=instanceColor;vec4 p=instanceMatrix*vec4(position,1.);vl=p.xyz;p=modelViewMatrix*p;vp=p.xyz;gl_Position=projectionMatrix*p;}`;
// instanceColor carries (heat, curl, height) here: a sheet that swells, leans over and breaks
const WAVE = `varying vec3 vp,vl,vb,vc;void main(){vb=vec3(uv,0.);float A=instanceColor.z,c=instanceColor.y,s=uv.y,col=min(floor(uv.x*5.+.001),4.)/4.-.5;A*=1.-.25*col*col+.06*sin(col*31.+A*9.);float r=.25*A,q=min(s/.55,1.),h=max(s-.55,0.)/.45*3.5*c;
vec3 p=vec3(mix(-.27-.17*A,0.,q)+r*sin(h),A*q*q-r+r*cos(h),position.x*.78);vc=vec3(instanceColor.x+.5*s*s*s*s*s*s*c,.15+.75*(1.-s),0.);vec4 w=instanceMatrix*vec4(p,1.);vl=w.xyz;w=modelViewMatrix*w;vp=w.xyz;gl_Position=projectionMatrix*w;}`;
// a dark core: a hole with a lopsided, broken, many-sided rim and matter dragged round it. Always faces the viewer.
const CV = `varying vec2 q;void main(){q=position.xy;float s=length(modelMatrix[0].xyz);vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=q*s;p.z+=s*.3;gl_Position=projectionMatrix*p;}`;
const CF = `uniform float t,dim,lt,n,st,fade;varying vec2 q;void main(){float d=length(q),a=atan(q.y,q.x)+st,w=6.2832/n,p=d*cos(mod(a,w)-w*.5)/cos(w*.25);
float side=.5+.5*sin(a*1.-st*2.3+.6),gap=smoothstep(.1,.16,abs(fract(a/w*.5+.13)-.5)),o=(p-.42)*(p>.42?9.:30.),r=exp(-o*o)*(.2+.8*side)*gap;
float sw=pow(max(0.,.5+.5*sin(a*3.+log(d+.02)*7.+t*3.)),6.)*smoothstep(1.,.45,d)*smoothstep(.4,.5,p)*.5*side;float hole=1.-smoothstep(.385,.4,p),l=r+sw;
vec3 c=mix(vec3(1.,.12,.45),vec3(1.,.66,.36),clamp(l*1.1,0.,1.));if(lt>.5)c=mix(vec3(.72,.06,.3),vec3(.85,.2,.08),l);c=mix(c,vec3(.45,.49,.58),dim);
float al=max(hole,clamp(l,0.,1.)*(1.-.5*dim));gl_FragColor=vec4(mix(c,vec3(.02,0.,.03)+dim*.07,hole),al*(1.-fade));}`;

/* ---------- shared geometry ---------- */
// Split into flat triangles and mark real edges only, so a cube glows along 12 edges and not along its diagonals.
const facet = geo => { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, bc = new Float32Array(n * 3).fill(0), E = {}, N = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e3)).join();
  for (let i = 0; i < n; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); N.push(B.clone().cross(C).normalize());
    for (let j = 0; j < 3; j++) { bc[(i + j) * 3 + j] = 1; const k = [key(i + (j + 1) % 3), key(i + (j + 2) % 3)].sort().join('|'); (E[k] = E[k] || []).push([i, j]); } }
  for (const k in E) if (E[k].length > 1 && N[E[k][0][0] / 3].dot(N[E[k][1][0] / 3]) > .985) for (const [i, j] of E[k]) for (let v = 0; v < 3; v++) bc[(i + v) * 3 + j] = 1;
  const o = new THREE.BufferGeometry(); o.setAttribute('position', p); o.setAttribute('bc', new THREE.BufferAttribute(bc, 3)); return o; };
const raw = a => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g; };
const extrude = (pts, d) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return facet(g); };
let BOX, GEM, QUAD, SHEET, RING, SHACKLE, CHEV, HEX, STAR, BLADE, GLOW, M, Q, R, P, S, UP, D; // built with the first threat, so a page without THREE or WebGL still gets its text cards
function init() {
  BOX = facet(new THREE.BoxGeometry(1, 1, 1)), GEM = facet(new THREE.IcosahedronGeometry(1, 0)), QUAD = new THREE.PlaneGeometry(2, 2), SHEET = new THREE.PlaneGeometry(1, 1, 50, 30);
  RING = facet(new THREE.TorusGeometry(1, .2, 4, 8)), SHACKLE = facet(new THREE.TorusGeometry(.17, .042, 4, 8, PI)), CHEV = extrude([[0, .62], [.5, -.5], [0, -.16], [-.5, -.5]], .3);
  HEX = (() => { const g = new THREE.CylinderGeometry(1, .82, .5, 6); g.rotateX(PI / 2); return facet(g); })();
  STAR = (() => { const v = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]], a = []; for (const [i, j, k] of [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]]) { const m = [0, 1, 2].map(n => (v[i][n] + v[j][n] + v[k][n]) * .13), p = q => q.map(x => x * .62); for (const [x, y] of [[i, j], [j, k], [k, i]]) a.push(...p(v[x]), ...p(v[y]), ...m); } return facet(raw(a)); })(); // a four-spiked caltrop. Not two crossed tetrahedra: from the front those draw a six-pointed star
  BLADE = (() => { const g = new THREE.OctahedronGeometry(1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y > .5 ? 1 : y < -.5 ? 0 : .26); } return facet(g); })(); // root at 0, tip at y = 1
  GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
}

/* ---------- instance helpers (scratch objects, nothing allocated per frame) ---------- */
const tint = (m, i, heat, hue, cut) => { const c = m.instanceColor.array; c[i * 3] = heat; c[i * 3 + 1] = hue; c[i * 3 + 2] = cut; };
const set = (m, i, x, y, z, rx, ry, rz, sx, sy, sz, heat = 0, hue = .4, cut = 0) => { M.compose(P.set(x, y, z), Q.setFromEuler(R.set(rx, ry, rz)), S.set(sx, sy, sz)); m.setMatrixAt(i, M); tint(m, i, heat, hue, cut); };
const aim = (m, i, x, y, z, dx, dy, dz, L, w, d, heat = 0, hue = .4, cut = 0) => { M.compose(P.set(x, y, z), Q.setFromUnitVectors(UP, D.set(dx, dy, dz).normalize()), S.set(w, L, d)); m.setMatrixAt(i, M); tint(m, i, heat, hue, cut); };
const beam = (m, i, ax, ay, az, bx, by, bz, w, heat, hue) => aim(m, i, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, bx - ax, by - ay, bz - az || 1e-5, hypot(bx - ax, by - ay, bz - az), w, w, heat, hue);

/* ---------- the nine ---------- */
// kind: [name, codename, what it is, how it ends, build(kit) -> pose(T, l, dim), size]. T is its own clock: it slows and stops as dim rises.
const DEF = {
  // a mother star that buds smaller stars, which bud again. Every new copy comes out bent a little differently.
  malware: ['Malware', 'The Replicator', 'An AI that writes new copies of itself, each one a little different.', 'Every copy is folded back into the first', ({ part, core, g }) => {
    const n = 17, m = part(STAR, n), w = part(BLADE, n), c = core(3, .15), X = new Float32Array(n * 4); c.position.z = .2;
    return (T, l, dim) => { const th = jk(T * .8) * .5, wide = 1 + .5 * (g.userData.open || 0); set(m, 0, 0, 0, 0, th * .6, th, .3, .2, .24, .2, .1 * l, .25); X[3] = 1; set(w, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      for (let i = 1; i < n; i++) { const g = i < 6 ? 0 : 1, pa = g ? 1 + (i - 6) % 5 : 0, ph = T * (g ? .19 : .1) + rnd(i + 40), gen = floor(ph), p = fr(ph), grow = ss(p / .12) * X[pa * 4 + 3], cut = p > .9 ? (p - .9) * 10 : 0, k = i + gen * 31;
        const a = g ? atan2(X[pa * 4 + 1], X[pa * 4]) + ((i < 11 ? 1 : -1) * .75 + (rnd(k) - .5) * .5) : i * TAU / 5 + .4 + (rnd(k) - .5) * .7, r = (g ? .15 : .26) * grow * l * wide * (.75 + .5 * rnd(k + 1)), z = (rnd(k + 2) - .5) * .8 * r;
        const x = X[pa * 4] + r * cos(a), y = X[pa * 4 + 1] + r * sin(a), zz = X[pa * 4 + 2] + z, s = (g ? .06 : .115) * (.75 + .6 * rnd(k + 6)) * grow * (.35 + .65 * l), new1 = p < .16 ? 1 - p / .16 : 0; X[i * 4] = x; X[i * 4 + 1] = y; X[i * 4 + 2] = zz; X[i * 4 + 3] = grow * (1 - cut * .8);
        set(m, i, x, y, zz, th + k, th * 1.3 + k * 2, k, s * (.6 + .6 * rnd(k + 3)), s * (.8 + 1.1 * rnd(k + 4)), s, (new1 * .8 + .1) * l, .2 + .8 * rnd(k + 5), cut);
        if (r > .01) aim(w, i, X[pa * 4], X[pa * 4 + 1], X[pa * 4 + 2], x - X[pa * 4], y - X[pa * 4 + 1], zz - X[pa * 4 + 2] + 1e-4, r * (g ? 1.9 : 1.75), .022, .022, .25 * l, .95); else set(w, i, 0, 0, 0, 0, 0, 0, 0, 0, 0); }
      c.scale.setScalar(.15 * (1 - .5 * dim)); }; }],
  // a padlock built round stolen data: straps ratchet in click by click, then the shackle drops
  ransom: ['Ransomware', 'The Locksmith', 'An AI that finds your most valuable data, then tightens its straps around it.', 'The straps go slack and the lock falls open', ({ part, core }) => {
    const d = part(BOX, 27), s = part(BOX, 20), h = part(SHACKLE, 1), pl = part(HEX, 1), sp = part(BLADE, 12), c = core(6, .2);
    return (T, l, dim) => { const p = fr(T * .17) * 7, q = p < 5 ? jk(min(p, 4.2), .18) : 4 * (1 - ss((p - 6.3) / .5)), shut = ss((p - 4.4) / .12) * (1 - ss((p - 6.2) / .3)), H = mix(.295 - .019 * q * l, .18, dim), en = 1 - .4 * dim, sq = H / .295, tk = p < 5 ? 1 - ss(fr(p) / .4) : 0;
      for (let i = 0; i < 27; i++) { const x = i % 3 - 1, y = floor(i / 3) % 3 - 1, z = floor(i / 9) - 1, e = (1 - sq) * .06 * (rnd(i + floor(T * 9)) - .5) * l; set(d, i, x * .155 * sq + e, y * .155 * sq - .1, z * .155 * sq, 0, 0, 0, .125 * sq, .125 * sq, .125 * sq, .12 * shut * l, 2 - shut * l * (rnd(i) > .45 ? 1.5 : 0)); }
      for (let j = 0; j < 4; j++) { const o = (j % 2 ? 1 : -1) * .155 * sq, v = j < 2, sag = dim * (.05 + .05 * j) * (j % 2 ? 1 : -1), dr = -.03 * dim * j, L = H * 2 + .09 * en, w = .098 * en, th = .045 * en, ht = (tk * .4 + shut * .12) * l;
        for (let f = 0; f < 4; f++) { const a = f * PI / 2, u = H * sin(a), z = H * cos(a); if (v) set(s, j * 4 + f, o, -.1 + u + dr, z, -a, 0, sag, w, L, th, ht, .3); else set(s, j * 4 + f, u, -.1 + o + dr, z, 0, a, sag, L, w, th, ht, .9); } }
      for (let j = 0; j < 4; j++) set(s, 16 + j, (j < 2 ? -1 : 1) * (H + .045), -.1 + (j % 2 ? 1 : -1) * .155 * sq, 0, 0, 0, PI / 4, .08 * en, .08 * en, .13 * en, tk * l, .1); // ratchets at the strap ends
      for (let j = 0; j < 12; j++) { const a = j * PI / 3 + PI / 6, k = j < 6; if (k) aim(sp, j, (.23 - .02 * q) * cos(a) * en, -.1 + (.23 - .02 * q) * sin(a) * en, H + .06, -cos(a), -sin(a), .25, .13 * l, .035, .03, (tk * .7 + shut * .5) * l, .05); // jaws closing on the lock
        else { const x = j % 2 ? 1 : -1, y = floor((j - 6) / 2) - 1; aim(sp, j, x * (H - (y ? .1 : 0)), -.1 + y * (H - .1), .03, x, y * .9 + .001, 0, (y ? .27 : .19) * (1 + .15 * tk) * l, .06, .05, tk * .5 * l, .75); } } // barbs that keep hands off
      set(h, 0, dim * .08, -.14 + H + .07 * (1 - shut) * en, 0, 0, dim * .7, -dim * .7, 1.2 * en, 1.35 * en, 1.7 * en, shut * .3 * l, .2); set(pl, 0, 0, -.1, H + .03, 0, 0, jk(T * 1.19) * PI / 3, .125 * en, .125 * en, .1 * en, shut * .3 * l, .5); c.position.set(0, -.1, H + .07); c.scale.setScalar(.2 * (1 - .5 * dim)); }; }],
  // fifty-four identical bodies round an empty place where the mind is. They turn, move and change formation as one.
  bots: ['Malicious bots', 'The Hive', 'One mind driving thousands of identical bodies in lockstep.', 'The bodies drop out of step and drift apart', ({ part, core }) => {
    const n = 54, m = part(CHEV, n), c = core(6, .13), F = [[], [], []], o = .1; for (let q = -4; q <= 4; q++) for (let r = max(-4, -q - 4); r <= min(4, 4 - q); r++) if (max(abs(q), abs(r), abs(q + r)) > 1) F[0].push([(q + r / 2) * o * 1.1, r * o * .95]);
    for (let r = 0; r < 11; r++) for (let i = 0; i <= r; i++) if (!(r > 5 && r < 8 && abs(i - r / 2) < 1.1)) F[1].push([(i - r / 2) * .098, .5 - r * .092]); for (let i = 0; i < n; i++) { const a = floor(i / 3) / 18 * TAU, r = .27 + .105 * (i % 3); F[2].push([r * cos(a), r * sin(a)]); }
    F.forEach(f => { f.length = n; f.sort((a, b) => b[1] - a[1] || a[0] - b[0]); });
    return (T, l, dim) => { const w = T * .42, a = floor(w), k = ss(fr(w) / .16), A = F[a % 3], B = F[(a + 1) % 3], turn = -jk(T * 1.26, .3) * PI / 3, beat = fr(T * 1.26);
      for (let i = 0; i < n; i++) { const x = mix(A[i][0], B[i][0], k), y = mix(A[i][1], B[i][1], k), r = hypot(x, y), pulse = exp(-abs(r - beat * .8) * 16), u = dim * (.3 + .7 * rnd(i)), s = .053 * (1 - .4 * dim);
        set(m, i, x + (rnd(i + 5) - .5) * .4 * u, y * (1 - .3 * dim) + (rnd(i + 9) - .5) * .3 * u - .1 * u, .3 * u * (rnd(i + 3) - .5), u * 3 * (rnd(i + 2) - .5), u * 3 * (rnd(i + 1) - .5), turn + u * 5 * (rnd(i + 7) - .5), s * 1.5, s * 1.7, s * 1.7, pulse * .9 * l, .15 + .5 * cl(r * 1.6)); }
      c.position.y = 0; c.scale.setScalar(.13 * (1 - .7 * dim)); }; }],
  // a wall split along a jagged fault. What lives in the gap has many legs, and it is prising the pieces apart.
  vuln: ['Vulnerability', 'The Fault-finder', 'An AI that reads your code for the one crack, then widens it.', 'The crack is closed with nothing left inside', ({ part, core, g: G }) => {
    const Z = [[.05, .5], [-.05, .34], [.09, .2], [-.07, .02], [.07, -.16], [-.05, -.32], [.03, -.5]], C = [[[[-.3, .5], ...Z.slice(0, 4).map(p => p), [-.36, .1]], -.8, .5], [[[-.36, .1], ...Z.slice(3), [-.27, -.5]], -.9, -.45], [[[.33, .5], Z[0], Z[1], Z[2], [.37, .3]], .8, .7], [[[.37, .3], Z[2], Z[3], Z[4], [.36, -.24]], 1, 0], [[[.36, -.24], Z[4], Z[5], Z[6], [.28, -.5]], .8, -.7]];
    const ch = C.map(c => part(extrude(c[0], .13), 1)), hot = part(BOX, 46), leg = part(BLADE, 14), c = core(4, .13); // the hot strip lies in the gap
    return (T, l, dim) => { const p = fr(T * .2) * 6, op = (p < 4.6 ? jk(p, .16) / 5 : 1 - .75 * ss((p - 5.2) / .4)) * l * (1 - (G.userData.open || 0)) + 2.7 * (G.userData.open || 0) * l, jolt = p < 4.6 ? 1 - ss(fr(p) / .3) : 0;
      ch.forEach((m, i) => { const g = (.02 + .085 * op) * l, x = C[i][1], y = C[i][2]; set(m, 0, x * g, y * g * .8, 0, y * op * .16, x * op * .3, -x * y * op * .16, 1, 1, 1, 0, .55); });
      for (let i = 0; i < 6; i++) { const a = Z[i], b = Z[i + 1], w = (.012 + .05 * op) * l + .002; aim(hot, i, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -.03, b[0] - a[0], b[1] - a[1], 0, hypot(b[0] - a[0], b[1] - a[1]) + .02, w, .05, (.8 + .5 * jolt) * l, .05); }
      for (let i = 0; i < 20; i++) { const j = i % 6, f = rnd(i + 2), sd = i % 2 ? 1 : -1, x0 = mix(Z[j][0], Z[j + 1][0], f), y0 = mix(Z[j][1], Z[j + 1][1], f), L = (.09 + .13 * rnd(i + 7)) * cl(op * 1.5 - .5 * rnd(i + 11)) * l, up = (rnd(i + 5) > .5 ? 1 : -1) * L * .45, x1 = x0 + sd * (.07 + L), y1 = max(-.44, min(.44, y0 + up)), bit = floor(T * 6) % 20 === i ? 1 : .15; // L-shaped traces
        set(hot, 6 + i * 2, x0 + sd * (.07 + L / 2), y0, .078, 0, 0, 0, L + .001, .006 * l, .004, bit * l, .5); set(hot, 7 + i * 2, x1, (y0 + y1) / 2, .078, 0, 0, 0, .006 * l, abs(y1 - y0) + .001, .004, bit * l, .5); }
      const at = .24 * sin(jk(T * 1.3, .3) * 1.1); for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, y = cl((at + (floor(i / 2) - 3) * .085 + .5)) * 6, j = min(5, floor(y)), f = y - j, zx = mix(Z[j][0], Z[j + 1][0], f), zy = .5 - y / 6, st = sin(jk(T * 4 + i * .37, .4) * 2.4) * .5 * l;
        aim(leg, i, zx, zy * .98, .07, sd, (floor(i / 2) - 3) * -.17 + st, .35, (.21 + .05 * rnd(i) + .05 * op) * l * l, .013 * l, .018 * l, (.15 + .5 * jolt) * l, .8); }
      const y = cl(at + .5) * 6, j = min(5, floor(y)); c.position.set(mix(Z[j][0], Z[j + 1][0], y - j), .5 - y / 6, .12); c.scale.setScalar(.12 * l); }; }, .86],
  // a key that cuts itself: the mind is the bow, and the teeth try heights until the lock gives. userData.bare leaves the lock out
  access: ['Unauthorised access', 'The Lockpick', 'An AI that tries every door, and remembers which ones gave a little.', 'It runs out of doors and folds away', ({ part, core, g }) => {
    const sh = part(BLADE, 2), th = part(BOX, 7), bow = part(BOX, 14), lk = part(BOX, 2), sk = part(SHACKLE, 1), kh = part(HEX, 1), c = core(8, .3);
    return (T, l, dim) => { const p = fr(T * .2) * 8, tr = floor(T * 9), run = floor(T * .2), won = p > 5.2 ? ss((p - 5.2) / .3) * (1 - ss((p - 7.5) / .4)) : 0, y0 = -.36 + .2 * dim, k = 1 - .45 * dim, L = .5 * (1 - .6 * dim), push = p < 5 ? .03 * (1 - ss(fr(p) / .3)) * l : 0, y = y0 + push, bare = g.userData.bare ? 0 : l;
      set(th, 5, 0, y + .15 * k + L / 2, 0, 0, 0, 0, .07 * k, L, .07 * k, won * .4 * l, .15); set(th, 6, 0, y + .2 * k, 0, 0, 0, 0, .15 * k, .045, .1 * k, .15 * l, .15); // shank and collar
      set(sh, 0, 0, y + .15 * k + L, 0, 0, 0, 0, .05 * k, .1 * k, .05 * k, .3 * l, .1); set(sh, 1, -.085, y + .2 * k, .02, 0, 0, .03, .022, L * .85, .022, .2 * l, .95); // tip, and the thin pick beside it
      for (let i = 0; i < 5; i++) { const goal = .06 + .1 * rnd(i + run * 17), go = p > i && p < i + 1, len = (p >= i + 1 ? goal * (1 - ss((p - 7.5) / .4)) : go ? .04 + .13 * rnd(tr + i) : .03) * l + .004; set(th, i, .03 + len / 2, y + .15 + (.2 + i * .068) * mix(1, .4, dim), 0, 0, 0, 0, len, .05 * k, .065 * k, (go ? 1 : p >= i + 1 ? .35 + won * .5 : 0) * l, go ? 0 : .3); }
      const tn = jk(T * 1.2, .25) * PI / 6; for (let i = 0; i < 14; i++) { const o = i < 8, a = o ? (i + .5) * PI / 4 : i * PI / 3 + tn, r = (o ? .175 : .115) * k; set(bow, i, r * cos(a), y + r * sin(a), o ? 0 : .03, 0, 0, a, (o ? .06 : .03) * k, (o ? .155 : .05) * k, .08 * k, won * .4 * l, o ? .25 : .9); } // a closed eight-sided bow
      set(lk, 0, 0, .33, -.02, 0, 0, 0, .34 * bare, .24 * bare, .12 * bare, .04, 2); set(lk, 1, 0, .3, .05, 0, 0, 0, .035 * bare, .1 * bare, .02 * bare, .8, 3); set(kh, 0, 0, .355, .05, 0, 0, 0, .042 * bare, .042 * bare, .04 * bare, .8, 3); // the lock it is trying: teal, with a lit keyhole
      set(sk, 0, won * .05 * bare, .42 + won * .07 * bare, -.02, 0, 0, -won * .3, .68 * bare, .8 * bare, bare, .1, 2);
      c.position.set(0, y, .03); c.scale.setScalar(.21 * k); }; }, .95],

  // a calm teal badge made of tiles. The tiles do not hold: for a moment each cycle they are a barbed hook.
  phish: ['Phishing', 'The Mimic', 'An AI that wears a trusted shape. Watch it: the shape does not hold.', 'The disguise falls and only the hook is left', ({ part, core }) => {
    const A = []; for (let r = -5; r <= 5; r++) for (let q = -5; q <= 5; q++) { const x = (q + (r & 1) / 2) * .112, y = r * .097; if (y < .41 && abs(x) < (y > 0 ? .37 : .39 * sqrt(max(0, 1 - (y / .5) ** 2)))) A.push([x, y]); }
    A.sort((a, b) => b[1] - a[1] || a[0] - b[0]); const n = A.length, m = part(HEX, n), c = core(5, .13), tick = A.map(([x, y]) => (x < -.02 && x > -.2 && abs(y + x + .13) < .052) || (x >= -.02 && x < .23 && abs(y - x * 1.15 + .085) < .066) ? 1 : 0);
    const B = A.map((_, i) => { const u = i / (n - 1); if (u > .88) { const k = (u - .88) / .12; return [-.25 + .13 * k, .06 - .13 * k, -2.2, .035 * (1 - .5 * k)]; } const s = u / .88 * 1.32, sd = i % 2 ? .028 : -.028; if (s < .56) return [.13 + sd, .4 - s, 0, .055]; const a = (s - .56) / .19; if (a < PI) return [-.06 + (.19 + sd) * cos(a), -.16 - (.19 + sd) * sin(a), -a, .056]; const v = s - .56 - .19 * PI; return [-.25 + sd * (1 - v * 4), -.16 + v * 1.5, 0, .055 * (1 - v * 2.6)]; });
    return (T, l, dim) => { const p = fr(T * .17), on = (ss((p - .02) / .09) - ss((p - .64) / .07)) * (1 - ss(dim * 2.2)), k6 = floor(T * 7);
      for (let i = 0; i < n; i++) { const d = ss(on * 1.7 - .7 * rnd(i + 3)), g = d > .9 && rnd(i * 3 + k6) > .93 ? 1 : 0, o = 4 * d * (1 - d), sz = mix(B[i][3], .06, d), h = d > .5 && !g;
        set(m, i, mix(B[i][0], A[i][0], d) + g * .03, mix(B[i][1], A[i][1], d), o * .25 * (rnd(i) - .3) + g * .07, o * 2, (1 - d) * .5 + g * .6, (1 - d) * B[i][2], sz * mix(.8, 1, d), sz * mix(1.25, 1, d), sz * mix(1.4, .5, d), (h ? (tick[i] ? 1.1 : .08) : .22 + g * .5) * l, h ? (tick[i] ? 3 : 2) : .15 + .8 * rnd(i)); }
      c.position.set(.13, .45, -.02); c.scale.setScalar(.15 * (1 - .2 * dim) * (1 - on)); }; }],
  // a hard ribbed tank with three stiff clawed lines plugged into a block of your data. It goes in teal and comes out hot.
  exfil: ['Data theft', 'The Siphon', 'An AI that drains your data in pieces too small to notice.', 'The line is cut and the pieces stop', ({ part, core }) => {
    const rib = part(BOX, 8), arm = part(BOX, 12), dat = part(BOX, 8), bit = part(BOX, 18), claw = part(BLADE, 10), c = core(6, .3), X = new Float32Array(3 * 3 * 3);
    return (T, l, dim) => { const full = .5 + .5 * sin(T * 1.4) * l, tug = (1 - ss(fr(T * .7) / .35)) * l, gone = floor(T * .45) % 8;
      for (let i = 0; i < 5; i++) { const w = exp(-abs(fr(i / 5 + T * .55) - .5) * 10) * l, h = [.3, .5, .62, .54, .36][i] * (1 + .1 * w) * (1 - .12 * dim); set(rib, i, -.5 + i * .095, 0, 0, 0, 0, 0, .075, h, h * .55, w * .35 * l, .1 + .16 * i); } // a tank of hard ribs, filling
      set(rib, 5, -.27, 0, 0, 0, 0, 0, .52, .13, .2, .05 * l, .6); set(rib, 6, -.3, .25 - .03 * dim, 0, 0, 0, 0, .34, .06, .16, .1 * full * l, .85); set(rib, 7, -.3, -.25 + .03 * dim, 0, 0, 0, 0, .34, .06, .16, .1 * full * l, .85);
      for (let j = 0; j < 3; j++) { const s = 1 - j, o = j * 9, far = .03 * tug; X[o] = -.08; X[o + 1] = s * .17; X[o + 2] = 0; X[o + 3] = .12 + far * .5; X[o + 4] = s * (.34 + .05 * tug); X[o + 5] = .06; X[o + 6] = .29 + far * .4; X[o + 7] = s * .13; X[o + 8] = .08; // three stiff lines: root, elbow, grip
        const dx = -.03 * dim, dy = -(.12 + .07 * j) * dim, w = j === 1 ? .075 : .055; beam(arm, j * 4, X[o], X[o + 1], X[o + 2], mix(X[o + 3], X[o], .25 * dim), mix(X[o + 4], X[o + 1], .25 * dim), X[o + 5], w, .1 * l, .25); beam(arm, j * 4 + 1, X[o + 3] + dx + .06 * dim, X[o + 4] + dy, X[o + 5], X[o + 6] + dx, X[o + 7] + dy, X[o + 8], w * .8, .2 * l, .7);
        set(arm, j * 4 + 2, X[o + 3] - .03 * dim, X[o + 4], X[o + 5], 0, 0, PI / 4, w * 1.5, w * 1.5, w * 1.7, tug * .4 * l, .05); set(arm, j * 4 + 3, X[o], X[o + 1], 0, 0, 0, 0, .07, w * 2, .15, .1 * l, .4);
        for (let k = 0; k < 2; k++) aim(claw, j * 2 + k, X[o + 6] + dx, X[o + 7] + dy, .1, 1, (k ? -.75 : .75) + .5 * dim - (j - 1) * .3 * (k ? -1 : 1), .1, .17, .04, .04, (.15 + tug * .6) * l, .05); }
      for (let i = 0; i < 4; i++) aim(claw, 6 + i, -.5, (i - 1.5) * .13, 0, -1, (i - 1.5) * .5, .1, .16 * (1 - .4 * dim), .05, .05, .05 * l, .9);
      for (let i = 0; i < 8; i++) { const a = i & 1, b = i >> 1 & 1, z = i >> 2, out = i === gone ? .5 * l : 1; set(dat, i, .38 + a * .115, (b - .5) * .115, .02 + (z - .5) * .115, 0, 0, 0, .1 * out, .1 * out, .1 * out, (i === gone ? .8 : .06) * l, 2); } // your data, held by the corners
      for (let i = 0; i < 18; i++) { const j = i % 3, o = j * 9, p = fr(T * .3 + i / 18), q = p * 2, e = q < 1 ? 3 : 0, k = fr(q), s = .042 * (1 - .3 * dim), dy = q < 1 ? -(.12 + .07 * j) * dim : 0; set(bit, i, mix(X[o + e + 3], X[o + e], k), mix(X[o + e + 4], X[o + e + 1], k) + dy, mix(X[o + e + 5], X[o + e + 2], k) + .05, 0, 0, i, s, s, s, (.35 + p * .5) * l, p < .55 ? 2 : .1); }
      c.position.set(-.29, 0, .2); c.scale.setScalar((.27 + .03 * full) * (1 - .3 * dim)); }; }, .92],

  // three walls of force, each at a later stage: swelling, leaning, breaking. The mind rides under the crest.
  flood: ['Flooding attack', 'The Surge', 'An AI that turns borrowed machines into wave after wave.', 'The waves flatten out to a still line', ({ part, wave, core }) => {
    const n = 3, m = wave(n), b = part(BOX, 24), c = core(3, .13); m.rotation.y = b.rotation.y = -.75;
    return (T, l, dim) => { let bx = 0, bA = 0;
      for (let i = 0; i < n; i++) { const p = fr(jk(T * 1.5, .7) / 9 + i / 3), A = (.16 + .6 * ss(p / .72)) * ss(p / .1) * (1 - ss((p - .88) / .12)) * l + .012, x = mix(-.4, .36, p); M.makeTranslation(x, -.36 + .2 * dim, (i - 1) * .02); m.setMatrixAt(i, M); tint(m, i, .12 * l, ss((p - .15) / .5), A); if (A > bA) { bA = A; bx = x; } }
      for (let i = 0; i < 24; i++) { const p = fr(T * .8 + i / 24), r = rnd(i + floor(T * .8 + i / 24) * 7), s = .03 * (1 - p) * l; set(b, i, bx + bA * (.22 + p * .4), -.36 + bA * (.8 + .3 * r - p * p * .95), (rnd(i) - .5) * .75, p * 5, r * 6, 0, s, s, s, .6 * l, r); } // spray off the crest
      c.position.set(bx * .73 - .06, -.36 + bA * .56, bx * .68 + .22); c.scale.setScalar(.19 * bA * l); }; }, .92],
  // the full adversary: long blades round a black crystal, rebuilding itself into a new plan every second and a half
  rogue: ['Hostile AI', 'The Rogue Mind', 'A full adversary. It plans, probes, learns from each failure and tries again.', 'Out-thought: every plan it tries is already closed', ({ part, core, g }) => {
    const n = 26, m = part(BLADE, n), x = part(GEM, 1), w = part(BOX, 72), c = core(7, .3), z = new Float32Array(7), V = []; // each plan lists, per blade: root, direction, length
    const plan = f => V.push(Array.from({ length: n }, (_, i) => f(i, i % 2 ? 1 : -1, floor(i / 2) / 12)));
    plan((i, s, u) => { const a = (u - .5) * 1.5, k = 1 - abs(u - .5) * 1.1; return [sin(a) * .2, s * cos(a) * .17, .1 * sin(i * 2), sin(a) * .8, s, .15 * sin(i), .5 * k * (s > 0 ? 1 : .8)]; }); // tall crown
    plan((i, s, u) => { const y = 1 - 2 * (i + .5) / n, r = sqrt(1 - y * y), a = i * 2.39996; return [r * cos(a) * .2, y * .2, r * sin(a) * .2, r * cos(a), y, r * sin(a), .3 + .1 * (i % 3)]; }); // all-round guard
    plan((i, s, u) => { const a = (u - .5) * 2.5, q = .27 + .05 * (i % 4 > 1); return [s * cos(a) * q, sin(a) * q * 1.15, .05, -s * sin(a) * .8 + s * .5, cos(a) * (u < .5 ? -1 : 1), .1, .24 + .2 * abs(u - .5) * 2]; }); // two jaws
    plan((i, s, u) => { const a = i / n * TAU * 2, q = .08 + .13 * (i % 3) / 2; return [.12 - .1 * (i % 3), sin(a) * q * 1.4, cos(a) * q, -1, sin(a) * .28, cos(a) * .28, i % 3 ? .34 : .5]; }); // a lance aimed at you
    plan((i, s, u) => { const a = i / n * TAU; return [cos(a) * .19, sin(a) * .19, 0, cos(a + .95), sin(a + .95), .12 * s, .2 + .22 * (i % 2)]; }); // turning saw
    const N = Array.from({ length: 12 }, (_, i) => { const y = 1 - 2 * (i + .5) / 12, r = sqrt(1 - y * y), a = i * 2.39996; return [r * cos(a), y, r * sin(a)]; });
    return (T, l, dim) => { const op = g.userData.open || 0, v = T * .62, k = floor(v), A = V[k % 5], B = V[(k + 1) % 5], O = V[1], f = fr(v), think = floor(T * 7);
      for (let i = 0; i < n; i++) { const q = ss((f - .22 * rnd(i)) / .16), a = A[i], b = B[i], o = O[i]; for (let j = 0; j < 7; j++) z[j] = mix(mix(a[j], b[j], q), o[j], op); const e = i / n * TAU, s = i % 2 ? 1 : -1, far = 1 + op * .75;
        aim(m, i, mix(z[0] * far, .035 * cos(e), dim), mix(z[1] * far, s * -.02, dim), mix(z[2] * far, .035 * sin(e), dim), mix(z[3], .1 * cos(e), dim) + 1e-4, mix(z[4], s, dim), mix(z[5], .1 * sin(e), dim), mix(z[6] * (1 - .3 * op), .3, dim), .046, .026, (4 * q * (1 - q) * .5 + (rnd(think + i) > .93 ? .5 : 0)) * l, .1 + .8 * rnd(i)); }
      const r = .125 * (1 - .35 * dim), th = jk(T * 1.24, .3) * .7; set(x, 0, 0, 0, 0, th, th * 1.4, 0, r, r * 1.25, r, -.12 * l, .5);
      let q = 0; const R1 = (.2 + .12 * op) * (1 - .7 * dim); for (let i = 0; i < 12; i++) for (let j = 1; j < 4; j++) { const a = N[i], b = N[(i + j * (1 + (think >> 4) % 2)) % 12], hot = (think + i) % 12 < 2 ? 1 : .05; beam(w, q++, a[0] * R1, a[1] * R1, a[2] * R1, b[0] * R1, b[1] * R1, b[2] * R1, .0045 * l, hot * l, .8); } // its thinking, wired differently every few seconds
      for (let i = 0; i < 6; i++) { const ph = T * .5 + i / 6, gen = floor(ph) * 6 + i, p = fr(ph), re = (ss(p / .5) - ss((p - .62) / .12)) * l * (1 - op), a = rnd(gen) * TAU, tz = (rnd(gen + 3) - .5) * .5; let px = .15 * cos(a), py = .15 * sin(a), pz = 0; // feelers: reach, meet something, snap back
        for (let j = 1; j < 7; j++) { const d = .15 + .46 * re * j / 6, b = a + (rnd(gen * 7 + j) - .5) * .5, nx = d * cos(b), ny = d * sin(b), nz = tz * d; beam(w, q++, px, py, pz, nx, ny, nz, .009 * re, (j === 6 ? 1 : .35) * re, .95); px = nx; py = ny; pz = nz; } }
      c.scale.setScalar(.32 * l); }; }, .8],
  drone: ['', '', '', '', ({ part }) => { const m = part(BLADE, 4); return (T, l) => { const a = jk(T * 2, .3) * PI / 2; for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; aim(m, i, .05 * cos(b), .05 - .1 * l, .05 * sin(b), .75 * cos(b), -1 + .4 * (1 - l), .75 * sin(b), .34 * l + .06, .05, .05, .05 * l, .75); } set(m, 3, 0, -.12, 0, 0, a, 0, .075, .46, .075, .3 * l, .15); }; }],
};
const KINDS = Object.keys(DEF).filter(k => DEF[k][0]);

function make(kind) {
  if (!BOX) init();
  const g = new THREE.Group(), b = new THREE.Group(), U = { t: { value: 0 }, dim: { value: 0 }, lt: { value: 0 }, fade: { value: 0 } }, ext = { derivatives: true }, parts = [], cores = [];
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, extensions: ext });
  const inst = (geo, n, mt) => { const m = new THREE.InstancedMesh(geo, mt, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.frustumCulled = false; parts.push(m); b.add(m); return m; };
  const kit = { g, part: (geo, n) => inst(geo, n, mat), wave: n => inst(SHEET, n, new THREE.ShaderMaterial({ uniforms: U, defines: { GRID: 1 }, vertexShader: WAVE, fragmentShader: FRAG, side: THREE.DoubleSide, extensions: ext })),
    core: (n, s) => { const m = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ uniforms: { ...U, n: { value: n }, st: { value: 0 } }, vertexShader: CV, fragmentShader: CF, transparent: true, depthWrite: false })); m.frustumCulled = false; m.scale.setScalar(s); cores.push(m); b.add(m); return m; } };
  const pose = DEF[kind][4](kit), size = DEF[kind][5] || 1; let T = 0, last = 0, glow; g.add(b);
  if (cores[0]) { glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff2f4d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(1.5, 1.5, 1); glow.renderOrder = -1; b.add(glow); }
  g.userData.tick = (t, dim = 0, light = false, fade = 0) => { const l = 1 - dim; T += (t - last) * l; last = t; U.t.value = T; U.dim.value = dim; U.lt.value = light ? 1 : 0; U.fade.value = fade; b.scale.setScalar(size * (1 - .42 * dim)); if (g.userData.flip < 0) b.scale.x *= -1;
    pose(T, l, dim); for (const m of parts) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; for (const c of cores) c.material.uniforms.st.value = jk(T * .9, .3) * .8;
    if (glow) { glow.visible = !light && l > .02; glow.material.opacity = .2 * l * (1 - fade); } };
  return g;
}

/* ---------- the shared choreography: how the cast acts with the guardian and its rings ---------- */
const RAD = { malware: [.56, .12], ransom: [.6, .22], bots: [.62, .27], vuln: [.6, .3], access: [.58, .15], phish: [.58, .31], exfil: [.62, .34], flood: [.7, .28], rogue: [.54, .13], drone: [.45, .17] }; // measured radius at scale 1: alive, drained (bots and flood end up sparse, so they count as smaller)
const STARS = { detect: ['access', 'phish', 'exfil'], study: ['rogue', 'vuln', 'malware'], contain: ['ransom', 'bots', 'flood'] }; // each visit to a state brings on the next one
const CAST = ['rogue', 'malware', 'access', 'bots', 'ransom', 'exfil', 'vuln', 'flood', 'phish'], ESCORT = ['', 'drone1', 'drone2', 'drone3'], DEG = PI / 180;
const DEFEND = [[318, -28, 0], [222, 28, .1], [6, -22, .4], [174, 22, .54], [40, -20, .67]]; // where it meets the ring, how far the ring carries it, when. Kept in order of time, so no kind is needed twice at once
const PRESS = [['access', -11, 0], ['ransom', 189, .25], ['rogue', 19, .55], ['malware', 213, .8], ['flood', -39, 1.1], ['phish', 164, 1.35], ['exfil', 48, 1.6], ['vuln', 236, 1.85], ['bots', -64, 2.1]]; // kind, place round the ring, when
function troupe(scene) {
  if (!window.THREE) return () => {};
  const N = 9, pool = {}, all = [], role = Array(N).fill(null), th = new Float32Array(N), rho = new Float32Array(N), cz = new Float32Array(N), was = new Float32Array(N).fill(9), visits = { detect: 0, study: 0, contain: 0 };
  const fake = { ribbon: new Float32Array(97 * 3), avoid: { x: 0, y: 0, r: 1.2 }, work: { x: 1, y: 0 }, tall: false, view: { w: 4, h: 2.2 } }; // stands in when the stage sends no ctx
  let prev = '', since = 0, last = 0, dt = 0, snap = true, built = false, lit = false, X = fake, real = false, cx = 0, cy = 0, rx = 2.3, ry = 1.7, px = 0, py = 0, pz = 0, nx = 0, ny = 0; // (cx, cy, rx, ry): the middle and size of the ring now. p, n: last point touched on it and the way out
  const guess = cur => { const asp = innerWidth / max(470, min(.74 * innerHeight, 700)), v = fake.view, a = fake.avoid, mid = cur === 'defend' || cur === 'protect'; fake.tall = asp < 1.2; v.h = fake.tall ? 3.4 : 2.2; v.w = v.h * asp;
    a.x = mid || fake.tall ? 0 : -2.2; a.y = fake.tall ? 1 : 0; fake.work.x = fake.tall ? 0 : 1; fake.work.y = fake.tall ? -1.5 : 0; const w = fake.tall ? min(1.6, v.w - .1) : 2.3, h = fake.tall ? 1.5 : 1.7;
    for (let i = 0; i < 97; i++) { const q = i / 96 * TAU; fake.ribbon[i * 3] = w * cos(q); fake.ribbon[i * 3 + 1] = a.y + h * sin(q); } };
  const claim = kind => { let a = pool[kind]; if (a) return a.on ? null : a; if (built && !snap) return null; built = true; // at most one new body per frame
    const k = kind.startsWith('drone') ? 'drone' : kind; a = pool[kind] = { g: make(k), id: kind, kind: k, on: false, going: false, a: 0, vis: 0, from: 1, clk: all.length * 1.7, dim: 0, R: 0 }; a.g.userData.kind = k; a.g.visible = false; scene.add(a.g); all.push(a); return a; };
  const show = (a, vis) => { a.vis = vis; const k = 1 - .3 * a.dim, r = RAD[a.kind]; a.g.visible = vis > .01; a.g.userData.dim = a.dim; a.g.scale.setScalar(max(.001, a.R * k / mix(r[0], r[1], a.dim) * (.75 + .25 * vis))); if (a.g.visible) a.g.userData.tick(a.clk, a.dim, lit, 1 - vis); }; // folded-up bodies are small, so they are drawn nearer to life size
  const clear = (x, y, R) => { const o = X.avoid, dx = x - o.x, dy = y - o.y, d = hypot(dx, dy) || 1, k = max(1, (o.r + R) / d); px = o.x + dx * k; py = o.y + dy * k; }; // step round the guardian, never over it
  // role i is played by this kind, of radius R, here. vis 0 frees the body for another role
  const play = (i, kind, R, x, y, z, ax, ay, az, dim, vis, rate = 1, flip = 1, open = 0, bare = 0) => { let a = role[i]; if (a && (vis <= 0 || a.id !== kind)) { a.on = a.g.visible = false; a = role[i] = null; } if (vis <= 0) return;
    if (!a) { if (!(a = claim(kind))) return; role[i] = a; a.on = true; a.going = false; a.a = snap ? 1 : 0; }
    a.a = min(1, a.a + dt / .4); a.clk += dt * rate; a.dim = dim; a.R = R; const u = a.g.userData; u.flip = flip; u.open = open; u.bare = bare; a.g.position.set(x, y, z); a.g.rotation.set(ax, ay, az); show(a, min(vis, ss(a.a))); };
  const measure = () => { const r = X.ribbon; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let j = 0; j < r.length; j += 3) { x0 = min(x0, r[j]); x1 = max(x1, r[j]); y0 = min(y0, r[j + 1]); y1 = max(y1, r[j + 1]); } cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; rx = max(.3, (x1 - x0) / 2); ry = max(.3, (y1 - y0) / 2); };
  const reach = () => { const r = X.ribbon, w = X.work; let m = 0; for (let j = 0; j < r.length; j += 3) m = max(m, hypot(r[j] - w.x, r[j + 1] - w.y)); return m; }; // how wide the cage is now
  const touch = (i, a, p, give) => { const r = X.ribbon, tx = cx + 1.3 * rx * cos(a), ty = cy + 1.3 * ry * sin(a); let b = 0, bd = 1e9; // the nearest place on the real ring, followed smoothly as it moves
    for (let j = 0; j < r.length; j += 3) { const d = (r[j] - tx) ** 2 + (r[j + 1] - ty) ** 2; if (d < bd) { bd = d; b = j; } }
    const u = (r[b] - cx) / rx, v = (r[b + 1] - cy) / ry, q = hypot(u, v), k = snap || p < was[i] ? 1 : 1 - exp(-dt * 12); was[i] = p; let da = atan2(v, u) - a; da -= TAU * Math.round(da / TAU); da = a + max(-give, min(give, da)) - th[i]; da -= TAU * Math.round(da / TAU); th[i] += da * k; rho[i] = mix(rho[i], q, q > rho[i] && k < 1 ? 1 - exp(-dt * 26) : k); cz[i] += (r[b + 2] - cz[i]) * k;
    px = cx + rho[i] * rx * cos(th[i]); py = cy + rho[i] * ry * sin(th[i]); pz = cz[i]; nx = cos(th[i]) / rx; ny = sin(th[i]) / ry; const l = hypot(nx, ny); nx /= l; ny /= l; };
  const deck = () => X.floor ?? X.view.h * (X.tall ? -.745 : -.915); // the floor of the stage: nothing alive goes below it, on its way in or out. The bottom edge of the picture counts too
  // meet the ring at angle a: q 0 = out of sight, 1 = pressed against it. away 0..1 turns it round. Low places have no room at the side, so those come in past the viewer instead
  const meet = (i, kind, R, a, p, q, dim, vis, away, rate, give) => { touch(i, a, p, give); const v = X.view, r = R * (1 - .3 * dim), low = max(deck(), -.94 * v.h * (1 - max(0, cz[i]) / (2.904 * v.h))) + r, near = X.tall || -ny > .8, gap = R * (.95 - (away ? .25 : .55) * dim) + .06, sd = nx < 0 ? -1 : 1, x1 = px + nx * gap, y1 = max(low, py + ny * gap), key = kind === 'access', z1 = pz, tip = atan2(-ny, -nx) - PI / 2;
    const x0 = near ? x1 * 1.3 : sd * (v.w + R + .1), y0 = max(low, near ? y1 : y1 * 1.2 + .5 * ss((ny - .75) / .2)), z0 = near ? v.h * 1.6 : z1; if (near) q = mix(ss((q - .3) / .4), 1, ss(away * 4)); // one long lunge, with its pauses out of sight and at the ring, never half in the picture. Then it turns away where it stands: a step back would take it off the bottom of the picture
    clear(mix(x0, x1, q), mix(y0, y1, q), r); play(i, kind, R, px, py, mix(z0, z1, q), kind === 'flood' ? .12 + .45 * dim : .12, key ? 0 : -nx * .45 + .2 * sin(last * .5 + i) * (1 - dim) + away * 2.3 * sd, key ? tip + away * 2.6 * sd : 0, dim, vis, rate, kind === 'exfil' || kind === 'flood' ? -sd : 1, 0, 1); };
  const act = (cur, e, t, light, ctx) => { real = !!(ctx && ctx.ribbon && ctx.ribbon.length > 5); X = real ? ctx : fake; if (!real) guess(cur); dt = t - last; last = t; lit = light; built = false; snap = dt > .3 || dt < 0; dt = max(0, min(.1, dt));
    const enter = cur !== prev || e < since; since = e; if (enter) { if (e > .5) snap = true; prev = cur; // the same state started again counts as a new entry
      role.fill(null); was.fill(9); for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.on && !a.going) { a.going = true; a.from = a.vis; a.a = 1; } } if (cur in visits) visits[cur]++; }
    act.star = cur in STARS ? STARS[cur][(visits[cur] + 2) % 3] : null; const w = X.work, v = X.view;
    for (let i = 0; i < all.length; i++) { const a = all[i]; if (!a.going) continue; a.a = snap ? 0 : a.a - dt / .55; if (a.a <= 0) { a.on = a.going = a.g.visible = false; continue; } // the last scene drains and dissolves where it stands
      a.dim = min(1, a.dim + dt / .45); a.clk += dt; if (real) { clear(a.g.position.x, a.g.position.y, a.R * .7); a.g.position.x = px; a.g.position.y = py; } show(a, a.from * ss(a.a)); }

    if (cur === 'defend') { measure(); const tall = X.tall, n = tall ? 2 : 5, room = tall ? cy - ry + v.h : v.w - abs(cx) - rx, R = tall ? max(.26, min(.5, room * .4, v.w / 3.5)) : max(.26, min(.47, room * .3)), P0 = tall ? 4.4 : 4.6;
      for (let i = 0; i < n; i++) { const L = DEFEND[i], c = (e - .2) / P0 - (tall ? i / 2 : L[2]), p = c - floor(c); if (c < 0 || p > .93) { play(i, '', 0, 0, 0, 0, 0, 0, 0, 0, 0); was[i] = 9; continue; }
        const q = jk(min(p / .28, .999) * 3, .55) / 3, held = ss((p - .33) / .5), dim = ss((p - .33) / .24), hit = p > .28 ? exp(-(p - .28) * 26) : 0; // lunge, lunge, lunge, caught: carried along the ring while it drains
        const a = tall ? -PI / 2 + (i * 2 - 1) * (.7 - .35 * held) : (L[0] + L[1] * held) * DEG; meet(i, CAST[(i + n * floor(c)) % 9], R, a, p, q - .05 * hit * abs(sin(p * 160)), dim, 1 - ss((p - .8) / .13), 0, 1, tall ? .1 : .2); } }
    else if (cur === 'protect') { measure(); const tall = X.tall, room = tall ? cy - ry + v.h : v.w - abs(cx) - rx, R = tall ? max(.26, min(.5, room * .4, v.w / 3.5)) : max(.24, min(.385, room * .3));
      for (let i = 0; i < N; i++) { const L = PRESS[i], end = tall ? 5.7 : 7.4 + i * 4 % 9 * .55, P0 = tall ? 17.4 : end + 1.5, c = (e - .2 - (tall ? floor(i / 3) * 5.8 + i % 3 * .7 : L[2])) / P0, s = (c - floor(c)) * P0; if (c < 0 || s > end) { play(i, '', 0, 0, 0, 0, 0, 0, 0, 0, 0); was[i] = 9; continue; }
        const turn = end - 3, q = jk(min(s / 1.6, .999) * 3, .55) / 3, look = s > 1.6 && s < turn ? 1 : 0, away = ss((s - turn) / 1.1), k = (jk(s * 1.1 + i, .25) % 3 - 1) * look, out = .035 * look * abs(sin(s * 5 + i)) + .3 * away * (tall ? .6 : 1) * min(1, 1.7 / (v.w - rx)); // press, try a little to each side, find no gap, turn round and go
        meet(i, L[0], L[0] === 'rogue' ? R * 1.08 : tall && i % 3 === 1 ? min(R, (cy - ry - deck()) / 1.9) : R, tall ? -PI / 2 + (i % 3 - 1) * .7 : L[1] * DEG + .045 * k, s, q - out, ss((s - turn - .5) / 1.1), 1 - ss((s - end + .8) / .8), away, 1 + .5 * look, .06); } }
    else if (cur === 'detect') { const k = act.star, R = X.tall ? min(.64, v.w * .27) : .76, hx = min(w.x + (X.tall ? 1.05 : 1.45), v.w - R - (X.tall ? .22 : .12)), hy = w.y, q = jk(min(e / 1.7, .999) * 4, .5) / 4, seen = ss((e - 2.55) / .14), z = max(0, e - 3.2), peek = z > 0 ? sin(jk(z * .8, .16) * 2.1) : 0, key = k === 'access';
      // in by lunges; the light finds it and everything about it stops; it flinches back, looks for a way out, freezes again
      const x = mix(v.w + R + .2, hx, q) + (.17 * seen - .08 * ss(z)) * (X.tall ? .5 : 1) + .015 * seen * sin(e * 38) * exp(-z), y = hy + .1 * peek * seen, turn = seen * (.55 + .55 * peek);
      play(0, k, R * (1 - .07 * seen), x, y, 0, 0, key ? .2 * sin(e * .6) : (1 - seen) * -.35 + turn * (key ? .3 : .5), key ? .42 - turn * .45 : 0, 0, 1, e > 1.9 && e < 2.6 ? 0 : z > 0 && abs(fr(z * .8) - .6) < .3 ? .25 : 1.3, k === 'exfil' ? -1 : 1);
      if (!X.tall && v.w > hx + 1.6) for (let i = 1; i < 4; i++) { const flee = ss((e - 2.3 - (i !== 2) * .15) / .9), r = .2, f = (i - 2), a = jk(min(cl((e - .5 - i * .15) / 1.4), .999) * 3, .5) / 3; play(i, ESCORT[i], r, mix(v.w + .4, min(hx + 1.2, v.w - .25), a) + flee * 1.6, hy + (f > 0 ? .5 : f ? -.95 : -.2) + .03 * sin(e * 2 + i), -.1, 0, 0, PI / 2 + flee * PI * (f || 1), 0, 1 - ss((flee - .7) / .3)); } } // its escorts do not wait
    else if (cur === 'study') { const k = act.star, op = ss((e - 1.3) / 2.4), R = .9; play(0, k, R * mix(.8, k === 'vuln' ? .74 : k === 'malware' ? .72 : 1, op), w.x + .5 * (1 - ss((e - .2) / .9)) + .035 * sin(jk(e * 3) * 3) * (1 - op), w.y, 0, .25 * op, k === 'rogue' ? e * .35 : .6 * sin(e * .45) * op, 0, 0, ss((e - .2) / .6), mix(1.2, .45, op), 1, op); } // held, opened, read
    else if (cur === 'contain') { const k = act.star, shut = ss((e - .5) / 3.4), cage = max(.7, min(mix(1.3, .84, shut), real ? reach() : 9)), R = min(mix(1, .7, shut), cage * .83), lock = max(0, min(2.999, (e - 2.9) / .6)), dim = (floor(lock) + ss(fr(lock) / .7)) / 3 * (e > 2.9 ? 1 : 0), f = k === 'bots' ? 1.7 : k === 'flood' ? .8 : 1.1, n = floor(e * f), go = sin(PI * min(1, fr(e * f) * 1.9)) * max(0, cage * .95 - R) * (1 - ss((e - 2) / 1.8)) * ss((e - .6) / .3), a = k === 'flood' ? (n % 2 ? .75 : .25) * PI : (n * 3 % 4 + .5) * PI / 2; // the open spaces of three crossed rings lie on the diagonals: it tries one after another, each time weaker, and loses a third of its power with each clamp
      play(0, k, R, w.x + .5 * (1 - ss((e - .1) / .7)) + go * cos(a), max(deck() + R, w.y + go * sin(a) - .07 * dim), 0, k === 'ransom' ? .3 * (1 - dim) : k === 'flood' ? .1 + .45 * dim : .1, (k === 'flood' ? .25 : .5) * sin(e * .9) * (1 - dim), (k === 'ransom' ? .16 * sin(jk(e * 3) * 2.4) * (1 - dim) + .12 * dim : k === 'bots' ? .5 * dim : 0), dim, ss((e - .1) / .5), 1 + .8 * (1 - dim)); }
  };
  act.star = null; return act;
}

/* ---------- gallery: one WebGL canvas laid over a grid of cards, each card its own view of one threat ---------- */
const FIT = { malware: [1.33, -.035], ransom: [1.44, .035], bots: [1.42, -.03], vuln: [1.28, 0], access: [1.35, -.07], phish: [1.38, -.03], exfil: [1.55, 0], flood: [1.27, .08], rogue: [1.44, -.05] }; // size and lift that keep each whole cycle inside its card, from measured bounds
function gallery(grid, canvas) {
  grid.insertAdjacentHTML('beforeend', KINDS.map(k => { const d = DEF[k]; return `<div><div class="cell" role="img" aria-label="${d[0]}, animated"></div><h3>${d[0]} · ${d[1]}</h3><p>${d[2]}<br><b>Ends:</b> ${d[3]}.</p></div>`; }).join(''));
  const cells = [...grid.querySelectorAll('.cell')], N = cells.length; let gr;
  try { gr = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { cells.forEach(c => c.style.display = 'none'); return () => {}; } // no WebGL or no THREE: the words stand alone
  const gs = new THREE.Scene(), gc = new THREE.PerspectiveCamera(30, 1.25, .1, 20), gf = KINDS.map(k => { const f = make(k); gs.add(f); return f; }), clock = cells.map(() => -1); gc.position.z = 3.4;
  let seen = false, partial = false, last = 0, ran = -1e9; new IntersectionObserver(e => seen = e[e.length - 1].isIntersecting).observe(canvas);
  const draw = (t, force) => { if (!seen && !force) return; const now = performance.now(), still = force && now - ran > 250, dt = min(.1, max(0, t - last)), box = canvas.getBoundingClientRect(), pr = min(devicePixelRatio, 2); last = t; if (!force) ran = now; partial = false;
    if (gr.getPixelRatio() !== pr) gr.setPixelRatio(pr); if (canvas.width !== floor(box.width * pr) || canvas.height !== floor(box.height * pr)) gr.setSize(box.width, box.height, false);
    gr.setScissorTest(false); gr.setClearAlpha(0); gr.clear(); gr.setScissorTest(true);
    for (let i = 0; i < N; i++) { const r = cells[i].getBoundingClientRect(), x = r.left - box.left, y = box.bottom - r.bottom, mid = (r.top + r.bottom) / 2; if (!r.width) continue;
      if (r.bottom < 0 || r.top > innerHeight) { clock[i] = -1; if (!still) { partial = true; continue; } } else if (clock[i] >= 0) clock[i] += dt; else if (mid > 0 && mid < innerHeight) clock[i] = i * 1.7 % 5; // each card starts alive, once half of it is on screen
      gr.setViewport(x, y, r.width, r.height); gr.setScissor(x, y, r.width, r.height); gc.aspect = r.width / r.height; gc.updateProjectionMatrix();
      const ph = max(0, clock[i]) % 14, dim = still ? 0 : ss((ph - 9.5) / 1.5) * (1 - ss((ph - 12) / .9)); for (let j = 0; j < N; j++) gf[j].visible = j === i; gf[i].rotation.set(.16, .42 * sin(t * .5 + i) * (1 - dim), 0); gf[i].scale.setScalar(FIT[KINDS[i]][0]); gf[i].position.y = FIT[KINDS[i]][1]; gf[i].userData.tick(t, dim, false); gr.render(gs, gc); } };
  const redo = () => { if (performance.now() - ran > 250) draw(last, true); }; // paused: fill in cards that were off screen, or lost with the context
  addEventListener('scroll', () => { if (partial) redo(); }, { passive: true }); canvas.addEventListener('webglcontextrestored', redo); return draw;
}
window.Threats = { KINDS, DEF, make, troupe, gallery, FIT };
})();
