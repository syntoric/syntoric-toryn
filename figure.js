/* Toryn's body. Needs THREE r128.
   window.Guardian.make() -> { group, hands, grip, anchor, tick }.
   Order: helpers, sculpting tools, materials, head, face, torso, arms, shields, poses, movement. */
{
const { sin, cos, PI, abs, max, min, sqrt, exp, hypot, atan2, sign, floor } = Math, TAU = 2 * PI;
const mix = (a, b, k) => a + (b - a) * k, cl = x => max(0, min(1, x)), ss = (x, a = 0, b = 1) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---- Sculpting tools ----
// smooth curve through [key, value, value...] rows, flat at both ends
const curve = rows => x => { let i = 0; while (i < rows.length - 2 && x > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], p = rows[i - 1], q = rows[i + 2], h = b[0] - a[0], k = cl((x - a[0]) / h), k2 = k * k, k3 = k2 * k;
  return a.slice(1).map((v, j) => { j++; const m0 = p ? (b[j] - p[j]) / (b[0] - p[0]) : 0, m1 = q ? (q[j] - a[j]) / (q[0] - a[0]) : 0; return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * h * m0 + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * h * m1; }); };
// One mesh holds many plates. a = edge distance, material, phase, tint. b = lift direction, light in the channel.
const clay = () => ({ P: [], A: [], B: [], I: [] });
const SHELL = 0, CORE = 1, LIGHT = 2;
const grid = (c, nu, nv, at, flip, wrap) => { const s = c.P.length / 3; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) at(i, j); for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = s + j * nu + i, b = a + 1, d = a + nu, e = d + 1; flip ? c.I.push(a, d, b, b, d, e) : c.I.push(a, b, d, b, e, d); } };
const EPS = .002, frame = (f, u, v, o) => { const u0 = max(0, u - EPS), u1 = min(1, u + EPS), v0 = max(0, v - EPS), v1 = min(1, v + EPS), a = f(u0, v), b = f(u1, v), c = f(u, v0), d = f(u, v1), p = f(u, v), n = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(V3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize(); n.s = n.x * (p[0] - o[0]) + n.y * (p[1] - o[1]) + n.z * (p[2] - o[2]) < 0; if (n.s) n.negate(); return [p, n]; };
// A thick plate with a rounded edge, laid on any smooth surface f(u, v). o: centre used to tell outside from inside, h height, b edge width, k corner softness, n and m detail, rise lifts the far edge like a scale, low thins the near one
const plate = (c, f, { o = [0, 0, 0], h = .04, b = .022, t = .05, k = .16, n = 12, m = 10, tint = .5, glow = 0, ph = c.I.length % 97, lift = .012, bow = 0, rise = 0, low = 1, back = 0 } = {}) => {
  const len = (x0, y0, x1, y1) => { let s = 0, p = f(x0, y0); for (let i = 1; i <= 6; i++) { const q = f(mix(x0, x1, i / 6), mix(y0, y1, i / 6)); s += hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q; } return max(s, .02); };
  const steps = N => [[0, -1], [0, 0], [0, .16], [0, .42], [0, .72], ...Array.from({ length: N + 1 }, (_, i) => [i / N, 1]), [1, .72], [1, .42], [1, .16], [1, 0], [1, -1]], U = steps(n), W = steps(m);
  const at = (q, L) => { const e = min(.45, max(0, q[1]) * b / L), E = min(.45, b / L); return q[1] < 1 ? (q[0] ? 1 - e : e) : mix(E, 1 - E, q[0]); };
  const [, mid] = frame(f, .5, .5, o); const D = [mid.x * lift, mid.y * lift, mid.z * lift];
  grid(c, U.length, W.length, (i, j) => { const Lu = len(0, .02 + .96 * W[j][0], 1, .02 + .96 * W[j][0]), Lv = len(.02 + .96 * U[i][0], 0, .02 + .96 * U[i][0], 1), u = at(U[i], Lu), v = at(W[j], Lv), x = u * 2 - 1, y = v * 2 - 1, su = (x * sqrt(1 - k * y * y / 2) + 1) / 2, sv = (y * sqrt(1 - k * x * x / 2) + 1) / 2;
    const [p, nn] = frame(f, su, sv, o), r = min(U[i][1], W[j][1]), H = (r < 0 ? -t : h * mix(low, 1, ss(v, 0, .45)) * (1 - .55 * (1 - sqrt(1 - (1 - r) ** 2))) - (1 - r) * h * .45) + bow * (1 - x * x) * (1 - y * y) + rise * v * v * v;
    c.P.push(p[0] + nn.x * H, p[1] + nn.y * H, p[2] + nn.z * H); c.A.push(r < 0 ? -.01 : min(min(u, 1 - u) * Lu, min(v, 1 - v) * Lv), SHELL, ph, tint); c.B.push(...D, glow); }, frame(f, .5, .5, o)[1].s); if (back) grid(c, 9, 9, (i, j) => { const x = i / 4 - 1, y = j / 4 - 1, [p, nn] = frame(f, (x * sqrt(1 - k * y * y / 2) * .97 + 1) / 2, (y * sqrt(1 - k * x * x / 2) * .985 + 1) / 2, o); c.P.push(p[0] - nn.x * t, p[1] - nn.y * t, p[2] - nn.z * t); c.A.push(1, CORE, ph, .5); c.B.push(...D, .5); }, !frame(f, .5, .5, o)[1].s); // the inside, where it can be seen
  return { D, ph }; };
// The dark machined layer beneath, or any plain skin
const skin = (c, f, { o = [0, 0, 0], h = 0, n = 24, m = 16, tint = .3, mat = CORE, glow = 0, lift = 0 } = {}) => grid(c, n + 1, m + 1, (i, j) => { const [p, q] = frame(f, i / n, j / m, o); c.P.push(p[0] + q.x * h, p[1] + q.y * h, p[2] + q.z * h); c.A.push(1, mat, 0, tint); c.B.push(q.x * lift, q.y * lift, q.z * lift, glow); }, frame(f, .5, .5, o)[1].s);
// A fine channel of light along a path of [u, v] on a surface. on: the plate it is cut into, so both move as one. tint: 0 cyan, .5 blue, 1 white
const vein = (c, f, path, { o = [0, 0, 0], h = .045, w = .009, n = 20, tint = 0, glow = 1, on = { D: [0, 0, 0], ph: 0 } } = {}) => { const g = curve(path.map((p, i) => [i / (path.length - 1), ...p])), P = [], N = []; for (let i = 0; i <= n; i++) { const [u, v] = g(i / n), [p, q] = frame(f, u, v, o); P.push(V3(p[0] + q.x * h, p[1] + q.y * h, p[2] + q.z * h)); N.push(q); }
  const s = c.P.length / 3, T = V3(), L = on.D; for (let i = 0; i <= n; i++) { T.subVectors(P[min(n, i + 1)], P[max(0, i - 1)]).normalize().cross(N[i]); const W = w * 2.1 * sqrt(max(.02, 1 - (2 * i / n - 1) ** 8)); for (const e of [-1, 1]) { c.P.push(P[i].x - T.x * W * e, P[i].y - T.y * W * e, P[i].z - T.z * W * e); c.A.push(e, LIGHT, on.ph, tint); c.B.push(L[0], L[1], L[2], glow); } if (i < n) c.I.push(s + 2 * i, s + 2 * i + 2, s + 2 * i + 1, s + 2 * i + 1, s + 2 * i + 2, s + 2 * i + 3); } };
// Turned parts: rows of [radius, height, material, tint, light]
const turned = (c, rows, M = new THREE.Matrix4(), n = 32, sx = 1, sz = 1) => { const v = V3(); for (let k = 0; k < rows.length - 1; k++) { const a = rows[k], b = rows[k + 1]; grid(c, n + 1, 2, (i, j) => { const q = j ? b : a, x = i / n * TAU; v.set(q[0] * sin(x) * sx, q[1], q[0] * cos(x) * sz).applyMatrix4(M); c.P.push(v.x, v.y, v.z); c.A.push(a[2] === LIGHT ? 0 : 1, a[2] ?? CORE, k, a[3] ?? .3); c.B.push(0, 0, 0, a[4] ?? 0); }, false); } };
const fire = c => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.P, 3)); g.setAttribute('A', new THREE.Float32BufferAttribute(c.A, 4)); g.setAttribute('B', new THREE.Float32BufferAttribute(c.B, 4)); g.setIndex(c.I); g.computeVertexNormals(); return g; };

// The official Syntoric mark, 288 x 380, from brand/mark-white.svg with its points thinned (largest error 0.15 % of its height). Do not redraw.
const MARK = [136,3,148,2.6,168,4.5,193,10.7,216,20.7,237.3,35,247,43.6,256.6,54,269.2,72,276.3,87,280.2,98,283.2,110,284.2,118,283,119.3,250,119.2,249,118,244.6,101,237.5,86,227.6,72,217.4,62,205,52.9,187,43.6,173.1,39,155,35.8,136,35.6,125,36.9,109,40.9,94,47,80.1,55,67,65.6,58,75.6,49.8,87,42.6,102,40.6,108,37.3,126,36.9,136,37.7,144,42.7,162,50.8,177,63.5,191,80,203.4,94,212.5,106.9,224,116.2,237,125.5,257,132.1,263,138,265.5,143,266,149,265,156.4,261,159.1,258,162.3,252,163.3,245,162.3,239,159.3,233,156,229,110,186.4,101,176.4,93.8,164,91,154.5,89.8,146,90.1,137,92.4,126,95.5,118,100.8,110,112,99.6,122,93.8,131,90.8,141,89.3,156,90.4,168,94.5,179.6,102,186,108.3,190.2,114,195.3,124,200,136.1,205,143.8,213,151.5,236,167.9,254.5,184,263.3,195,268.5,203,275.9,220,279.6,235,280.7,245,280.5,263,278.1,278,273.4,293,267.6,306,259.4,319,252.5,328,240.7,340,228,350.1,220,355.4,203,364.3,187,370.3,169,374.4,142,376.4,117,374.4,96,369.3,81,363.5,67,356.2,49,343.4,39.6,335,30,324.5,17.7,307,10.9,293,6.8,282,2.7,262,4,261.1,9,260.9,37,261.4,39.6,272,46.9,289,58.7,306,68,315.5,79,324.3,93,332.3,111,339.2,126,342.3,136,343.4,159,342.4,175,339.2,191,333.3,208,323.2,219,314.2,230.4,301,237.5,290,244.5,272,246.4,263,247,255,245.4,237,239.6,221,231.6,209,221.8,199,192.8,178,178,163.8,171,153.2,162.5,133,158.6,128,154,124.4,149,122.5,141,122.3,134,124.5,129.2,128,126,132.2,123.4,139,123.1,144,124.6,151,129.4,159,172,198.2,186,213,190.4,220,194.4,230,196.5,243,196.4,252,195.3,258,192.1,267,187.2,276,181.3,283,174.3,289,167,293.3,158,296.7,146,298.6,136,298.4,129,297.2,115.8,292,107.2,286,102,281,96.6,274,88.4,256,82,246.4,70,235.8,46,219.4,31.5,206,20.8,192,14.5,181,9.7,170,5.8,157,3.5,143,3.2,128,4.7,113,6.6,104,11.8,88,19.7,72,29.8,57,39.7,46,49,37.2,63,26.7,73,20.6,90,12.8,105,7.9,120,4.6];

window.Guardian = { make() {
// ---- Materials ----
const U = { t: { value: 0 }, lt: { value: 0 }, hot: { value: 0 }, ok: { value: 0 }, op: { value: 0 }, wv: { value: 99 }, gs: { value: 1 }, hc: { value: V3() }, worn: { value: .6 } };
const ENV = `uniform float t,lt,hot,ok,op,wv,gs,worn;uniform vec3 hc;
const vec3 CY=vec3(.13,.83,.93),BL=vec3(.43,.53,1.),VI=vec3(.655,.545,.98);
vec3 sig(){return mix(mix(mix(CY,vec3(.8,.85,.8),min(1.,hot*2.)),vec3(1.,.6,.26),max(0.,hot*2.-1.)),vec3(.25,.95,.62),ok*.75);}
vec3 env(vec3 d){vec3 c=mix(vec3(.012,.018,.05),vec3(.11,.15,.33),smoothstep(-.5,1.,d.y));                      // a studio in code: big soft box above, cyan wall left, violet wall right
 c+=vec3(.8,.87,1.)*smoothstep(.72,.98,dot(d,normalize(vec3(-.38,.8,.5))))*1.1;c+=vec3(.55,.65,1.)*smoothstep(.09,0.,abs(d.y-.38-.2*d.x))*smoothstep(.1,.8,d.z)*.32;
 {vec2 q=vec2(d.x+.42*d.y,d.z-.1)/max(d.y,.05);c+=vec3(.8,.88,1.)*smoothstep(.62,.5,abs(q.x+.25))*smoothstep(.5,.42,abs(q.y-.55))*step(.05,d.y)*.9;c+=vec3(.6,.72,1.)*smoothstep(.1,.07,abs(q.x-.85))*smoothstep(1.1,.9,abs(q.y-.6))*step(.05,d.y)*.8;}                    // two crisp lamps that slide over the curves
 c+=CY*smoothstep(.45,.95,-d.x)*smoothstep(-.7,.4,d.y)*.75;c+=VI*smoothstep(.45,.95,d.x)*.6;return mix(c,c*.8+vec3(.3,.34,.42)*(.6+.4*d.y),lt);}`;
const bodyMat = new THREE.ShaderMaterial({ uniforms: U, extensions: { derivatives: true },
  vertexShader: `attribute vec4 A,B;uniform float t,op,wv,gs;uniform vec3 hc;varying vec3 P,N,L;varying vec4 a;varying float g,w;
void main(){vec3 p=position;L=p;vec4 q=vec4(p,1.);vec3 n=normal,d=B.xyz;
#ifdef USE_INSTANCING
 q=instanceMatrix*q;n=mat3(instanceMatrix)*n;d=vec3(0.);
#endif
 vec4 W=modelMatrix*q;float r=distance(W.xyz,hc)/gs-wv;w=exp(-r*r*14.);                                         // the ripple that leaves the heart when the state changes
 W.xyz+=mat3(modelMatrix)*d*(.5+.5*sin(t*1.25+A.z*1.7)+op*1.6+w*2.2);P=W.xyz;N=mat3(modelMatrix)*n;a=A;g=B.w;gl_Position=projectionMatrix*viewMatrix*W;}`,
  fragmentShader: ENV + `varying vec3 P,N,L;varying vec4 a;varying float g,w;
void main(){vec3 n=normalize(N),v=normalize(cameraPosition-P),r=reflect(-v,n),K=normalize(vec3(-.4,.82,.55)),c;float nv=clamp(dot(n,v),0.,1.),f=pow(1.-nv,3.),aw=fwidth(a.x)+.0004,h=(P.y-hc.y)/gs;
 vec3 edge=mix(VI,mix(BL,CY*1.05,smoothstep(.0,1.9,h)),smoothstep(-1.1,.2,h));float run=pow(.5+.5*sin(L.y*4.3+L.x*2.1+a.z*.9-t*1.15),5.);
 if(a.y>1.5){float x=abs(a.x),ln=smoothstep(.5,.5-aw*1.2,x);vec3 s=a.w>.9?vec3(1.):a.w>.4?mix(BL,sig(),max(hot,ok)*.6):sig();                     // light in a channel
  c=mix(vec3(.01,.015,.04),mix(s,vec3(1.),.18)*(.62+.9*run+1.3*w)*g,ln);if(a.w>.9)c=vec3(1.25)*g;c=mix(c,min(c,vec3(1.)),lt);gl_FragColor=vec4(c,1.);return;}
 float m=step(.5,a.y);vec3 b=mix(mix(vec3(.02,.027,.05),vec3(.15,.195,.42),a.w),vec3(.014,.02,.05)+a.w*vec3(.036,.047,.095),m);
 float kd=max(dot(n,K),0.),wr=max(dot(n,K)*.6+.4,0.);
 c=b*(.28+1.1*wr*wr+lt*.6)*mix(1.,smoothstep(-1.5,.1,h)*.55+.45,1.-lt)+b*kd*.45;
 float ring=m*smoothstep(.35,.1,abs(fract(L.y*62.)-.5))*smoothstep(.5,.2,fwidth(L.y*62.))*step(a.w,.6);c*=1.-.45*ring;                 // the inner layer is turned metal
 c+=env(r)*(.1+.13*(1.-m)*a.w+.62*f)*(1.-.35*m);
 vec3 d1=hc+vec3(-.75,1.25,.75)*gs-P,d2=hc+vec3(.8,.35,.8)*gs-P;c+=worn*(CY*max(dot(n,normalize(d1)),0.)*.05/(.12+dot(d1,d1)/(gs*gs))+VI*max(dot(n,normalize(d2)),0.)*.06/(.12+dot(d2,d2)/(gs*gs)));      // soft light from the rings around it
 c*=mix(1.,smoothstep(-.0101,.001,a.x)*.85+.15,1.-m);                                                                     // gaps between plates fall dark
 c+=edge*pow(1.-nv,4.5)*(.85-.35*lt)*smoothstep(-.6,.5,n.y+.35*abs(n.x));                                                 // crisp rim light
 c+=edge*pow(1.-nv,2.2)*(.42+.25*step(60.,a.z))*max(smoothstep(.1,-.7,h),step(60.,a.z))*(1.-lt*.7)*(1.-.4*m);                                    // hands and lower body keep their outline in the dark
 if(m<.5){float ed=smoothstep(.0,.004,a.x)*smoothstep(.017+aw,.006,a.x);c+=edge*ed*(.2+.75*max(n.y,0.)+.9*w)*(1.-.5*lt);     // the drawn outline, now a lit bevel
  c*=1.-.4*smoothstep(.0022+aw,.0012,abs(a.x-.03))*step(g,.001)*smoothstep(.02,.004,aw);float x=abs(a.x-.042),ln=smoothstep(.0036+aw,.0036-aw*.2,x)*step(.001,g);c*=1.-.5*smoothstep(.012,.005,x)*step(.001,g);c=mix(c,sig()*(.42+1.05*run+1.2*w)*g,ln*min(1.,g*1.6));}
 else c+=(BL*.04+sig()*(.5*w+g*(.1+.3*run+.4*ring*(.4+run))))*(1.-lt*.5)*smoothstep(.1,.8,nv);
 gl_FragColor=vec4(c,1.);}` });
const add = (parent, c) => { const m = new THREE.Mesh(fire(c), bodyMat); parent.add(m); return m; };

const group = new THREE.Group(), body = new THREE.Group(); group.add(body);

// ---- Head. Every point is an angle round the face (0 = top, clockwise) and a step from the face edge to the back. ----
const HC = .86, polar = pts => { const f = curve(pts.map(([x, y]) => [atan2(x, y - HC), hypot(x, y - HC)])); return a => f(abs(atan2(sin(a), cos(a))))[0]; };
const headR = polar([[0, 1.64], [.3, 1.57], [.55, 1.34], [.675, 1.02], [.665, .74], [.56, .46], [.375, .225], [.175, .09], [0, .04]]);
const faceR = polar([[0, 1.288], [.18, 1.3], [.36, 1.255], [.48, 1.115], [.52, .9], [.48, .65], [.345, .415], [.155, .262], [0, .212]]);
const surf = (a, s, back) => { const R = headR(a), r = R * s, z = (back ? -.6 : .56) * (max(0, 1 - s ** 2.3)) ** (1 / 2.3), low = ss(-cos(a) * s, .2, 1); return [r * sin(a), HC + r * cos(a), z + .1 * low * (1 - .4 * s) - .05 * ss(cos(a) * s, .3, 1)]; };
const shell = (a, k) => { const th0 = Math.asin(faceR(a) / headR(a)), th = mix(th0, PI, k); return surf(a, sin(th), th > PI / 2); };
const HO = [0, HC, 0], head = new THREE.Group(); head.position.set(0, .12, -.04); body.add(head); const skull = new THREE.Group(); skull.position.set(0, -.12, .04); head.add(skull);
{ const c = clay(), pt = (a0, a1, k0, k1, o = {}) => { const F = typeof a0 === 'function' ? a0 : () => a0, G = typeof a1 === 'function' ? a1 : () => a1; const f = (u, v) => { const k = mix(k0, k1, v); return shell(mix(F(k), G(k), u), k); }; return plate(c, f, { o: HO, ...o }); };
  skin(c, (u, v) => shell(u * TAU, .001 + .46 * v), { o: HO, h: -.004, n: 56, m: 8, tint: .2 }); skin(c, (u, v) => { const p = shell(u * TAU, .42 + .578 * v), k = 1 + .015 * ss(v, 0, .3); return [p[0] * k, HC + (p[1] - HC) * k, p[2] * k]; }, { o: HO, n: 56, m: 16, tint: .3, glow: 1, lift: .03 });
  // brow: one centre plate and wings either side. Behind them the crown is open: separate plates float over a lit core and spread a little when it is alert
  pt(k => -.46 + .1 * k, k => .46 - .1 * k, .03, .43, { h: .046, tint: .8, n: 14, ph: 1, rise: .05, t: .11, low: .4 }); const petal = { h: .034, t: .16, rise: .06, lift: .034, k: .2, b: .018, m: 8, n: 8 }; pt(k => -.34 + .2 * k, k => .34 - .2 * k, .5, .9, { ...petal, tint: .62, ph: 2 });
  for (const s of [-1, 1]) { const q = (a0, a1, k0, k1, o) => pt(s > 0 ? a0 : k => -(typeof a1 === 'function' ? a1(k) : a1), s > 0 ? a1 : k => -(typeof a0 === 'function' ? a0(k) : a0), k0, k1, o);
    q(k => .492 - .1 * k, k => 1.36 + .1 * k, .03, .47, { h: .04, tint: .6, n: 14, ph: 3, rise: .042, t: .1, low: .4 }); q(k => .44 - .2 * k, k => .9 - .06 * k, .52, .87, { ...petal, tint: .46, ph: 4 }); q(k => 1.0 - .06 * k, 1.5, .52, .84, { ...petal, tint: .34, ph: 12 });
    const jaw = q(k => 1.395 + .1 * k, 2.6, .03, .41, { h: .036, tint: .46, n: 16, ph: 5, rise: .03, t: .08, low: .4 }); q(1.6, 2.36, .47, .85, { ...petal, tint: .26, n: 10, ph: 6 });
    vein(c, (u, v) => shell(s * mix(1.7, 2.7, u), v), [[0, .2], [.42, .205], [.8, .16]], { o: HO, h: .04, w: .0105, tint: .5, on: jaw }); }
  pt(2.632, TAU - 2.632, .03, .5, { h: .034, tint: .4, ph: 9, n: 12, m: 8, low: .4 }); pt(2.47, TAU - 2.47, .56, .86, { ...petal, tint: .22, ph: 10, n: 12 });
  // the soft frame of the face: a rounded lip, then a fine line of light
  const lip = (u, v) => { const a = PI + u * TAU, q = shell(a, .035 - .05 * v); return [q[0], q[1], q[2] + .034 * sin(v * PI) - .05 * v * v]; }; skin(c, lip, { o: HO, n: 84, m: 7, tint: 1 });
  vein(c, lip, [[0, .56], [.25, .56], [.5, .56], [.75, .56], [1, .56]], { o: HO, h: .003, w: .0058, n: 100, glow: .85 });
  // forehead light, and a small boss where the back plates meet
  const seat = (p, n) => new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n), V3(1, 1, 1)), F = frame((u, v) => shell(mix(-.5, .5, u), v), .5, .19, HO), Q = V3(...F[0]).addScaledVector(F[1], .047);
  turned(c, [[.072, -.02, CORE, .9], [.066, .012, CORE, 1], [.055, .016, LIGHT, 0, 1.1], [.045, .016, CORE, 0], [.036, .004, CORE, 0], [.03, .004, LIGHT, 1, 1], [.022, .014, LIGHT, 1, 1], [0, .018]], seat(Q.toArray(), F[1]), 28);
  const hub = c.B.length; turned(c, [[.13, -.06, CORE, .8], [.115, .03, CORE, .9], [.09, .036, LIGHT, .5, .8], [.078, .036, CORE, .2], [0, .05]], seat([0, HC, -.615], V3(0, 0, -1)), 28); for (let i = hub; i < c.B.length; i += 4) c.B[i + 2] = -.03; // the hub rides on the inner shell
  add(skull, c); }
// Ear pieces: small layered leaves on a hinge
const ears = [-1, 1].map(s => { const e = new THREE.Group(), c = clay(), f = (u, v) => { const y = mix(-.27, .3, v), w = mix(.105, .075, v) * (1 - .25 * abs(2 * v - 1)); return [.028 * cos((u - .5) * 2.4) - .02 * (2 * v - 1) ** 2, y, (u - .5) * 2 * w - .07 * v * v]; };
  plate(c, f, { o: [-1, 0, 0], h: .045, t: .06, k: .34, tint: .5, n: 6, m: 10, ph: 11, lift: 0 }); const leafE = plate(c, (u, v) => { const p = f(u, .14 + .62 * v); p[2] = p[2] * .62 - .01; p[0] += .03; return p; }, { o: [-1, 0, 0], h: .035, t: .03, k: .3, tint: .85, n: 6, m: 8, ph: 12, lift: .008 });
  vein(c, f, [[.5, .27], [.5, .45], [.5, .64]], { o: [-1, 0, 0], h: .072, w: .011, glow: 1.25, on: leafE });
  turned(c, [[.05, -.13, CORE, .6], [.07, -.02, CORE, .8], [.07, .02]], new THREE.Matrix4().makeRotationZ(-PI / 2), 18);
  const m = add(e, c); m.scale.x = s; e.position.set(s * .705, .85, -.02); skull.add(e); return e; });

// ---- The face: dark glass with real depth behind it. Eyes, lids and mouth are drawn on layers at different depths, so they shift as the head turns. ----
const v2 = () => new THREE.Vector2(), FU = { ...U, la: { value: [v2(), v2()] }, lb: { value: [v2(), v2()] }, lc: { value: [v2(), v2()] }, pu: { value: [new THREE.Vector4(), new THREE.Vector4()] }, lo: { value: [V3(), V3()] }, qb: { value: [v2(), v2()] }, qc: { value: [v2(), v2()] }, lw: { value: .03 }, eg: { value: 1 }, mo: { value: new THREE.Vector4() }, mx: { value: new THREE.Vector2() }, think: { value: 0 } };
{ const P = [], S = [], I = [], n = 72, m = 14; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = j / m, p = surf(a, faceR(a) / headR(a) * .965 * s, false); P.push(p[0], p[1], p[2] - .03); S.push(s); if (j < m && i < n) { const x = j * (n + 1) + i; I.push(x, x + 1, x + n + 1, x + 1, x + n + 2, x + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals();
  // the centre is one point seen by many triangles: give it one normal
  const N = g.attributes.normal; for (let i = 0; i <= n; i++) N.setXYZ(i, 0, 0, 1); for (let j = 1; j <= m; j++) { const a = j * (n + 1), b = a + n, x = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, x.x, x.y, x.z); N.setXYZ(b, x.x, x.y, x.z); }
  skull.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: FU, side: THREE.DoubleSide, extensions: { derivatives: true },
    vertexShader: `attribute float s;varying vec3 p,n,V,Nw;varying float r;void main(){p=position;n=normal;r=s;vec4 w=modelMatrix*vec4(p,1.);V=(w.xyz-cameraPosition)*mat3(modelMatrix);Nw=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: ENV + `uniform vec2 la[2],lb[2],lc[2],qb[2],qc[2],mx;uniform vec4 pu[2],mo;uniform vec3 lo[2];uniform float lw,eg,think;varying vec3 p,n,V,Nw;varying float r;
vec3 bez(vec2 q,vec2 A,vec2 B,vec2 C){vec2 a=B-A,b=A-2.*B+C,c=a*2.,d=A-q;float kk=1./max(dot(b,b),1e-6),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a),P=ky-kx*kx,Q=kx*(2.*kx*kx-3.*ky)+kz,h=Q*Q+4.*P*P*P,T;    // distance to a curve, where along it, which side
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-Q)/2.,u=sign(x)*pow(abs(x),vec2(1./3.));T=clamp(u.x+u.y-kx,0.,1.);}
 else{float z=sqrt(-P),v=acos(Q/(P*z*2.))/3.,m=cos(v),k=sin(v)*1.732050808;vec2 u=clamp(vec2(m+m,-k-m)*z-kx,0.,1.);vec2 e=d+(c+b*u.x)*u.x,g=d+(c+b*u.y)*u.y;T=dot(e,e)<dot(g,g)?u.x:u.y;}
 vec2 e=d+(c+b*T)*T,g=c+2.*b*T;return vec3(length(e),T,g.x*e.y-g.y*e.x);}
float hx(vec2 q){q*=vec2(1.1547,1.);q.y+=mod(floor(q.x),2.)*.5;q=abs(fract(q)-.5);return abs(max(q.x*1.5+q.y,q.y*2.)-1.);}
void main(){vec3 d=refract(normalize(V),normalize(n),.72);vec2 k=d.xy/max(-d.z,.35);vec2 q0=p.xy+k*.028,q1=p.xy+k*.052,q2=p.xy+k*.1,q3=p.xy+k*.2;                    // four depths: lids, pupils, their light, the far wall
 float ed=smoothstep(1.,.72,r),px=fwidth(p.x)+fwidth(p.y);vec3 s=mix(mix(CY,vec3(.3,.8,1.),hot*.4),vec3(.25,.95,.62),ok*.55),c=mix(vec3(.006,.011,.035),vec3(.03,.062,.15),exp(-dot(q3-vec2(0.,.82),q3-vec2(0.,.82))*5.));
 float hl=smoothstep(.12+px*14.,.0,hx(q3*15.))*smoothstep(.12,.03,px*4.),wa=pow(.5+.5*sin(length(q3-vec2(0.,.7))*13.-t*.9),6.);c+=mix(BL,s,.5)*hl*(.007+.055*wa+.09*think*(.3+.7*wa))*ed;                               // a fine lattice on the far wall
 c+=s*exp(-pow(abs(length(q2-vec2(0.,1.75))-1.12-.02*sin(t*.4)),2.)*900.)*.03*ed;
 vec3 li=vec3(0.);float cov=0.;
 for(int i=0;i<2;i++){vec2 e=pu[i].xy,g=q2-e;g.y*=1.15;float open=pu[i].w;li+=s*(exp(-dot(g,g)*30.)*.3+exp(-dot(g,g)*170.)*.3)*eg*(.35+.65*open);                 // light the eye throws on what is behind it
  vec3 l=bez(q0,la[i],lb[i],lc[i]);float side=i==0?1.:-1.,below=smoothstep(-.0016,.0016,l.z*side);
  vec2 u=q1-e;u.y/=mix(.2,1.,open);open=smoothstep(.13,.17,open);float R=pu[i].z,D=length(vec2(u.x,u.y)),lowr=smoothstep(-px,px,q1.y-(lo[i].x+lo[i].y-lo[i].z*(q1.x-e.x)*(q1.x-e.x))),see=mix(1.,below,smoothstep(.2,.02,l.x))*lowr;
  vec2 u2=q2-e;float D2=length(u2),an=atan(u2.y,u2.x),ir=smoothstep(R*1.95,R*1.75,D2)*smoothstep(R*1.1,R*1.4,D2),fi=.55+.45*sin(an*28.+sin(an*5.+t*.3)*2.);li+=s*ir*(.02+.075*fi*smoothstep(.02,.006,px*2.))*see*open*eg;         // iris: fine rays, one layer deeper
  li+=mix(s,vec3(1.),.35)*smoothstep(px,0.,abs(D2-R*1.95)-.001)*.05*see*open*eg;
  float pp=smoothstep(R+px*.7,R-px*.7,D)*see*open;li+=mix(vec3(1.),s,smoothstep(.45,1.,D/R)*.28)*pp*1.3*eg;cov=max(cov,pp);li+=mix(s,vec3(1.),.4)*exp(-max(D-R,0.)*55.)*.38*see*open*eg*(1.-pp);
  float w=lw*mix(1.,.62,smoothstep(.45,1.,l.y))*mix(.86,1.,smoothstep(0.,.25,l.y)),b=l.x/w,on=smoothstep(w+px*.7,w-px*.7,l.x);vec3 tl=bez(q0,la[i],qb[i],qc[i]);float tw=lw*mix(.86,.3,tl.y),ton=smoothstep(tw+px*.7,tw-px*.7,tl.x);if(ton>on||tl.x-tw<l.x-w){on=max(on,ton);l.x=tl.x;w=tw;l.y=0.;b=l.x/w;}float dome=sqrt(max(0.,1.-b*b));vec3 lc0=mix(mix(vec3(1.),vec3(.65,.95,1.),.3),mix(s,vec3(.6,.95,1.),.25),smoothstep(.1,.95,l.y));
  c*=1.-.6*exp(-max(bez(q1+vec2(0.,.02),la[i],lb[i],lc[i]).x-w,0.)*60.)*(1.-on);li=mix(li,lc0*(.72+.5*dome)*eg,on);li+=s*exp(-max(l.x-w,0.)*30.)*.26*eg*(1.-on);}                                                     // the lid: a soft rounded bar of light with its own shadow
 {vec2 M=mo.xy,h=vec2(mo.z,0.);float cu=mo.w,op=mx.x;vec3 l=bez(q0,M-h+vec2(0.,cu*.5),M-vec2(0.,cu),M+h+vec2(0.,cu*.5+mx.y));float tp=1.-pow(abs(l.y*2.-1.),2.5),w=.0078+op*.034*tp,on=smoothstep(w+px*.7,w-px*.7,l.x),rim=smoothstep(w-.008-px,w-.004,l.x);
  vec3 mc=mix(mix(BL,s,.45),vec3(1.),.35);li=mix(li,mc*mix(.95,mix(.55,1.,rim),smoothstep(.12,.4,op))*(.9+.2*eg),on);li+=mc*exp(-max(l.x-w,0.)*48.)*.16*(1.-on);}
 c+=li;vec3 N=normalize(Nw),v=normalize(-V);v=normalize(cameraPosition-vec3(0.));float nv=clamp(dot(normalize(n),normalize(-V)),0.,1.),f=pow(1.-nv,3.);                                                    // the glass itself: restrained reflections, a soft window top left
 vec2 g=p.xy-vec2(-.02,1.3);float win=smoothstep(.02,-.02,p.y-1.24+.5*pow(p.x+.05,2.))*smoothstep(-.03,.05,p.y-(.98+.42*p.x+.35*p.x*p.x))*smoothstep(.3,.02,p.x);
 c+=vec3(.55,.68,1.)*win*.06*(.5+.5*smoothstep(.95,1.25,p.y));vec3 rw=reflect(normalize(V),normalize(n));c+=env(rw)*(.035+.5*f);c+=mix(BL,s,.6)*pow(r,9.)*.3;c*=mix(1.,.7,smoothstep(.93,1.,r));
 gl_FragColor=vec4(mix(c,min(c,vec3(1.)),lt),1.);}` }))); }

// ---- Torso: a tapering form that hangs in the air. Angle 0 = front, height by profile. ----
const prof = curve([[0, .2, -.13], [.1, .4, -.165], [.2, .65, -.235], [.3, .795, -.42], [.4, .75, -.68], [.52, .585, -.98], [.64, .43, -1.25], [.76, .305, -1.52], [.88, .2, -1.79], [1, .12, -2.06]]);
const TO = [0, -.8, 0], tors = (a, p) => { const [w, y] = prof(p), e = 2.35, S = sin(a), C = cos(a), k = (abs(S) ** e + abs(C) ** e) ** (-1 / e), dz = .46 + .06 * ss(p, .15, .4) + .16 * ss(p, .55, .9); return [w * S * k, y, w * C * k * dz + .035 * ss(p, .5, 1) * ss(C)]; };
const chest = new THREE.Group(); body.add(chest);
const brandU = { ...U, br: { value: .6 } }, silkU = { ...U, vo: { value: 0 }, sg: { value: 1 } };
{ const c = clay(), pl = (a0, a1, p0, p1, o) => { const F = typeof a0 === 'function' ? a0 : () => a0, G = typeof a1 === 'function' ? a1 : () => a1, H = typeof p0 === 'function' ? p0 : () => p0, J = typeof p1 === 'function' ? p1 : () => p1; return [-1, 1].map(s => plate(c, (u, v) => { const x = mix(F(v), G(v), u), p = mix(H(u), J(u), v); return tors(s * x, p); }, { o: TO, ...o })); };
  // the body wraps like a coat, not in rings: one long panel closes over the other along a slow curve, with blades of dark metal at the sides and light between
  const lean = (a, k = .045) => k * sin(a), band = (a0, a1, p0, p1, o, k) => { const f = (u, v) => { const a = mix(a0, a1, u); return tors(a, mix(p0, p1, v) + lean(a, k)); }; return plate(c, f, { o: TO, ...o }); };
  skin(c, (u, v) => tors(u * TAU, .001 + .52 * v), { o: TO, h: -.035, n: 48, m: 18, tint: .2 }); skin(c, (u, v) => { const p = tors(u * TAU, .5 + .34 * v), k = .84 * sqrt(max(0, 1 - ss(v, .55, 1) ** 2)); return [p[0] * k, p[1], p[2] * k]; }, { o: TO, n: 40, m: 22, tint: .25, glow: .8 });
  for (const b of [0, PI]) band(b - 1.5, b + 1.5, .012, .078, { h: .02, tint: .45, ph: 20, n: 18, m: 5, k: .06, b: .012, t: .05, lift: .008, glow: b ? 0 : .5 }, 0);                    // an inner collar that carries the neck
  pl(.03, 1.5, u => .095 + .01 * u, u => .245 + .07 * u * u, { h: .044, tint: .8, ph: 21, n: 16, m: 7, lift: .016, k: .1, b: .018 });                               // collar plates
  plate(c, (u, v) => { const a = mix(-1.02, 1.02, u) * (1 - .06 * v); return tors(a, mix(.268 + .05 * (2 * u - 1) ** 2, .485 + .05 * cos(a * 1.5) + lean(a, .012), v)); }, { o: TO, h: .04, tint: .34, ph: 22, n: 26, m: 14, glow: .55, k: .08, lift: 0, rise: .022, t: .09, b: .018 }); // the chest: one plate, the mark is set into it
  for (const s of [-1, 1]) band(s * 1.03, s * 1.62, .335, .455, { h: .03, tint: .12, ph: 24, m: 9, n: 7, k: .12, b: .016, rise: .015 }, .0);                              // flanks, dark
  const top = a => .505 + .05 * cos(a * 1.5) + lean(a, .012), fold = v => mix(.62, -.16, ss(v, -.12, 1.05)), long = (F, G, end, o) => plate(c, (u, v) => { const a = mix(F(v), G(v), u); return tors(a, mix(top(a), end(u), v)); }, { o: TO, k: .06, b: .014, n: 14, m: 20, ...o });
  // the coat ends in separate tails, each with its own length
  const wrapL = long(v => -1.2 - .1 * ss(v, .45, 1), v => mix(fold(v) + .1, -.72, ss(v, .5, 1)), u => .865 + .02 * u, { h: .02, tint: .18, ph: 31, t: .02, lift: 0, k: .12, back: 1 }), wrapR = long(v => mix(fold(v), -.5, ss(v, .6, 1)), v => mix(1.2, .75, ss(v, .35, 1)), u => .985 - .045 * u, { h: .036, tint: .36, ph: 32, t: .02, lift: .016, glow: .8, k: .3, back: 1 });
  for (const s of [-1, 1]) { plate(c, (u, v) => tors(s * mix(1.27 - .1 * v, 1.95 - .12 * v, u), mix(.485, (s > 0 ? .745 : .8) - .03 * u, v)), { o: TO, h: .034, tint: .1, ph: 34, n: 7, m: 16, k: .1, b: .014, lift: .02 });                                                    // side blades
    for (const d of [0, .12]) vein(c, tors, [[s * (.98 - d), .6 + d * .1], [s * (.86 - d), .645 + d * .1], [s * (.76 - d), .7 + d * .05]], { o: TO, h: s > 0 ? .046 : .025, w: .0062, glow: .95, on: s > 0 ? wrapR : wrapL }); }    // the paired rib lights of the drawing
  long(v => PI - 1.13 + .75 * ss(v, .4, 1), v => PI + 1.13 + .12 * ss(v, .4, 1), u => .93 + .02 * u, { h: .026, tint: .22, ph: 35, t: .02, n: 18, m: 16, k: .12, lift: .014, back: 1 });
  // the back: collar, side plates, and one wide plate that carries the mark
  pl(1.54, 3.12, .1, .3, { h: .042, tint: .5, ph: 26, n: 14, m: 8, k: .1, b: .018 }); band(1.68, TAU - 1.68, .33, .505, { h: .036, tint: .26, ph: 27, n: 28, m: 14, k: .1, t: .08, b: .018 }, 0);
  // neck: stacked turned rings with thin light between
  const nk = []; for (let i = 0; i < 6; i++) { const y = -.2 + i * .07, r = .235 - .012 * i; nk.push([r - .03, y, CORE, .1], [r, y + .012, CORE, 1], [r, y + .044, CORE, .5], [r - .03, y + .054, LIGHT, .5, i % 2 ? .3 : .6]); } nk.push([.12, .24]); turned(c, nk, undefined, 36, 1, .9);
  add(chest, c);
  // the voice: a small strip of bars set flush in the ribs, well below the mark
  const at = (x, y) => { let p0 = 0, p1 = 1, a0 = -1.4, a1 = 1.4; for (let i = 0; i < 26; i++) { const p = (p0 + p1) / 2; prof(p)[1] > y ? p0 = p : p1 = p; } for (let i = 0; i < 26; i++) { const a = (a0 + a1) / 2; tors(a, p0)[0] < x ? a0 = a : a1 = a; } return tors(a0, p0); };
  const A = [-.27, -1.19], B = [.02, -1.235], LN = hypot(B[0] - A[0], B[1] - A[1]), T = [(B[0] - A[0]) / LN, (B[1] - A[1]) / LN], HH = .062, P = [], X = [], I = [], n = 36, m = 8; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, w = (j / m * 2 - 1) * HH, q = frame((a, b) => at(A[0] + (B[0] - A[0]) * a - T[1] * (b - .5) * .2, A[1] + (B[1] - A[1]) * a + T[0] * (b - .5) * .2), u, .5 + w / .2, TO); P.push(q[0][0] + q[1].x * .025, q[0][1] + q[1].y * .025, q[0][2] + q[1].z * .025); X.push(u * LN, w); if (i < n && j < m) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(X, 2)); g.setIndex(I);
  const vm = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: silkU, transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true }, vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: ENV + `uniform float vo,sg;varying vec2 u;float cap(vec2 q,float h){q.y=max(abs(q.y)-h,0.);return length(q);}
void main(){const float N=9.;float L=${LN.toFixed(4)},x=u.x/L*N,i=floor(x),k=(i+.5)/N;vec2 q=vec2((fract(x)-.5)*L/N,u.y);float px=length(fwidth(u))*.75,z=i/8.;
 float top=.012+.03*pow(sin(3.1416*(.12+.8*z)),1.4)*(.72+.28*sin(i*2.4+.6)),wave=.5+.5*sin(t*1.5-i*.8),say=.5+.5*sin(t*9.-i*1.7)*sin(t*5.3+i*2.3);                                      // each bar has its own reach; calm is a slow wave, speech is quick
 float h=top*clamp(mix(.38+.34*wave,.2+.8*say,smoothstep(.15,.75,vo))+.25*ok+.12*hot*sin(t*6.+i),.12,1.),W=.0052,slot=cap(q,top),d=cap(q,h);
 float al=smoothstep(W+.004+px,W+.004-px,slot),on=smoothstep(W+px*.6,W-px*.6,d);vec3 s=mix(mix(CY,mix(BL,VI,smoothstep(.55,1.,k)),smoothstep(.15,.7,k)),sig(),max(smoothstep(.3,.8,hot),ok*.85));
 vec3 c=mix(vec3(.006,.01,.024),s*.16,smoothstep(W+.001,W-.002,slot));c+=s*.5*smoothstep(.004+px,.0,abs(slot-W-.003))*(.5+.5*step(0.,-q.x));                                                  // the slot, with a lit lip
 c=mix(c,mix(s*1.15,vec3(1.),.3*smoothstep(W*.7,.0,abs(q.x))+.04)*(1.15+.6*vo)*sg,on);float gl=exp(-max(d-W,0.)*110.)*(.3+.35*vo)*(1.-al)*(1.-lt);c+=s*gl;gl_FragColor=vec4(mix(c,min(c,vec3(1.)),lt),max(al,gl*.8));}` })); vm.renderOrder = 1; chest.add(vm);

  // the mark: a dark pocket cut in the plate, a wall, a fine chamfer and a face of light. Every point keeps its true x and y and only takes the depth of the plate, so from the front it is exact
  const Pm = [], Km = [], Im = [], seatOn = (x, y, H, back) => { let X = x, Y = y, q; for (let i = 0; i < 5; i++) { let p0 = 0, p1 = 1, a0 = -1.4, a1 = 1.4; for (let j = 0; j < 24; j++) { const p = (p0 + p1) / 2; prof(p)[1] > Y ? p0 = p : p1 = p; } for (let j = 0; j < 24; j++) { const a = (a0 + a1) / 2; tors(a, p0)[0] < X ? a0 = a : a1 = a; }
      const [P, n] = frame((u, v) => tors((back ? PI : 0) + (back ? -1 : 1) * (a0 + u - .5), p0 + v - .5), .5, .5, TO), h = H + (back ? .049 : .04 + .022 * cl((p0 - .268) / .267) ** 3); q = [P[0] + n.x * h, P[1] + n.y * h, P[2] + n.z * h]; X += x - q[0]; Y += y - q[1]; } return [x, y, q[2]]; };
  const inlay = (cx, cy, size, back) => { const m = back ? -1 : 1, S = []; for (let i = 0; i < MARK.length; i += 2) S.push(new THREE.Vector2((MARK[i] - 144) / 380 * size, (190 - MARK[i + 1]) / 380 * size)); if (THREE.ShapeUtils.area(S) < 0) S.reverse(); const N = S.length, out = S.map((p, i) => { const a = S[(i + N - 1) % N], b = S[(i + 1) % N]; return new THREE.Vector2(b.y - a.y, a.x - b.x).normalize(); });
    const ring = (d, H, k) => { const s = Pm.length / 3; S.forEach((p, i) => { const o = out[i]; Pm.push(...seatOn(cx + m * (p.x + o.x * d), cy + p.y + o.y * d, H, back)); Km.push(k); }); return s; }, tri = (a, b, c) => Im.push(a, b, c), T = THREE.ShapeUtils.triangulateShape(S, []);
    const fill = s => T.forEach(([a, b, c]) => tri(s + a, s + b, s + c)), wall = (a, b) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(a + i, a + j, b + i); tri(a + j, b + j, b + i); } }, z = size / .4;
    wall(ring(.0105 * z, .003, 0), ring(0, .003, .45)); wall(ring(0, .003, 1), ring(0, .009, 1)); wall(ring(0, .009, 2), ring(-.0035 * z, .0125, 2)); fill(ring(-.0035 * z, .0125, 3)); };
  inlay(0, -.67, .43, false); inlay(0, -.705, .36, true);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(Pm, 3)); mg.setAttribute('k', new THREE.Float32BufferAttribute(Km, 1)); mg.setIndex(Im);
  chest.add(new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: brandU, extensions: { derivatives: true }, vertexShader: 'attribute float k;varying float m;varying vec3 P;void main(){m=k;vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: ENV + `uniform float br;varying float m;varying vec3 P;void main(){float w=exp(-pow(distance(P,hc)/gs-wv,2.)*14.);vec3 n=normalize(cross(dFdx(P),dFdy(P))),v=normalize(cameraPosition-P);if(dot(n,v)<0.)n=-n;
 if(m<.5){float k=m/.45;gl_FragColor=vec4(vec3(.005,.008,.02)+CY*(.03+k*k*.75)*(.25+.75*br),1.);return;}vec3 c=m<1.5?CY*(.45+.75*br):m<2.5?mix(CY,vec3(1.),.6)*(.7+.6*br):vec3(1.)*(.84+.5*br)+env(reflect(-v,n))*.03;c*=1.+.5*w;gl_FragColor=vec4(mix(c,min(c,vec3(1.)),lt),1.);}` }))); }

// ---- Arms. Three floating parts each: shoulder, forearm, hand. Built for the right of the screen, mirrored for the left. ----
const round = (rows, bx = 0) => { const g = curve(rows.map((r, i) => [i / (rows.length - 1), ...r])), y0 = rows[0][1], y1 = rows[rows.length - 1][1]; return (a, v) => { const [r, y, d = 1] = g(v), q = (y - y0) / (y1 - y0); return [r * cos(a) + bx * sin(PI * q), y, r * sin(a) * d]; }; }; // angle 0 = outward, + = front
const shoulderF = round([[.02, .16, 1], [.1, .14, 1.05], [.158, .06, 1.1], [.172, -.07, 1.1], [.152, -.24, 1.05], [.115, -.4, 1], [.075, -.53, 1]], .075), foreF = round([[.05, .0, .9], [.118, -.035, .9], [.138, -.13, .85], [.118, -.27, .82], [.088, -.4, .8], [.06, -.47, .8]], .012);
const shoulderG = (() => { const c = clay(), O = [.04, -.15, 0], p = (a0, a1, v0, v1, o) => plate(c, (u, v) => shoulderF(mix(a0, a1, u), mix(v0, v1, v)), { o: O, ...o });
  skin(c, (u, v) => shoulderF(u * TAU, .001 + .998 * v), { o: O, h: -.035, n: 28, m: 18, tint: .2 });
  const top = p(-1.75, 1.75, .12, .56, { h: .04, tint: .66, n: 18, m: 9, ph: 41, k: .3, lift: .014 }); p(-1.45, 1.45, .5, .78, { h: .024, tint: .42, n: 14, m: 6, ph: 42, k: .24, lift: .01 }); p(-1.2, 1.2, .74, .96, { h: .014, tint: .28, n: 12, m: 6, ph: 43, k: .2, lift: .008 }); p(1.95, 4.33, .2, .66, { h: .022, tint: .25, n: 12, m: 8, ph: 44, k: .2 });
  vein(c, (u, v) => shoulderF(u, v), [[1.25, .2], [1.05, .32], [.85, .5]], { o: O, h: .043, w: .012, glow: 1.15, on: top }); return fire(c); })();
const foreG = (() => { const c = clay(), O = [0, -.2, 0], p = (a0, a1, v0, v1, o) => plate(c, (u, v) => foreF(mix(a0, a1, u), mix(v0, v1, v)), { o: O, ...o });
  skin(c, (u, v) => foreF(u * TAU, .001 + .998 * v), { o: O, h: -.02, n: 24, m: 16, tint: .25 });
  const top = p(-1.2, 1.35, .16, .7, { h: .03, tint: .56, n: 14, m: 10, ph: 51, k: .26 }); p(-1.0, 1.1, .67, .93, { h: .016, tint: .36, n: 10, m: 6, ph: 52, k: .2 }); p(1.6, 4.85, .2, .86, { h: .02, tint: .24, n: 14, m: 10, ph: 53, k: .2 });
  vein(c, (u, v) => foreF(u, v), [[.85, .26], [.75, .42], [.7, .62]], { o: O, h: .034, w: .0085, tint: .5, glow: 1.1, on: top }); return fire(c); })();
// palm faces +z, fingers point +y, thumb toward -x
const palmF = (a, v) => { const g = mix(.052, .096, ss(v, 0, .6)) * (v > .85 ? 1 - .25 * ss(v, .85, 1) : 1); return [g * cos(a), mix(-.085, .125, v), .042 * sin(a) * (1 - .25 * v) - .012 * sin(PI * v)]; };
const palmG = (() => { const c = clay(), O = [0, .02, 0]; skin(c, (u, v) => palmF(u * TAU, .001 + .998 * v), { o: O, h: -.004, n: 24, m: 12, tint: .45 }); for (const v of [0, 1]) skin(c, (u, r) => { const q = palmF(u * TAU, v); return [q[0] * r, q[1] + (v ? 1 : -1) * .012 * (1 - r * r), q[2] * r]; }, { o: O, h: -.004, n: 20, m: 3, tint: .45 });
  const back = plate(c, (u, v) => palmF(mix(-2.75, -.39, u), mix(.03, .72, v)), { o: O, h: .02, b: .014, t: .012, tint: .62, k: .24, n: 10, m: 8, ph: 61, lift: .005 }); plate(c, (u, v) => palmF(mix(-2.8, -.34, u), mix(.76, .98, v)), { o: O, h: .014, b: .01, t: .01, tint: .82, k: .16, n: 10, m: 3, ph: 62, lift: .004 });
  const pad = plate(c, (u, v) => palmF(mix(.45, 2.69, u), mix(.1, .9, v)), { o: O, h: .009, b: .012, t: .01, tint: .3, k: .3, n: 8, m: 8, ph: 63, lift: .003 });
  for (const x of [-1, 1]) vein(c, (u, v) => palmF(-PI / 2 + u, v), [[x * .28, .25], [x * .24, .4], [x * .2, .56]], { o: O, h: .025, w: .0055, glow: 1, on: back });
  vein(c, (u, v) => palmF(PI / 2 + u, v), [[.5, .3], [0, .22], [-.5, .3]], { o: O, h: .014, w: .0045, glow: .9, on: pad }); return fire(c); })();
const boneG = (() => { const c = clay(), f = (a, v) => { const r = v < .002 || v > .998 ? 0 : .5 * (1 - (2 * v - 1) ** 6) ** .5 * (1 - .14 * v); return [r * cos(a), v * 1.06 - .03, r * sin(a)]; }, O = [0, .5, 0]; skin(c, (u, v) => f(u * TAU, .001 + .998 * v), { o: O, n: 10, m: 7, tint: 2.6 }); // one finger segment, 1 long and 1 wide, scaled for each joint
  const s = c.P.length / 3; plate(c, (u, v) => f(mix(-2.9, -.24, u), mix(.1, .9, v)), { o: O, h: .11, b: .13, t: .05, tint: .95, k: .3, n: 3, m: 2, ph: 64, lift: 0 }); for (let i = s; i < c.P.length / 3; i++) c.A[i * 4] *= .06; return fire(c); })();
const FING = [[-.066, .118, .3, .05, .9], [-.022, .13, .335, .052, 1], [.024, .126, .315, .05, .97], [.066, .11, .245, .044, .9]]; // x, y, length, width
const bones = new THREE.InstancedMesh(boneG, bodyMat, 28); bones.frustumCulled = false; group.add(bones);
const arms = [-1, 1].map((s, i) => { const mk = g => { const o = new THREE.Group(), m = new THREE.Mesh(g, bodyMat); m.scale.x = s; o.add(m); body.add(o); return o; }, sh = mk(shoulderG), fo = mk(foreG), hand = mk(palmG), j = [];
  const chain = (x, y, z, L, w, thumb) => { const J = []; let p = hand; for (let k = 0; k < (thumb ? 2 : 3); k++) { const o = new THREE.Object3D(), l = L * (thumb ? [.55, .45] : [.42, .32, .26])[k]; o.rotation.order = 'ZXY'; o.len = l; o.wid = w * (1 - k * .1); if (k) o.position.y = p.len; else o.position.set(x * s, y, z); p.add(o); p = o; J.push(o); } return J; };
  for (const [x, y, L, w] of FING) j.push(chain(x, y, -.006, L, w)); j.push(chain(-.082, -.005, .012, .23, .055, true));
  return { s, i, sh, fo, hand, j, pos: V3(s * 1.45, -1.3, .3), vel: V3(), q: new THREE.Quaternion(), curl: .3, cv: 0, spread: .1, el: V3(), op: 0, ov: 0, pr: 0, held: null }; });

// ---- Hexagonal web shields at the hands ----
const webG = (() => { const P = [], I = []; for (let r = 0; r <= 10; r++) for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, m = (i % 8) / 8 * PI / 3 - PI / 6, R = r / 10 * cos(PI / 6) / cos(m); P.push(R * cos(a + PI / 6 - PI / 6 + PI / 6 * 0 + PI / 6), R * sin(a + PI / 6), 0); if (r < 10 && i < 48) { const n = r * 49 + i; I.push(n, n + 49, n + 1, n + 1, n + 49, n + 50); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; })();
const webs = arms.map(a => { const u = { ...U, o: { value: 0 }, pr: { value: 0 }, tp: { value: 9 } }, m = new THREE.Mesh(webG, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, extensions: { derivatives: true },
  vertexShader: `uniform float o,pr,t,tp;varying vec2 p;varying vec3 N,V;void main(){p=position.xy;float r=length(p),z=-.2*r*r+.035*pr*sin(r*13.-t*13.)*(1.-r)+.1*exp(-tp*3.)*sin(r*9.-tp*16.)*(1.-r*.6)-pr*.1*(1.-r*r);N=normalize(mat3(modelMatrix)*vec3(p*.4,1.));vec4 w=modelMatrix*vec4(p,z,1.);V=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: ENV + `uniform float o,pr,tp;varying vec2 p;varying vec3 N,V;float hd(vec2 q){q=abs(q);return max(q.x*.8660254+q.y*.5,q.y);}
void main(){float h=hd(p.yx)/.8660254,a=atan(p.y,p.x),aw=fwidth(h)+.0005,sec=abs(fract(a*.95493+.5)-.5)*1.0472*length(p),sw=fwidth(p.x)+fwidth(p.y);float lim=o*1.25;
 float out0=smoothstep(.013+aw,.013,abs(h-.97)),web=0.;for(int i=0;i<4;i++){float k=.2+float(i)*.21,sag=.02*sin(a*6.)*0.;web+=smoothstep(.007+aw,.006,abs(h-k-sag))*(i==1?1.:.42);}
 float sp=smoothstep(.007+sw*.7,.006,sec)*step(.2,h)*step(h,.97);float fr=exp(-pow((h-lim)*9.,2.))*step(o,.98),wave=exp(-pow((h-fract(t*.45))*8.,2.))*.35+exp(-pow((h-tp*1.5)*7.,2.))*exp(-tp*1.6)*2.2+pr*(.5+.5*sin(h*15.-t*13.))*1.1;
 float f=pow(1.-abs(dot(normalize(N),normalize(V))),2.);vec3 s=sig(),c=s*(.05+.09*wave+.12*f+.1*smoothstep(.5,1.,h))+mix(s,vec3(1.),.35)*(web*.5+sp*.42)*(.55+wave)+mix(s,vec3(1.),.4)*out0*(.95+.5*wave)+s*fr;float al=smoothstep(lim,lim-.08,h)*step(.01,o);
 if(lt>.5){float k=min(1.,out0*.95+(web+sp)*.5+.13+.12*wave);gl_FragColor=vec4(s*mix(.42,.3,out0),k*al);}else gl_FragColor=vec4(c,al);}` })); m.renderOrder = 4; m.visible = false; group.add(m); return { m, u, s: a.s }; });

// ---- What each state asks for ----
// hand: place [x outward, y, z], finger direction, palm direction (x outward), curl, spread
const H = (p, f, n, c = .25, s = .12) => ({ p, f, n, c, s });
const rest = H([1.42, -1.28, .36], [.3, -.95, .22], [-.35, .25, .9], .3, .1), idleL = H([1.45, -1.22, .4], [.42, -.85, .35], [-.3, .4, .85], .34, .12);
const X = {  // eyes: drop, tilt, arch, cheek, pupil size, happy; mouth: half width, smile, side lift; head: pitch, yaw, roll; ears: lift, out
  idle: { e: [0, -.05, 1, 0, 1, 0], m: [.066, .03, 0], h: [.03, 0, .05], r: [0, 0], op: 0, H: [idleL, rest], w: 0 },
  watch: { e: [-.008, .0, 1.06, 0, 1, 0], m: [.056, .018, 0], h: [-.04, 0, 0], r: [.35, .1], op: .35, H: [H([1.52, -.72, .55], [.55, .72, .35], [-.25, .3, .9], .22, .2), H([1.52, -.72, .55], [.55, .72, .35], [-.25, .3, .9], .22, .2)], w: 0 },
  detect: { e: [.024, .0, .92, .3, .88, 0], m: [.045, .006, 0], h: [.04, .3, -.03], r: [.8, .25], op: .8, H: [H([1.34, -1.0, .55], [.3, -.5, .7], [-.3, .3, .9], .34, .1), H([1.66, -.3, .74], [.35, .25, .9], [-.9, .1, .35], .62, .04)], t: [0, 1], w: 0 },
  study: { e: [.012, .02, .95, .15, .95, 0], e2: [.045, .06, .82, .3, .92, 0], m: [.042, .008, .012], h: [.07, .24, -.11], r: [.25, -.05], op: .2, H: [H([1.5, -.74, .68], [.35, .25, .9], [-.9, .1, .35], .62, .04), H([1.52, -.72, .55], [.55, .72, .35], [-.25, .3, .9], .22, .2)], t: [1, 0], w: 0 },
  defend: { e: [.016, .03, .98, .1, 1, 0], m: [.05, .01, 0], h: [.05, 0, 0], r: [.6, .2], op: 1, H: [H([1.82, -.12, .72], [.16, .97, .1], [.12, 0, 1], .1, .2), H([1.82, -.12, .72], [.16, .97, .1], [.12, 0, 1], .1, .2)], w: 1 },
  contain: { e: [.022, .01, .95, .3, .94, 0], m: [.046, .008, 0], h: [.05, .3, .03], r: [.5, .1], op: .7, H: [H([1.56, -.74, .62], [.35, .25, .9], [-.9, .1, .35], .62, .04), H([1.6, -.5, .68], [.55, .3, .7], [-.2, .95, -.1], .1, .24)], t: [1, 0], w: 0 },
  protect: { e: [.01, .02, 1, .1, 1.04, 0], m: [.062, .022, 0], h: [.02, 0, 0], r: [.3, .2], op: .6, H: [H([1.95, -.52, .52], [.5, .85, .05], [.3, -.05, .95], .1, .22), H([1.95, -.52, .52], [.5, .85, .05], [.3, -.05, .95], .1, .22)], w: 1.18 },
  recover: { e: [.016, -.17, .98, .18, 1.1, 0], m: [.06, .026, 0], h: [.09, .26, .12], r: [-.35, -.1], op: .1, H: [H([1.46, -.8, .68], [.35, .25, .9], [-.9, .1, .35], .62, .04), H([1.64, -.28, .78], [.8, .1, .5], [-.3, -.55, .7], .5, .03)], t: [1, 2], w: 0 },
  success: { e: [-.006, -.05, 1.08, .6, 1, 1], m: [.088, .058, 0], h: [-.07, 0, -.09], r: [.7, .3], op: .45, H: [H([1.66, .02, .42], [.35, .93, .1], [-.15, .05, 1], .14, .26), H([1.66, .02, .42], [.35, .93, .1], [-.15, .05, 1], .14, .26)], w: 0 },
  talk: { e: [-.006, -.04, 1.07, .08, 1.06, 0], m: [.068, .032, 0], h: [0, 0, .03], r: [.15, .05], op: .15, H: [H([1.36, -.66, .8], [.35, .72, .55], [-.35, .55, .75], .3, .16), H([1.46, -.46, .74], [.86, .16, .34], [-.12, .9, .42], .1, .14)], w: 0 } };

// ---- Movement ----
const spr = {}, sp = (k, goal, K, C, dt) => { const s = spr[k] || (spr[k] = { x: goal, v: 0 }); s.v += ((goal - s.x) * K - s.v * C) * dt; s.x += s.v * dt; return s.x; }, kick = (k, v) => { if (spr[k]) spr[k].v += v; };
const a3 = V3(), b3 = V3(), c3 = V3(), d3 = V3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = V3();
const aim = (o, y, x) => { b3.copy(y).normalize(); a3.copy(x).addScaledVector(b3, -x.dot(b3)).normalize(); c3.crossVectors(a3, b3); M.makeBasis(a3, b3, c3); return o.setFromRotationMatrix(M); };
let cur = '', last = NaN, since = 0, blink = 9, nextB = 2.4, dbl = false, gx = 0, gy = 0, dart = 0, dx = 0, dy = 0, wasLight = null;
const palms = arms.map(() => { const v = V3(); v.q = new THREE.Quaternion(); v.o = V3(0, .05, .075); v.a = V3(0, 0, 1); return v; }); const L1 = .6, L2 = .56, sh0 = V3(), tgt = V3(), dir = V3(), pole = V3(), nrm = V3(), fd = V3();

function tick({ t = 0, e = 0, state = 'idle', hot = 0, ok = 0, light = false, talk = 0, look, press, brand, rest } = {}) {
  const dt = last === last ? max(0, min(.05, t - last)) : 0, s = X[state] ? state : 'idle', S = X[s], first = !cur; last = t;
  if (s !== cur) { cur = s; since = 0; blink = min(blink, 0); // each new state starts with a blink and a small move the other way
    if (!first) { kick('pit', .5); kick('by', -.55); kick('op', -2); for (const a of arms) { a.vel.y -= .7; a.vel.z -= .5; } if (s === 'success') kick('by', -.9); } else blink = 9; }
  since += dt; const lx = look ? max(-1, min(1, look.x)) : 0, ly = look ? max(-1, min(1, look.y)) : 0, free = s === 'idle' || s === 'success' || s === 'talk' ? 1 : s === 'watch' ? .15 : .3;
  U.t.value = t; U.lt.value = light ? 1 : 0; U.hot.value = hot; U.ok.value = ok; U.wv.value = first ? 99 : since * 2.3 - .2; U.op.value = sp('op', S.op, 40, 8, dt);
  if (light !== wasLight) { wasLight = light; webs.forEach(w => { w.m.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending; w.m.material.needsUpdate = true; }); }

  // where it looks: the eyes jump first, the head follows, the chest follows the head
  if ((dart -= dt) < 0) { dart = .9 + 2.2 * Math.random(); const w = s === 'idle' ? 1 : .35; dx = (Math.random() - .5) * .5 * w; dy = (Math.random() - .5) * .3 * w; }
  let ex = lx * free + dx * (1 - .6 * abs(lx)), ey = ly * free + dy * .6; if (s === 'watch') { ex += .95 * sin(t * 1.15); ey += .16 * sin(t * 2.3); } if (s === 'detect' || s === 'contain') { ex += .62; ey += .02; } if (s === 'study') { ex += .6; ey += -.1 + .12 * sin(t * .9); } if (s === 'recover') { ex += .5; ey -= .22; } if (s === 'defend') ex += .35 * sin(t * 1.7);
  ex = max(-1.1, min(1.1, ex)); ey = max(-1, min(1, ey)); gx = sp('gx', ex, 420, 34, dt); gy = sp('gy', ey, 420, 34, dt);
  const bob = .03 * sin(t * 1.05), nod = s === 'talk' ? .045 * sin(t * 3.1) * talk + .03 * sin(t * 1.7) : 0;
  const pit = sp('pit', S.h[0] - ey * .16 + nod + .012 * sin(t * .8), 46, 9.5, dt), yw = sp('yw', S.h[1] * .4 + ex * .24 + .02 * sin(t * .43), 38, 9, dt), rol = sp('rol', S.h[2] + (s === 'idle' ? .035 * sin(t * .37) - lx * .05 : s === 'talk' ? .05 * sin(t * 1.25) : 0), 30, 7.5, dt);
  head.rotation.set(pit, yw, rol); const by = sp('by', s === 'success' ? .05 + .035 * abs(sin(t * 2.4)) : 0, 60, 7, dt); body.position.y = bob + by; head.position.y = .12 + .008 * sin(t * 1.05 - .7) + by * .15; head.position.z = -.04;
  chest.rotation.set(.012 * sin(t * 1.05 - .4) + sp('cp', S.h[0] * .25, 24, 7, dt), sp('cy', yw * .38, 22, 7, dt), sp('cr', -rol * .22 - .01 * sin(t * .5), 22, 7, dt)); chest.scale.set(1 + .006 * sin(t * 1.25), 1, 1 + .014 * sin(t * 1.25));
  ears.forEach((o, i) => { const q = i ? 1 : -1, l = sp('el' + i, S.r[0] + (s === 'idle' ? .12 * sin(t * .6 + i) : 0) + .25 * exp(-((t * .23 + i * .37) % 1) * 30) + talk * .12, 90, 9, dt), u = sp('eo' + i, S.r[1], 70, 9, dt); o.rotation.set(-l * .3, q * (.12 + u * .35), -q * (.06 + u * .3)); o.position.y = .85 + l * .035; });

  // the face acts
  blink = rest ? 9 : blink + dt; if (!rest && (nextB -= dt) < 0) { blink = 0; dbl = !dbl && Math.random() < .22; nextB = dbl ? .26 : (s === 'detect' || s === 'defend' || s === 'contain' ? 3.4 : 2.2) + 2.8 * Math.random(); }
  const bl = blink < .075 ? ss(blink / .075) : 1 - ss((blink - .1) / .17), eg = FU.eg.value = 1 + .04 * sin(t * 1.7) + .5 * exp(-since * 3) * !first;
  for (let i = 0; i < 2; i++) { const q = i ? 1 : -1, g = i || !S.e2 ? S.e : S.e2, v = g.map((x, j) => sp('e' + i + j, x, j === 5 ? 90 : 130, j === 5 ? 15 : 17, dt)); let [drop, tilt, arch, cheek, ps, joy] = v; joy = cl(joy); const b = max(bl * (1 - joy), 0), cx = q * .246 + gx * .03, cy = .765 + gy * .022, open = (1 - b) * (1 - joy);
    drop += -gy * .012 + .02 * b; const co = cos(tilt), si = sin(tilt), put = (u, x, y) => { x *= mix(1, 1.02, joy); let yy = y * arch; const X2 = x * co + (yy - .1) * si * .6, Y2 = (yy - .1) * co + x * si + .1; u.set(cx + q * X2 - gx * .012 * q * 0, cy + mix(Y2 - drop, -.05, b)); }; // x outward, y up
    put(FU.la.value[i], .134 + .006 * joy, mix(.006, -.018, joy)); put(FU.lb.value[i], mix(.055, .012, joy), mix(.2, .205, joy)); put(FU.lc.value[i], -.12 - .014 * joy, mix(.07, -.008, joy)); if (b > 0) FU.lb.value[i].y -= .03 * b;
    { const A = FU.la.value[i], f = 1 - .55 * b, j = 1 - .5 * joy; FU.qb.value[i].set(A.x + q * .006 * j, A.y - .03 * f * j); FU.qc.value[i].set(A.x + q * .04 * j, A.y - .031 * f * j); } // its own signature: the lid runs out in a small S
    FU.pu.value[i].set(cx + gx * .02, cy + gy * .012 - .006 - drop * .25, .058 * ps * (1 - .1 * hot), open); FU.lo.value[i].set(cy, -.11 + cheek * .075, 1.1); }
  FU.lw.value = .0305 * (1 + .1 * cl(spr.e05.x)); FU.think.value += ((s === 'study' || s === 'watch' ? 1 : 0) - FU.think.value) * (1 - exp(-dt * 4));
  const tk = s === 'talk' ? cl(talk) * (.55 + .45 * abs(sin(t * 7.3) * sin(t * 3.1 + 1))) : 0; FU.mo.value.set(gx * .012 + (s === 'study' ? .012 : 0), .405 + gy * .008, sp('mw', S.m[0] - tk * .014, 120, 17, dt), sp('ms', S.m[1], 110, 16, dt)); FU.mx.value.set(sp('mo', s === 'success' ? .3 : tk, 260, 24, dt), sp('ml', S.m[2], 80, 14, dt));
  brandU.br.value += (cl(brand ?? (s === 'success' ? 1 : .6)) - brandU.br.value) * (first ? 1 : 1 - exp(-dt * 6));
  silkU.vo.value = sp('vo', .12 + (s === 'talk' ? .88 * talk : 0) + (s === 'success' ? .35 : 0) + .1 * hot, 90, 14, dt); silkU.sg.value = .85 + .12 * sin(t * 2.1) + .5 * exp(-since * 2.5) * !first;

  // the arms: hands arrive one after the other, the elbow and fingers follow
  group.updateWorldMatrix(true, false); const lead = s === 'detect' || s === 'contain' || s === 'recover' ? 1 : 0;
  const dial = sin(t * .85) * ss(since, .4, 1.4), place = ss(sin(t * 1.9), -.3, .8), lock = (ss(since, 2.9, 3.2) + ss(since, 3.5, 3.8) + ss(since, 4.1, 4.4)) / 3;
  for (const a of arms) { const { s: q, i } = a, G = S.H[i], late = since < (i === lead ? .05 : .15) && !first, w = t * 1.05 + i * 1.9;
    tgt.set(q * G.p[0], G.p[1] + .035 * sin(w), G.p[2] + .03 * sin(w * .7)); fd.set(q * G.f[0], G.f[1], G.f[2]); nrm.set(q * G.n[0], G.n[1], G.n[2]);
    if (s === 'talk' && i) { tgt.y += .035 * sin(t * 1.3); tgt.x += .03 * sin(t * .9); } else if (s === 'talk') { const k = .4 + .6 * talk, z = t * 1.9 + i * 2.2; tgt.x += q * .13 * sin(z) * k; tgt.y += (.2 * sin(z * .8 + .6) + .08) * k; tgt.z += .12 * cos(z) * k; fd.x += q * .35 * sin(z * .8) * k; nrm.y += .4 * cos(z * .9) * k; }
    if (s === 'success') { tgt.y += .06 * sin(t * 4.8 + i * PI); fd.x += q * .16 * sin(t * 4.8 + i * PI); } if (s === 'watch') { const z = sin(t * 1.15); tgt.x += .16 * z; tgt.y += .1 * q * z; } if (s === 'recover') { tgt.y += i ? -.07 * place : .02 * sin(t * 1.6); tgt.x += i ? .05 * place : 0; } // one hand sets the piece down, the other steadies
    if (s === 'detect' && i) { const k = ss(since, .3, .75), f = 1 - k; tgt.x -= .34 * f; tgt.z -= .2 * f; tgt.y -= .12 * f; }                                                       // it draws back a little, then holds the caliper out to the threat
    if (s === 'study') { const a = .16 * dial; tgt.y += q * .1 * dial; tgt.z += .06 * cos(a * 3); fd.applyAxisAngle(a3.set(0, 0, 1), a); nrm.applyAxisAngle(a3, a); }                      // one hand reads through the lens, the other sets the dial
    const load = press ? cl(press[i] || 0) : 0; if (load > .25 && a.pr <= .25) webs[i].u.tp.value = 0; a.pr += (load - a.pr) * (1 - exp(-dt * 14)); tgt.z -= .16 * a.pr; // it gives a little under load, and never strikes back
    const cross = ss(1.15 - q * a.pos.x, 0, .55); sh0.set(q * (1.04 - .1 * cross), -.4 + .035 * cl(U.op.value) + .012 * sin(t * 1.25 - .5) + .05 * ss(a.pos.y, -.6, .3), -.03 + .06 * cross); dir.subVectors(tgt, sh0); const far = dir.length(), lim = 1.2; if (far > lim) tgt.copy(sh0).addScaledVector(dir, lim / far);
    if (q * tgt.x < .3 && tgt.z < .75) tgt.z = .75;                                                                                                  // hands pass in front of the chest, never through it
    if (!late) { a3.subVectors(tgt, a.pos).multiplyScalar(34); a.vel.addScaledVector(a3, dt); } a.vel.multiplyScalar(exp(-dt * 7.6)); a.pos.addScaledVector(a.vel, dt); if (first) a.pos.copy(tgt);
    // two bone reach
    dir.subVectors(a.pos, sh0); const D = max(.25, min(L1 + L2 + .05, dir.length())); dir.normalize(); const x = min(L1, (D * D + L1 * L1 - L2 * L2) / (2 * D)), y = sqrt(max(0, L1 * L1 - x * x)); pole.set(q * mix(.75, .3, cross), -1, mix(-.35, -.1, cross)); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); a.el.copy(sh0).addScaledVector(dir, x).addScaledVector(pole, y);
    d3.set(1, .9 * q, (.22 + .5 * cross) * q); a.sh.position.copy(sh0); a.sh.quaternion.slerp(aim(Q, tgt.subVectors(sh0, a.el), d3), first ? 1 : 1 - exp(-dt * 14));
    a.fo.position.copy(a.el).lerp(a.pos, .1); a.fo.quaternion.slerp(aim(Q, tgt.subVectors(a.el, a.pos), d3.set(1, .75 * q, .5 * q)), first ? 1 : 1 - exp(-dt * 16));
    fd.x += -a.vel.x * .1; fd.y += -a.vel.y * .12; b3.copy(fd).normalize(); c3.copy(nrm).addScaledVector(b3, -nrm.dot(b3)).normalize(); a3.crossVectors(b3, c3); M.makeBasis(a3, b3, c3); a.hand.quaternion.slerp(Q.setFromRotationMatrix(M), first ? 1 : 1 - exp(-dt * 8.5)); a.hand.position.copy(a.pos); a.hand.scale.setScalar(1.2);
    // fingers: a soft wave from the first to the last, so the hand is never a paddle
    const want = a.held ?? (s === 'contain' ? i ? mix(.1, .4, lock) : mix(.3, .62, lock) : G.c); a.cv += ((want + .1 * a.pr - a.curl) * 60 - a.cv * 11) * dt; a.curl += a.cv * dt; a.spread += (G.s - a.spread) * (1 - exp(-dt * 6));
    a.j.forEach((J, f) => { const th = f === 4, cu = a.curl + .05 * sin(t * 1.3 - f * .55 + i) + (th ? 0 : .06 * f); if (th) { J[0].rotation.set(.35 + cu * .5, 0, q * (.95 - cu * .5)); J[1].rotation.set(cu * .55, 0, -q * .22); } else { J[0].rotation.set(cu * .95 + .04, 0, -q * (f - 1.4) * (a.spread * .8) * (1 - cu * .6)); J[1].rotation.x = cu * 1.25 + .05; J[2].rotation.x = cu * .9 + .04; } });
    // shields open like an iris, the outline first
    a.ov += ((S.w ? 1 : 0) - a.op) * (S.w ? 44 : 60) * dt * (S.w && since < .22 + i * .1 ? 0 : 1); a.ov *= exp(-dt * (S.w ? 8.5 : 13)); a.op += a.ov * dt; if (a.op < 0) a.op = a.ov = 0; const wb = webs[i]; wb.u.o.value = min(1, a.op); wb.u.pr.value = a.pr; wb.u.tp.value += dt; wb.m.visible = a.op > .01; if (S.w) wb.r = S.w;
    wb.m.quaternion.copy(a.hand.quaternion); wb.m.rotateZ(-q * .12 + .05 * sin(t * .7 + i)); wb.m.position.copy(a.hand.position).add(b3.set(0, .1, .17 - .03 * a.pr).applyQuaternion(a.hand.quaternion)); wb.m.position.y += body.position.y; wb.m.scale.setScalar(max(.001, .56 * (wb.r || 1) * (.35 + .65 * a.op) * (1 + .03 * a.pr))); }
  group.updateMatrixWorld(true); U.gs.value = group.getWorldScale(SC).x; U.hc.value.set(0, -.8, .3).applyMatrix4(body.matrixWorld);
  // where a tool sits in each hand, measured from the fingers as they stand: q turns +y to the head of the tool and +z to the front
  for (const { i, s: q, hand, j } of arms) { const v = palms[i], m = (S.t || [0, 0])[i], tip = f => a3.set(0, j[f][j[f].length - 1].len, 0).applyMatrix4(j[f][j[f].length - 1].matrixWorld), k = first ? 1 : 1 - exp(-dt * 7);
    if (m === 1) { b3.set(0, 0, 0); for (const f of [1, 2]) { b3.add(tip(f)); for (const J of j[f]) b3.add(a3.setFromMatrixPosition(J.matrixWorld)); } hand.worldToLocal(b3.multiplyScalar(1 / 8)); c3.set(-q, 0, 0); }
    else if (m === 2) { b3.copy(tip(4)).add(tip(0)).multiplyScalar(.5); hand.worldToLocal(b3); c3.set(b3.x + q * .06, b3.y - .06, b3.z - .02).normalize(); }
    else { b3.set(0, .05, .075); c3.set(0, 0, 1); }
    v.o.lerp(b3, k); v.a.lerp(c3, k).normalize(); v.copy(v.o).applyMatrix4(hand.matrixWorld);
    b3.copy(v.a).transformDirection(hand.matrixWorld); m ? c3.set(0, 0, 1).transformDirection(group.matrixWorld) : c3.set(0, 1, 0).transformDirection(hand.matrixWorld); c3.addScaledVector(b3, -c3.dot(b3)).normalize(); a3.crossVectors(b3, c3); v.q.setFromRotationMatrix(M.makeBasis(a3, b3, c3)); }
  M2.copy(group.matrixWorld).invert(); let n = 0; for (const a of arms) for (const J of a.j) for (const o of J) { M.multiplyMatrices(M2, o.matrixWorld).scale(SC.set(o.wid, o.len, o.wid * .94)); bones.setMatrixAt(n++, M); } bones.instanceMatrix.needsUpdate = true;
}
return { group, hands: arms.map(a => a.hand), grip: (i, target) => { arms[i].held = target == null ? null : cl(+target || 0); }, anchor: i => palms[i], tick }; // anchor: world point where hand i holds a tool, with .q its world turn: +y runs to the head of the tool (or out of an open palm), +z to the front. grip: 0 open, 1 closed, null = the state decides
} };
}
