/* Mano Verde · gráficos: recursos, materiales PBR, cielo, iluminación, postproceso y pasto. */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, G = MV.G = {};
  const uni = MV.uni = { t: { value: 0 }, jug: { value: new T.Vector3() }, viento: { value: 1 }, solD: { value: new T.Vector3(0, 1, 0) }, solC: { value: new T.Color('#fff') } };

  // ------------------------------------------------------------ recursos empacados
  const REC = { tex: {}, persona: {}, son: {} }, IMG = {}, TEX = {};
  MV.recurso = function (tipo, id, d) { if (tipo === 'tex') Object.assign(REC.tex, id === 'planta' ? Object.fromEntries(Object.entries(d).map(([k, v]) => ['p_' + k, v])) : d); else REC[tipo][id] = d; };
  G.rec = REC;
  const puestos = {};
  G.guion = src => puestos[src] || (puestos[src] = new Promise((si, no) => { const s = document.createElement('script'); s.src = src; s.onload = si; s.onerror = () => no(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); }));
  const MIME = d => d.startsWith('UklG') ? 'image/webp' : d.startsWith('/9j') ? 'image/jpeg' : 'image/png';
  function imagen(d) { const i = new Image(); i.src = 'data:' + MIME(d) + ';base64,' + d; return i.decode().then(() => i); }
  G.imagen = imagen;
  // Descarga y decodifica todo lo que el juego necesita para empezar.
  G.cargar = async function (avisa) {
    const l = ['js/recursos/tex_mat.js', 'js/recursos/tex_planta.js', 'js/recursos/sonido.js', 'js/recursos/personas/jardinero.js', 'js/recursos/personas/jardinera.js']; let n = 0;
    await Promise.all(l.map(s => G.guion(s).then(() => avisa(++n / l.length * 0.6))));
    const k = Object.keys(REC.tex); let m = 0; const lim = MV.tactil ? 512 : 0;
    await Promise.all(k.map(async q => { let i = await imagen(REC.tex[q]); if (lim && i.width > lim && !/^p_/.test(q)) { const c = document.createElement('canvas'); c.width = lim; c.height = i.height * lim / i.width; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i = c; } IMG[q] = i; REC.tex[q] = null; avisa(0.6 + 0.4 * ++m / k.length); }));
  };
  G.tex = function (k, color, rep) {
    const id = k + (color ? 1 : 0); if (TEX[id]) return TEX[id]; if (!IMG[k]) return null;
    const t = new T.Texture(IMG[k]); t.wrapS = t.wrapT = rep === false ? T.ClampToEdgeWrapping : T.RepeatWrapping; if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return TEX[id] = t;
  };

  // ------------------------------------------------------------ materiales
  // t: textura · m: metros por repetición · r: rugosidad · me: metal · n: fuerza del relieve · veta: la fibra sigue el lado largo
  const DEF = {
    adoquin: { m: 2.6 }, barro: { m: 2.2, r: 0.75 }, piedra: { m: 2.4, g: 2.1, lav: 0.25 }, asfalto: { m: 3, r: 0.95 }, grava: { m: 2 }, yeso: { m: 3 }, arena: { m: 2.4 }, bosque: { m: 3 },
    ladrillo: { m: 1.6 }, ladrilloB: { m: 1.7 }, losa: { m: 1.8 }, concreto: { m: 3, r: 0.85 }, marmol: { m: 3, r: 0.3, g: 1.12, lav: 0.72 }, madera: { m: 1.1, r: 0.6, veta: 1, g: 1.55, lav: 0.15 }, maderaP: { m: 1.3, r: 0.7, veta: 1, g: 1.25, lav: 0.4 }, azulejo: { m: 1.2, r: 0.15 },
    duela: { m: 1.9, r: 0.8, g: 1.5 }, roca: { m: 1.6, g: 1.45 }, tierra: { m: 1.5, r: 1 }, pradera: { m: 4 }, cesped: { m: 2.2 }, teja: { m: 1.7, r: 0.85, n: 1.6, lav: 0.3 }, pizarra: { m: 2.1, r: 0.7, n: 1.3 }, cedro: { m: 1.9, r: 0.9, n: 1.3 }, siding: { m: 0.95, r: 0.55 }, estuco: { m: 2.6, r: 0.92 },
    corteza: { t: 'p_corteza_oak', m: 0.9, g: 1.35 }, cortezaP: { t: 'p_corteza_pine', m: 0.8 }, cortezaA: { t: 'p_corteza_birch', m: 0.8 }, cortezaS: { t: 'p_corteza_willow', m: 0.8 }, musgo: { t: 'p_piedra01', m: 1.4 },
    pintura: { t: 0, r: 0.42 }, mate: { t: 0, r: 0.85 }, plastico: { t: 0, r: 0.38 }, goma: { t: 0, r: 0.92 }, metal: { t: 0, r: 0.34, me: 1 }, cromo: { t: 0, r: 0.12, me: 1 }, fierro: { t: 0, r: 0.6, me: 0.8 }, cobre: { t: 0, r: 0.45, me: 1 },
    carro: { t: 0, r: 0.22, me: 0.25, capa: 1 }, tela: { t: 0, r: 0.95, doble: 1 }, petalo: { t: 0, r: 0.62, doble: 1, petalo: 1 }, hojaV: { t: 0, r: 0.55, doble: 1, petalo: 1 }, petaloS: { t: 0, r: 0.9, doble: 1, petalo: 1, col: '#9c8250' }, hojaVS: { t: 0, r: 0.9, doble: 1, petalo: 1, col: '#a8925c' },
    vidrio: { t: 0, r: 0.06, me: 0, env: 1.5, vid: 1 }, agua: { t: 0, r: 0.03, agua: 1 }, luz: { t: 0, luz: 1 }, cristal: { t: 0, r: 0.05, transp: 0.28, env: 1.4 }
  };
  const MAT = {}; G.DEF = DEF; G.MAT = MAT;
  G.mat = function (k) {
    if (MAT[k]) return MAT[k]; const d = DEF[k]; if (!d) throw new Error('material ' + k);
    const t = d.t === undefined ? k : d.t, o = { vertexColors: true, roughness: d.r === undefined ? 0.85 : d.r, metalness: d.me || 0, envMapIntensity: d.env || 1 };
    if (t) { o.map = G.tex(t, true); o.normalMap = G.tex(t + '_n'); }
    if (d.col) o.color = d.col; if (d.doble) o.side = T.DoubleSide; if (d.transp) { o.transparent = true; o.opacity = d.transp; o.depthWrite = false; }
    if (d.g) o.color = new T.Color(d.g, d.g, d.g); const m = d.capa ? new T.MeshPhysicalMaterial(Object.assign(o, { clearcoat: 1, clearcoatRoughness: 0.08 })) : new T.MeshStandardMaterial(o);
    if (d.n) m.normalScale.set(d.n, d.n); if (d.luz) { m.emissive = new T.Color('#fff'); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * 3.2;'); }; }
    if (d.lav) { const c = media(IMG[t]); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*vec3(' + c.map(v => v.toFixed(4)) + '),' + d.lav.toFixed(2) + ');'); }; m.customProgramCacheKey = () => 'lav' + k; }
    if (d.petalo) sinVoltear(m, 0.35);
    if (d.vid) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.); diffuseColor.rgb*=mix(.55,.1,fr);'); };
    if (d.agua) agua(m);
    m.name = k; return MAT[k] = m;
  };
  function media(i) { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data, r = [0, 0, 0]; for (let q = 0; q < 256; q += 4) for (let k = 0; k < 3; k++) r[k] += Math.pow(d[q + k] / 255, 2.2) / 64; return r; }
  // El follaje no invierte su normal por detrás y deja pasar algo de sol: así no se ve de papel.
  function sinVoltear(m, luz, antes, id) {
    m.onBeforeCompile = s => {
      s.uniforms.uSolD = uni.solD; s.uniforms.uSolC = uni.solC; if (antes) antes(s);
      s.fragmentShader = 'uniform vec3 uSolD;uniform vec3 uSolC;\n' + s.fragmentShader
        .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n vec3 lsv=normalize((viewMatrix*vec4(uSolD,0.)).xyz); float tras=pow(max(dot(normalize(-vViewPosition),lsv),0.),2.)*.8+.12; reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.02,1.06,.6)*uSolC*tras*' + luz.toFixed(2) + ';');
    };
    m.customProgramCacheKey = () => 'sv' + luz + (id || '');
  }
  const RUIDO = 'float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}\n';
  G.RUIDO = RUIDO;
  function agua(m) {
    m.transparent = true; m.opacity = 0.82; m.envMapIntensity = 1.3;
    m.onBeforeCompile = s => { s.uniforms.uT = uni.t; s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = 'uniform float uT;varying vec3 vW;\n' + RUIDO + s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec2 q=vW.xz*2.6; float e=.06; float a0=fbm(q+uT*.35)+fbm(q*1.7-uT*.28); float a1=fbm(q+vec2(e,0.)+uT*.35)+fbm((q+vec2(e,0.))*1.7-uT*.28); float a2=fbm(q+vec2(0.,e)+uT*.35)+fbm((q+vec2(0.,e))*1.7-uT*.28); vec3 nw=normalize(vec3((a0-a1)*1.1,1.,(a0-a2)*1.1)); normal=normalize((viewMatrix*vec4(nw,0.)).xyz);'); };
  }
  // Tarjetas de hojas con recorte, viento y luz a contraluz.
  G.hoja = function (tex, o) {
    o = o || {}; const id = 'hoja_' + tex + (o.id || ''), fade = { value: 0 }; if (MAT[id] && !o.propio) return MAT[id];
    const t = G.tex(tex, true, false); t.anisotropy = 4;
    const m = new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, alphaTest: o.corte || 0.42, roughness: 0.72, color: o.color || '#ffffff', vertexColors: !!o.vc, envMapIntensity: 0.75 }); if (o.brillo) { m.emissive = new T.Color(o.color); m.emissiveMap = t; m.emissiveIntensity = o.brillo; } const am = (o.viento === undefined ? 0.05 : o.viento).toFixed(3), tam = (IMG[tex].width || 512).toFixed(1), alto = (IMG[tex].height || 512).toFixed(1);
    sinVoltear(m, o.luz === undefined ? 0.5 : o.luz, s => {
      s.uniforms.uT = uni.t; s.uniforms.uV = uni.viento; s.uniforms.uFa = fade;
      s.vertexShader = 'uniform float uT;uniform float uV;\n' + s.vertexShader.replace('#include <project_vertex>', 'vec4 wv=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wv=instanceMatrix*wv;\n#endif\n wv=modelMatrix*wv; float fa=wv.x*.7+wv.z*.9; float am=' + am + '*uV*clamp(wv.y*.35,0.,1.6); wv.xyz+=vec3(sin(uT*1.6+fa)+.4*sin(uT*4.3+fa*3.+wv.y*4.),.35*sin(uT*2.9+fa*2.),cos(uT*1.3+fa*1.2))*am; vec4 mvPosition=viewMatrix*wv; gl_Position=projectionMatrix*mvPosition;');
      s.fragmentShader = 'uniform float uFa;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if(uFa>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<uFa) discard; vec2 dq=max(abs(dFdx(vMapUv)),abs(dFdy(vMapUv)))*vec2(' + tam + ',' + alto + '); diffuseColor.a*=1.+max(0.,log2(max(dq.x,dq.y)))*.3;');
    }, am);
    m.name = id; m.userData.fade = fade; m.userData.nueva = () => G.hoja(tex, Object.assign({}, o, { propio: true })); return o.propio ? m : MAT[id] = m;
  };

  // ------------------------------------------------------------ constructor de geometría
  // Junta piezas por material; las coordenadas de textura salen en metros reales.
  const _c = new T.Color(), _v = new T.Vector3(), _n = new T.Vector3();
  class Geo {
    constructor() { this.g = {}; this.M = new T.Matrix4(); this.N = new T.Matrix3(); this.pila = []; }
    en(x, y, z, ry, s, f, rx, rz) { const a = this.M.clone(), q = new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), e = Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s || 1, s || 1, s || 1); this.M.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), q, e)); this.N.getNormalMatrix(this.M); f(this); this.M.copy(a); this.N.getNormalMatrix(a); return this; }
    k(m) { const i = m.indexOf('#'), k = i < 0 ? m : m.slice(0, i), g = this.g[k] || (this.g[k] = { p: [], n: [], u: [], c: [], i: [] }); if (i < 0) _c.setRGB(1, 1, 1); else _c.set(m.slice(i)); this.esc = 1 / ((DEF[k] || {}).m || 1); this.veta = (DEF[k] || {}).veta; return g; }
    v(g, x, y, z, nx, ny, nz, u, v, L) { _v.set(x, y, z); if (L) _v.applyMatrix4(L.M); _v.applyMatrix4(this.M); _n.set(nx, ny, nz); if (L) _n.applyMatrix3(L.N); _n.applyMatrix3(this.N).normalize(); g.p.push(_v.x, _v.y, _v.z); g.n.push(_n.x, _n.y, _n.z); g.u.push(u, v); g.c.push(_c.r, _c.g, _c.b); return g.p.length / 3 - 1; }
    loc(x, y, z, rx, ry, rz) { const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(1, 1, 1)); return { M, N: new T.Matrix3().getNormalMatrix(M) }; }
    // caja apoyada en y (la base queda en y); con giro, gira alrededor de su centro de base
    caja(m, w, h, d, x, y, z, rx, ry, rz) {
      const g = this.k(m), L = this.loc(x, y, z, rx, ry, rz), a = w / 2, b = d / 2, E = this.esc, ox = (x * 0.37 + z * 0.61) % 1, oy = 0;
      const cara = (P, nx, ny, nz, U, V) => { let s = [[0, 0], [U, 0], [U, V], [0, V]]; if (this.veta && V > U) s = s.map(q => [q[1], q[0]]); const i = P.map((p, k) => this.v(g, p[0], p[1], p[2], nx, ny, nz, s[k][0] * E + ox, s[k][1] * E + oy, L))[0]; g.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
      cara([[-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]], 0, 0, 1, w, h); cara([[a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b]], 0, 0, -1, w, h);
      cara([[a, 0, b], [a, 0, -b], [a, h, -b], [a, h, b]], 1, 0, 0, d, h); cara([[-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, h, -b]], -1, 0, 0, d, h);
      cara([[-a, h, b], [a, h, b], [a, h, -b], [-a, h, -b]], 0, 1, 0, w, d); cara([[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], 0, -1, 0, w, d); return this;
    }
    // caja con cantos redondeados
    red(m, w, h, d, r, x, y, z, rx, ry, rz) { const q = new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); q.translate(0, h / 2, 0); return this.pon(q, m, x, y, z, rx, ry, rz, true); }
    // cualquier geometría de three
    pon(q, m, x, y, z, rx, ry, rz, cajaUV, ex) {
      const g = this.k(m), L = this.loc(x || 0, y || 0, z || 0, rx, ry, rz), P = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv, C = q.attributes.color, E = this.esc, b = g.p.length / 3, c0 = _c.clone();
      for (let i = 0; i < P.count; i++) { let u = U ? U.getX(i) : 0, v = U ? U.getY(i) : 0; if (cajaUV) { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)); if (ny > nx && ny > nz) { u = P.getX(i); v = P.getZ(i); } else if (nx > nz) { u = P.getZ(i); v = P.getY(i); } else { u = P.getX(i); v = P.getY(i); } u *= E; v *= E; } if (C) _c.setRGB(C.getX(i), C.getY(i), C.getZ(i)).multiply(c0); const e = ex || 1; this.v(g, P.getX(i) * e, P.getY(i) * e, P.getZ(i) * e, N.getX(i), N.getY(i), N.getZ(i), u, v, L); }
      if (q.index) { const I = q.index; for (let i = 0; i < I.count; i++) g.i.push(b + I.getX(i)); } else for (let i = 0; i < P.count; i++) g.i.push(b + i);
      return this;
    }
    cil(m, r1, r2, h, x, y, z, s, rx, ry, rz, tapas) { // r1 arriba, r2 abajo
      const g = this.k(m), L = this.loc(x, y, z, rx, ry, rz), E = this.esc; s = s || 14; const R = Math.max(r1, r2), U = Math.max(1, Math.round(2 * PI * R * E)) , nv = (r2 - r1) / (h || 1); let b = g.p.length / 3;
      for (let i = 0; i <= s; i++) { const a = i / s * 2 * PI, c = Math.cos(a), q = Math.sin(a); this.v(g, c * r2, 0, q * r2, c, nv, q, -i / s * U, 0, L); this.v(g, c * r1, h, q * r1, c, nv, q, -i / s * U, h * E, L); }
      for (let i = 0; i < s; i++) { const k = b + i * 2; g.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
      if (tapas !== 0) [[r1, h, 1], [r2, 0, -1]].forEach(([r, y0, sg]) => { if (r < 0.002) return; const c0 = this.v(g, 0, y0, 0, 0, sg, 0, 0, 0, L); for (let i = 0; i <= s; i++) { const a = i / s * 2 * PI; this.v(g, Math.cos(a) * r, y0, Math.sin(a) * r, 0, sg, 0, Math.cos(a) * r * E, Math.sin(a) * r * E, L); } for (let i = 0; i < s; i++) sg > 0 ? g.i.push(c0, c0 + i + 2, c0 + i + 1) : g.i.push(c0, c0 + i + 1, c0 + i + 2); });
      return this;
    }
    bola(m, r, x, y, z, ex, ey, ez, seg) { const g = this.k(m), E = this.esc, s = seg || 16, t = Math.max(6, Math.round(s * 0.7)), b = g.p.length / 3; ex = ex || 1; ey = ey || 1; ez = ez || 1; for (let j = 0; j <= t; j++) for (let i = 0; i <= s; i++) { const f = j / t * PI, a = i / s * 2 * PI, nx = Math.sin(f) * Math.cos(a), ny = Math.cos(f), nz = Math.sin(f) * Math.sin(a); this.v(g, x + nx * r * ex, y + ny * r * ey, z + nz * r * ez, nx / ex, ny / ey, nz / ez, -i / s * Math.max(1, Math.round(2 * PI * r * E)), -f * r * E); } for (let j = 0; j < t; j++) for (let i = 0; i < s; i++) { const k = b + j * (s + 1) + i; g.i.push(k, k + 1, k + s + 1, k + 1, k + s + 2, k + s + 1); } return this; }
    // perfil [radio, altura] girado
    torno(m, P, x, y, z, s, rx, ry, rz) { const q = new T.LatheGeometry(P.map(p => new T.Vector2(p[0], p[1])), s || 20); const U = q.attributes.uv, R = Math.max(...P.map(p => p[0])); let l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.k(m); const E = this.esc, V = Math.max(1, Math.round(2 * PI * R * E)); for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * V, l[i % P.length] * E); return this.pon(q, m, x, y, z, rx, ry, rz); }
    tubo(m, pts, r, seg, lados, cerrado) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!cerrado, 'catmullrom', 0.3), l = c.getLength(), q = new T.TubeGeometry(c, seg || pts.length * 5, r, lados || 8, !!cerrado), U = q.attributes.uv; this.k(m); const E = this.esc; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * l * E, U.getY(i)); return this.pon(q, m, 0, 0, 0); }
    // polígono [x, y] con grosor en z, centrado
    perfil(m, P, d, x, y, z, rx, ry, rz, bisel) { const s = new T.Shape(P.map(p => new T.Vector2(p[0], p[1]))), q = new T.ExtrudeGeometry(s, { depth: d - (bisel || 0) * 2, bevelEnabled: !!bisel, bevelSize: bisel || 0, bevelThickness: bisel || 0, bevelSegments: 2, curveSegments: 8 }); q.translate(0, 0, -d / 2 + (bisel || 0)); return this.pon(q, m, x, y, z, rx, ry, rz, true); }
    cuad(m, A, uw, uh, col) { const g = this.k(m), a = new T.Vector3(...A[0]), n = new T.Vector3(...A[1]).sub(a).cross(new T.Vector3(...A[2]).sub(a)).normalize(), E = this.esc, U = A.length === 4 ? [[0, 0], [uw, 0], [uw, uh], [0, uh]] : [[0, 0], [uw, 0], [uw / 2, uh]]; const b = g.p.length / 3; A.forEach((p, i) => { if (col) _c.set(col[i]); this.v(g, p[0], p[1], p[2], n.x, n.y, n.z, U[i][0] * E, U[i][1] * E); }); g.i.push(b, b + 1, b + 2); if (A.length === 4) g.i.push(b, b + 2, b + 3); return this; }
    // techo de dos aguas: cumbrera a lo largo de x. y = altura del arranque
    dosAguas(m, w, h, d, x, y, z, al, gr, canto) {
      al = al === undefined ? 0.4 : al; gr = gr || 0.12; canto = canto || 'pintura#e9e6de'; const W = w / 2 + al * 0.7, D = d / 2, k = h / D, yb = y - al * k, Db = D + al, l = Math.hypot(Db, h + al * k);
      this.en(x, 0, z, 0, 1, () => { [1, -1].forEach(s => { const a = [-W * s, yb + gr, Db * s], b = [W * s, yb + gr, Db * s], c = [W * s, y + h + gr, 0], e = [-W * s, y + h + gr, 0]; this.cuad(m, [a, b, c, e], W * 2, l); this.cuad(canto, [[W * s, yb, Db * s], [-W * s, yb, Db * s], [-W * s, y + h, 0], [W * s, y + h, 0]], W * 2, l); this.cuad(canto, [[-W * s, yb - 0.06, Db * s], [W * s, yb - 0.06, Db * s], b, a], W * 2, gr); [1, -1].forEach(t => { const p = [[W * t, yb - 0.07, Db * s], [W * t, y + h - 0.07, 0], [W * t, y + h + gr, 0], [W * t, yb + gr, Db * s]]; this.cuad(canto, s * t > 0 ? p : [p[1], p[0], p[3], p[2]], l, gr); }); }); this.caja(m, W * 2, 0.09, 0.26, 0, y + h + gr - 0.035, 0); });
      return this;
    }
    hastial(m, w, h, x, y, z, ry) { return this.en(x, y, z, ry || 0, 1, () => this.cuad(m, [[-w / 2, 0, 0], [w / 2, 0, 0], [0, h, 0]], w, h)); }
    cuatroAguas(m, w, h, d, x, y, z, al, canto) {
      al = al === undefined ? 0.45 : al; canto = canto || 'pintura#e9e6de'; const D = d / 2 + al, W = w / 2 + al, k = Math.max(0, W - D), l = Math.hypot(D, h), g = 0.1;
      this.en(x, y, z, 0, 1, () => { [1, -1].forEach(s => { this.cuad(m, [[-W * s, g, D * s], [W * s, g, D * s], [k * s, h, 0], [-k * s, h, 0]], W * 2, l); this.cuad(m, [[W * s, g, D * s], [W * s, g, -D * s], [k * s, h, 0]], D * 2, l); this.cuad(canto, [[-W * s, -0.1, D * s], [W * s, -0.1, D * s], [W * s, g, D * s], [-W * s, g, D * s]], W * 2, 0.2); this.cuad(canto, [[W * s, -0.1, D * s], [W * s, -0.1, -D * s], [W * s, g, -D * s], [W * s, g, D * s]], D * 2, 0.2); }); this.cuad(canto, [[-W, -0.1, -D], [W, -0.1, -D], [W, -0.1, D], [-W, -0.1, D]], W * 2, D * 2); });
      return this;
    }
    geometria(k) { const a = this.g[k], q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(a.u, 2)); q.setAttribute('color', new T.Float32BufferAttribute(a.c, 3)); q.setIndex(a.i); return q; }
    grupo(sombra) { const r = new T.Group(); for (const k in this.g) { if (!this.g[k].i.length) continue; const m = new T.Mesh(this.geometria(k), G.mat(k)); m.castShadow = sombra !== false && !['agua', 'cristal', 'luz'].includes(k); m.receiveShadow = true; if (k === 'cristal' || k === 'agua') m.renderOrder = 2; r.add(m); } return r; }
  }
  G.Geo = Geo; G.hacer = f => { const g = new Geo(); f(g); return g.grupo(); };
  G.liberar = o => o.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.geometry && !m.geometry.userData.fija) m.geometry.dispose(); });

  // ------------------------------------------------------------ cielo
  const CLIMA = G.CLIMA = {
    sol: { alto: '#1f62bd', medio: '#74b0e8', hor: '#d6e8f4', sol: '#ffedd0', i: 4.2, env: 0.95, pos: [0.52, 0.74, 0.46], nubes: 0.46, nc: ['#ffffff', '#b7c4d2'], niebla: '#c9dcea', d: 0.0042, exp: 1.0 },
    tarde: { alto: '#3f6cae', medio: '#9db4c8', hor: '#f3cfa4', sol: '#ffc98c', i: 4.3, env: 0.9, pos: [0.78, 0.38, 0.36], nubes: 0.48, nc: ['#ffe6cc', '#a39aa8'], niebla: '#dccbb8', d: 0.006, exp: 0.98 },
    lluvia: { alto: '#6e7d8a', medio: '#93a0aa', hor: '#b7c0c5', sol: '#d5dde2', i: 0.9, env: 1.15, pos: [0.3, 0.88, 0.3], nubes: 0.95, nc: ['#b9c2c8', '#75808a'], niebla: '#a9b3b8', d: 0.012, exp: 1.02 },
    noche: { alto: '#0b1530', medio: '#1c2c52', hor: '#3a4a6e', sol: '#a9c0ff', i: 1.5, env: 1.5, pos: [-0.42, 0.72, 0.5], nubes: 0.35, nc: ['#4d5d86', '#1c2743'], niebla: '#2a3858', d: 0.0085, exp: 1.75, noche: 1 }
  };
  let ren, esc, cam, domo, sol, pm, envRT, comp, ao, bloom, salida, nivel = 2, capa;
  const CIELO_F = 'uniform vec3 uA,uM,uH,uN1,uN2,uSD,uSC;uniform float uNub,uT,uNoche,uEnv;varying vec3 vD;\n' + RUIDO + `
    void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uH,uM,smoothstep(0.,.22,y)); c=mix(c,uA,smoothstep(.12,.75,y)); float s=max(dot(d,uSD),0.);
      c+=uSC*(pow(s,8.)*.10+pow(s,60.)*.22); if(uEnv<.5) c+=uSC*(smoothstep(.9994,.9998,s)*18.+pow(s,900.)*2.);
      if(uNoche>.5){ vec2 q=d.xz/(d.y+.35)*70.; float e=h21(floor(q)); vec2 f=fract(q)-.5; c+=step(.985,e)*smoothstep(.22,.0,length(f))*(.5+.5*sin(uT*2.+e*900.))*vec3(.9,.95,1.)*smoothstep(.05,.3,d.y)*1.6; }
      if(d.y>.01){ vec2 q=d.xz/(d.y+.14)*1.15+vec2(uT*.006,uT*.003); float n=fbm(q)+.35*fbm(q*3.1+4.); float k=smoothstep(1.02-uNub*.62,1.22-uNub*.42,n+.12); float n2=fbm(q+uSD.xz*.16)+.35*fbm(q*3.1+4.+uSD.xz*.3); float luz=clamp(.62+(n-n2)*2.6,0.,1.); vec3 nc=mix(uN2,uN1,luz)+uSC*pow(s,14.)*.35; c=mix(c,nc,k*smoothstep(.01,.17,d.y)*.94); }
      if(d.y<0.) c=mix(uH,uH*vec3(.42,.46,.36),smoothstep(0.,-.18,d.y));
      gl_FragColor=vec4(c,1.); }`;
  G.iniciar = function (cv) {
    ren = G.ren = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.info.autoReset = false;
    esc = G.esc = new T.Scene(); esc.fog = new T.FogExp2('#cfdde6', 0.006); cam = G.cam = new T.PerspectiveCamera(46, 1, 0.08, 900);
    const u = { uA: { value: new T.Color() }, uM: { value: new T.Color() }, uH: { value: new T.Color() }, uN1: { value: new T.Color() }, uN2: { value: new T.Color() }, uSD: uni.solD, uSC: { value: new T.Color() }, uNub: { value: 0.5 }, uT: uni.t, uNoche: { value: 0 }, uEnv: { value: 0 } };
    domo = new T.Mesh(new T.SphereGeometry(800, 32, 20), new T.ShaderMaterial({ uniforms: u, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: CIELO_F })); domo.frustumCulled = false; domo.renderOrder = -10; esc.add(domo);
    sol = G.sol = new T.DirectionalLight('#fff', 3); sol.castShadow = true; const s = sol.shadow; s.mapSize.set(2048, 2048); s.camera.near = 1; s.camera.far = 140; s.bias = -0.0004; s.normalBias = 0.035; s.radius = 2.2; esc.add(sol, sol.target); pm = new T.PMREMGenerator(ren);
  };
  G.clima = function (c) {
    const A = CLIMA[c], u = domo.material.uniforms; u.uA.value.set(A.alto); u.uM.value.set(A.medio); u.uH.value.set(A.hor); u.uN1.value.set(A.nc[0]); u.uN2.value.set(A.nc[1]); u.uSC.value.set(A.sol).multiplyScalar(A.noche ? 0.5 : c === 'lluvia' ? 0.1 : 1); u.uNub.value = A.nubes; u.uNoche.value = A.noche ? 1 : 0;
    uni.solD.value.set(...A.pos).normalize(); uni.solC.value.set(A.sol).multiplyScalar(A.i * 0.3); sol.color.set(A.sol); sol.intensity = A.i; esc.fog.color.set(A.niebla); esc.fog.density = A.d; ren.toneMappingExposure = A.exp; uni.viento.value = c === 'lluvia' ? 1.9 : 1;
    const e = new T.Scene(), d = domo.clone(); e.add(d); u.uEnv.value = 1; const n = pm.fromScene(e, 0, 1, 1000); u.uEnv.value = 0; if (envRT) envRT.dispose(); envRT = n; esc.environment = n.texture; esc.environmentIntensity = A.env; G.actual = c;
  };
  G.sombra = function (x, z, R) { const d = uni.solD.value, q = R * 2 / sol.shadow.mapSize.x, tx = Math.round(x / q / 4) * q * 4, tz = Math.round(z / q / 4) * q * 4; sol.target.position.set(tx, 0, tz); sol.position.set(tx + d.x * 60, d.y * 60, tz + d.z * 60); const c = sol.shadow.camera; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); } };
  const GRADO = { uniforms: { tDiffuse: { value: null }, uV: { value: 0.22 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float uV;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;float l=dot(c.rgb,vec3(.3,.59,.11));c.rgb=mix(vec3(l),c.rgb,1.08);c.rgb*=1.-dot(q,q)*uV*2.;gl_FragColor=c;}' };
  // nivel 0: sin postproceso · 1: brillo y bordes suaves · 2: todo, con oclusión de ambiente
  G.calidad = function (n, w, h, pr) {
    nivel = G.nivel = n; ren.setPixelRatio(pr); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const ms = n === 2 ? 2048 : n ? 1536 : 1024; if (sol.shadow.mapSize.x !== ms) { sol.shadow.mapSize.set(ms, ms); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } }
    if (comp) { comp.passes.forEach(p => p.dispose && p.dispose()); comp.dispose(); comp = null; ao = null; } if (!n) return;
    comp = new T.EffectComposer(ren, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: n === 1 ? 4 : 0 })); comp.setPixelRatio(pr); comp.setSize(w, h);
    if (n === 2) { ao = new T.N8AOPass(esc, cam, w, h); Object.assign(ao.configuration, { aoRadius: 1.1, distanceFalloff: 0.9, intensity: 2.6, halfRes: true, gammaCorrection: false, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 8 }); ao.configuration.color = new T.Color('#0c120a'); comp.addPass(ao); } else comp.addPass(new T.RenderPass(esc, cam));
    bloom = new T.UnrealBloomPass(new T.Vector2(w / 2, h / 2), 0.1, 0.55, 1.35); comp.addPass(bloom); comp.addPass(new T.OutputPass()); if (n === 2) comp.addPass(new T.SMAAPass()); comp.addPass(new T.ShaderPass(GRADO));
  };
  G.pintar = function (c) { ren.info.reset(); domo.position.copy((c || cam).position); if (c || !comp) { ren.render(esc, c || cam); return; } comp.render(); };

  // ------------------------------------------------------------ pasto
  // Mapa fino de estado (0.1 m): R altura · G tierra · B raya · A humedad. Las hojas y el suelo leen el mismo mapa.
  const PAR = 0.5; let geoHoj = null;
  // Cada parche lleva un colchón de follaje (rejilla que sigue la altura del mapa) y encima las hojas sueltas:
  // así nunca se ve la tierra y el corte de la podadora deja un escalón nítido.
  function hojas() {
    if (geoHoj) return geoHoj; const p = [], b = [], I = [], r = MV.rng(8), N = 170, C = [];
    for (let i = 0; i < N; i++) { const x = r() * PAR - PAR / 2, z = r() * PAR - PAR / 2, an = r() * 2 * PI, le = 0.1 + r() * 0.6, az = r(), k = p.length / 3; [[-1, 0], [1, 0], [-0.82, 0.5], [0.82, 0.5], [0, 1]].forEach(q => { p.push(x, q[1], z); b.push(q[0], an, le, az); }); I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); }
    [5, 5, 2].forEach(n => { const o = p.length / 3, q = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { p.push((i / n - 0.5) * PAR, 0, (j / n - 0.5) * PAR); b.push(9, 0, 0, 0.5); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, c = a + n + 1; q.push(a, c, a + 1, a + 1, c, c + 1); } C.push(q); });
    const P = new T.Float32BufferAttribute(p, 3), B = new T.Float32BufferAttribute(b, 4); geoHoj = [[1, 1], [0.4, 1.7], [0.12, 3.2]].map(([f, a], i) => ({ P, B, I: new T.Uint16BufferAttribute(C[i].concat(I.slice(0, Math.floor(N * f) * 9)), 1), a })); return geoHoj;
  }
  const VPASTO = `attribute vec4 aB;attribute vec4 iP;uniform sampler2D uE;uniform vec4 uR;uniform float uT,uV,uAn;uniform vec3 uJ;uniform vec3 uCa,uCb,uCc;varying vec3 vCol;varying vec3 vCo;
`+ RUIDO + `vec3 pP;vec3 pN;
    float alt(vec2 q){ return texture2D(uE,(q-uR.xy)/uR.zw).r; }
    void hacer(){
      float ca=cos(iP.z),sa=sin(iP.z); vec2 ra=iP.xy+vec2(ca*position.x-sa*position.z,sa*position.x+ca*position.z); float mac=fbm(ra*.33);
      vec2 des=(vec2(vn(ra*2.3),vn(ra*2.3+31.))-.5)*.3; vec4 e=texture2D(uE,(ra-uR.xy)/uR.zw); float tie=texture2D(uE,(ra+des-uR.xy)/uR.zw).g; float h=e.r; float alto=smoothstep(.07,.14,h); float ry=(e.b*2.-1.)*(1.-alto);
      vec3 base=mix(uCb,uCa,clamp(mac*1.5-.25,0.,1.));
      if(aB.x>5.){ // colchón
        float s=.62*(.88+.3*vn(ra*5.))*step(.012,h)*step(tie,.5); float k=.1; vec2 g=vec2(alt(ra+vec2(k,0.))-alt(ra-vec2(k,0.)),alt(ra+vec2(0.,k))-alt(ra-vec2(0.,k)))*s/(2.*k);
        pP=vec3(ra.x,h*s-.004-.2*step(.5,tie)-.2*step(h,.012),ra.y); pN=normalize(vec3(-g.x,1.,-g.y)); vCo=vec3(ra,1.); vCol=mix(base*vec3(.98,.96,.82),uCb*.56,alto)*(1.+ry*.16)*mix(1.,.5,clamp(length(g)*.45,0.,1.)); return; }
      float hay=step(tie,.45+.3*(aB.w-.5))*step(.012,h); float an=aB.y+iP.z; float H=h*(.7+.5*aB.w)*(.88+.26*mac)*hay; float esp=alto*step(.965,aB.w); H*=1.+esp*.3; float t=position.y;
      vec2 dir=vec2(cos(an),sin(an)); vec2 lad=vec2(-dir.y,dir.x); float anc=(.0034+.0013*alto)*uAn*(1.-t*.25)*mix(1.,.6,esp)*(t>.9?0.:1.);
      float cur=(aB.z*(.6+.4*alto))*t*t*H; vec2 pos=ra+dir*cur+lad*aB.x*anc*hay; pos.y+=ry*t*H*.6;
      float on=sin(uT*1.3+ra.x*.42+ra.y*.31)*.5+sin(uT*2.3+ra.y*1.1+ra.x*.7)*.2+.2; pos+=vec2(.9,.4)*on*uV*.16*t*t*H;
      vec2 dj=ra-uJ.xz; float dd=length(dj); float pu=smoothstep(.5,.12,dd)*(.3+.7*alto); pos+=dj/max(dd,.05)*pu*.4*t*H; pP=vec3(pos.x,H*t*(1.-.18*aB.z*t)*(1.-pu*.4),pos.y); pN=normalize(vec3(dir.x*.24,1.,dir.y*.24+ry*.34));
      base=mix(base,mix(uCb*.86,uCc,smoothstep(.3,1.,t)*(.22+.34*aB.w)),alto); base*=(.9+.2*fract(aB.w*17.7))*(1.+ry*.16); base=mix(base,vec3(.46,.42,.22),step(.97,fract(aB.w*37.3))*.4); if(esp>.5) base=mix(base,vec3(.52,.48,.29),smoothstep(.5,.95,t)*.7);
      vCo=vec3(ra,0.); vCol=base*mix(mix(.8,.48,alto),mix(1.16,1.,alto),smoothstep(0.,.85,t)); }
`;
  function matHojas(R) {
    const m = new T.MeshStandardMaterial({ roughness: 0.82, side: T.DoubleSide, envMapIntensity: 0.8 });
    sinVoltear(m, 0.4, s => { Object.assign(s.uniforms, R, { uCe: { value: G.tex('cesped', true) } }); s.vertexShader = VPASTO + s.vertexShader.replace('#include <beginnormal_vertex>', 'hacer(); vec3 objectNormal=pN;').replace('#include <begin_vertex>', 'vec3 transformed=pP;'); s.fragmentShader = 'varying vec3 vCol;varying vec3 vCo;uniform sampler2D uCe;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vCol; if(vCo.z>.5){ float lu=dot(texture2D(uCe,vCo.xy*.9).rgb,vec3(.3,.6,.1))*4.2; diffuseColor.rgb*=.42+lu*.62; }'); }, 'pasto'); return m;
  }
  // zonas: lista de parches [x, z]; est: textura de estado con origen y tamaño
  class Pasto {
    constructor(est, x0, z0, w, h, parches, col) {
      const C = col.map(c => new T.Color(c)); this.uA = { value: 1 }; this.R = { uE: { value: est }, uR: { value: new T.Vector4(x0, z0, w, h) }, uT: uni.t, uV: uni.viento, uJ: uni.jug, uCa: { value: C[0] }, uCb: { value: C[1] }, uCc: { value: C[2] } }; this.g = new T.Group(); this.tro = []; const L = hojas(), D = {}, r = MV.rng(4);
      parches.forEach(p => { const k = Math.floor(p[0] / 5) + ',' + Math.floor(p[1] / 5); (D[k] || (D[k] = [])).push(p[0], p[1], Math.floor(r() * 4) * PI / 2, r() * 40); });
      this.mats = L.map(q => matHojas(Object.assign({}, this.R, { uAn: { value: q.a } })));
      for (const k in D) { const a = new T.InstancedBufferAttribute(new Float32Array(D[k]), 4), q = k.split(',').map(v => v * 5 + 2.5), S = new T.Sphere(new T.Vector3(q[0], 0.3, q[1]), 4); const gs = L.map(l => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', l.P); g.setAttribute('aB', l.B); g.setAttribute('iP', a); g.setIndex(l.I); g.instanceCount = D[k].length / 4; g.boundingSphere = S; return g; }), m = new T.Mesh(gs[0], this.mats[0]); m.receiveShadow = true; m.userData.cannotReceiveAO = true; this.g.add(m); this.tro.push({ m, gs, x: q[0], z: q[1] }); }
    }
    ver(c) { const p = c.position, e = [0.36, 0.5, 1][G.nivel || 0]; for (const t of this.tro) { const d = Math.hypot(t.x - p.x, t.z - p.z, p.y * 0.8), i = d < 8 * e ? 0 : d < 18 * e ? 1 : 2; t.m.visible = d < 85 * e; if (t.m.geometry !== t.gs[i]) { t.m.geometry = t.gs[i]; t.m.material = this.mats[i]; } } }
    destruir() { this.tro.forEach(t => t.gs.forEach(g => g.dispose())); this.mats.forEach(m => m.dispose()); }
  }
  G.Pasto = Pasto; G.PAR = PAR;
  // Suelo que mezcla césped, tierra seca y tierra mojada según el mismo mapa.
  G.matSuelo = function (est, x0, z0, w, h, col) {
    const m = new T.MeshStandardMaterial({ roughness: 0.95, map: G.tex('cesped', true), normalMap: G.tex('tierra_n'), envMapIntensity: 0.8 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { uE: { value: est }, uR: { value: new T.Vector4(x0, z0, w, h) }, uTi: { value: G.tex('tierra', true) }, uCa: { value: new T.Color(col[0]) }, uCb: { value: new T.Color(col[1]) } });
      s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader = 'varying vec2 vW;uniform sampler2D uE,uTi;uniform vec4 uR;uniform vec3 uCa,uCb;float gTi,gMo;\n' + RUIDO + s.fragmentShader.replace('#include <map_fragment>', 'vec2 des=(vec2(vn(vW*2.3),vn(vW*2.3+31.))-.5)*.3; vec4 e=texture2D(uE,(vW+des-uR.xy)/uR.zw); float mac=fbm(vW*.33); gTi=smoothstep(.34,.62,e.g+(vn(vW*7.)-.5)*.34); gMo=e.a; vec3 ce=texture2D(map,vW*.45).rgb; float lu=dot(ce,vec3(.3,.6,.1))*4.2; vec3 cg=mix(uCb,uCa,clamp(mac*1.5-.25,0.,1.))*(.28+lu*.62)*(1.+(e.b*2.-1.)*.09); cg*=mix(1.,.5,smoothstep(.07,.14,texture2D(uE,(vW-uR.xy)/uR.zw).r)); vec3 ct=texture2D(uTi,vW*.62).rgb*vec3(1.35,1.62,1.36)*(.8+.5*fbm(vW*1.3)); ct*=mix(1.,.42,gMo); diffuseColor.rgb=mix(cg,ct,gTi);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.97,mix(.95,.5,gMo),gTi);').replace('#include <normal_fragment_maps>', '#ifdef USE_NORMALMAP_TANGENTSPACE\n vec3 mapN=texture2D(normalMap,vW*.62).xyz*2.-1.; mapN.xy*=mix(.35,1.2,gTi); normal=normalize(tbn*mapN);\n#endif'); };
    return m;
  };
  // Terreno de afuera: césped con manchas amplias para que no se note la repetición.
  G.matCampo = function (col, seco) {
    const m = new T.MeshStandardMaterial({ roughness: 1, map: G.tex('cesped', true), envMapIntensity: 0.8 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTi: { value: G.tex('pradera', true) }, uCa: { value: new T.Color(col[0]) }, uCb: { value: new T.Color(col[1]) }, uSe: { value: seco || 0 } }); s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = 'varying vec2 vW;uniform sampler2D uTi;uniform vec3 uCa,uCb;uniform float uSe;\n' + RUIDO + s.fragmentShader.replace('#include <map_fragment>', 'float mac=fbm(vW*.33),ma2=fbm(vW*.045+9.); vec3 ce=texture2D(map,vW*.45).rgb; float lu=dot(ce,vec3(.3,.6,.1))*4.2; vec3 cg=mix(uCb,uCa,clamp(mac*1.5-.25,0.,1.))*(.3+lu*.6)*(.75+ma2*.5); vec3 cp=texture2D(uTi,vW*.21).rgb*1.15; diffuseColor.rgb=mix(cg,cp,clamp(smoothstep(.42,.7,ma2+mac*.25)*.55+uSe,0.,1.));'); }; return m;
  };
  G.textura = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };
})();
