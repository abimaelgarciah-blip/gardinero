/* Mano Verde · el jardín de un cliente: se genera a partir de una semilla,
   guarda el estado de cada tramo de pasto y responde a las herramientas. */
(function () {
  'use strict';
  const T = THREE, M = MV.M, PI = Math.PI;
  const CS = 0.7; // tamaño de cada tramo de pasto
  // tipos de tramo
  const NADA = 0, ALTO = 1, CORTO = 2, TIERRA = 3, SEMBRADO = 4, CRECE = 5;
  MV.TIPO = { NADA, ALTO, CORTO, TIERRA, SEMBRADO, CRECE };

  MV.AMBIENTE = {
    sol: { cielo: ['#58b4ea', '#c9ecf7'], sol: '#fff1cf', i: 2.7, hemi: ['#e2f4ff', '#8fb56a', 1.75], pos: [16, 26, 12] },
    tarde: { cielo: ['#5f8fd0', '#ffcf9a'], sol: '#ffc987', i: 2.8, hemi: ['#ffe9d2', '#a99a62', 1.5], pos: [24, 15, 10] },
    lluvia: { cielo: ['#7d97a8', '#c3d2d6'], sol: '#e2edf2', i: 1.2, hemi: ['#dceaf0', '#7d9a78', 2.0], pos: [8, 26, 8] },
    noche: { cielo: ['#141c4a', '#46539a'], sol: '#a9b8ff', i: 1.35, hemi: ['#8f9df0', '#3a4f58', 1.45], pos: [-14, 24, 12] }
  };
  const PASTO = [ // alto, raya clara, raya oscura, tierra de afuera, calle, banqueta
    ['#4f8f2c', '#8fd052', '#79bf43', '#86bb58', '#6c7177', '#d2cdc1'],
    ['#5a8a2f', '#9cc954', '#86b645', '#c9b071', '#a8917a', '#d9b48c'],
    ['#46903a', '#86d65f', '#6fc44d', '#8cc46a', '#5f666d', '#e3e2dc'],
    ['#4c8a3f', '#8cc763', '#77b551', '#8fb573', '#a39d8d', '#c4beae'],
    ['#2f8a35', '#74cf4d', '#5dbb3e', '#4f9e4a', '#a5855a', '#b9986a'],
    ['#458f34', '#8ddb5d', '#74c84b', '#83bd60', '#b8ad9a', '#e6dfcf']
  ];
  const FLORES = [
    [['margarita', '#ffffff', '#ffc62e'], ['tulipan', '#ff5f6d', '#ffa1a8'], ['tulipan', '#ffcf33', '#ffe38a']],
    [['racimo', '#e0338f', '#ff86c5'], ['dalia', '#ff8a1f', '#ffc14d'], ['margarita', '#ffd23f', '#a34a1f']],
    [['espiga', '#8f78e0', '#c3b2f7'], ['margarita', '#ffffff', '#8fb7ff'], ['racimo', '#6fa9f2', '#c0daff']],
    [['dalia', '#ffb3d1', '#ffe0ec'], ['tulipan', '#6a5fe0', '#b0a8ff'], ['margarita', '#ffffff', '#f29bbd']],
    [['orquidea', '#ff6fae', '#ffd23f'], ['ave', '#ff8a12', '#3a55e0'], ['estrella', '#ff3f4f', '#ffd84a']],
    [['rosa', '#e8304f', '#ff7d92'], ['rosa', '#ffe9ef', '#ffffff'], ['espiga', '#4f6fe6', '#a9bbff']]
  ];
  const ARBOLES = [['redondo', 'redondo', 'pino'], ['jacaranda', 'cipres', 'redondo'], ['palma', 'palma', 'redondo'], ['cerezo', 'cerezo', 'bambu'], ['ceiba', 'palma', 'palma'], ['cipres', 'redondo', 'cipres']];

  // ---------------------------------------------- piezas que comparten los mundos
  const uni = MV.uni = { t: { value: 0 }, jug: { value: new T.Vector3(0, 0, 0) } };
  function matPasto() {
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.uT = uni.t; s.uniforms.uJ = uni.jug;
      s.vertexShader = 'uniform float uT;uniform vec3 uJ;\n' + s.vertexShader.replace('#include <begin_vertex>',
        `vec3 transformed=vec3(position);
         #ifdef USE_INSTANCING
         vec3 raiz=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]);
         float alt=position.y*position.y*instanceMatrix[1][1];
         transformed.x+=(sin(uT*1.7+raiz.x*.55+raiz.z*.4)*.13+sin(uT*3.1+raiz.z*1.3)*.05)*alt;
         vec2 dj=raiz.xz-uJ.xz;float dd=length(dj);
         vec2 emp=dj/max(dd,.05)*smoothstep(1.5,.2,dd)*.75*alt;
         transformed.xz+=emp;
         #endif`);
    };
    return m;
  }
  let geoPasto = null, geoHojas = null, _matP = null;
  function mata() { // mata de pasto: 11 hojas curvas
    if (geoPasto) return geoPasto;
    const p = [], n = [], c = [], r = MV.rng(5), osc = new T.Color('#a3b98a'), cla = new T.Color('#ffffff');
    for (let i = 0; i < 11; i++) {
      const x = (r() - 0.5) * 0.74, z = (r() - 0.5) * 0.74, an = r() * PI, w = 0.05 + r() * 0.035, h = 0.72 + r() * 0.42, dx = (r() - 0.5) * 0.36, dz = (r() - 0.5) * 0.36;
      const cx = Math.cos(an) * w, cz = Math.sin(an) * w, mx = x + dx * 0.35, mz = z + dz * 0.35, my = h * 0.55;
      const q = [[x - cx, 0, z - cz, 0], [x + cx, 0, z + cz, 0], [mx + cx * 0.8, my, mz + cz * 0.8, 0.6], [mx - cx * 0.8, my, mz - cz * 0.8, 0.6], [x + dx, h, z + dz, 1]];
      [[0, 1, 2], [0, 2, 3], [3, 2, 4]].forEach(f => f.forEach(k => { const v = q[k]; p.push(v[0], v[1], v[2]); n.push(0, 1, 0); const e = osc.clone().lerp(cla, v[3]); c.push(e.r, e.g, e.b); }));
    }
    geoPasto = new T.BufferGeometry();
    geoPasto.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geoPasto.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); geoPasto.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return geoPasto;
  }
  function monton() {
    if (geoHojas) return geoHojas;
    const g = new M.Geo(), r = MV.rng(9);
    for (let i = 0; i < 9; i++) g.caja('#ffffff', 0.2, 0.03, 0.15, (r() - 0.5) * 0.66, 0.05 + r() * 0.16, (r() - 0.5) * 0.66, (r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9);
    return (geoHojas = g.geo());
  }

  // Alrededores: calle, casas vecinas, árboles y cerros. Los usan el jardín y el vivero.
  MV.alrededores = function (g, z, W, H, r, sinCasas) {
    const P = PASTO[z];
    g.caja(P[3], 260, 0.4, 260, 0, -0.48, 0); g.caja(P[5], 200, 0.12, 2.6, 0, -0.1, H / 2 + 1.9); g.caja(P[4], 200, 0.1, 7, 0, -0.12, H / 2 + 6.7); g.caja(P[5], 200, 0.12, 2.4, 0, -0.1, H / 2 + 11.4);
    for (let i = -14; i < 15; i++) { if (z === 0 || z === 2) g.caja('#f3e9b8', 1.6, 0.02, 0.16, i * 5, -0.015, H / 2 + 6.7); else for (let k = 0; k < 3; k++) g.caja(i % 2 ? P[5] : P[3], 1.4, 0.03, 0.8, i * 5 + r() * 3, -0.025, H / 2 + 4.4 + k * 2.2); }
    const arb = (x, zz, e) => g.en(x, -0.05, zz, r() * 6, e || 0.9 + r() * 0.5, () => M.arbol[ARBOLES[z][Math.floor(r() * 3)]](g, r));
    if (!sinCasas) {
      g.en(-W / 2 - 15, 0, -H / 2 + 5, 0, 1, () => M.casa[z](g, r)); g.en(W / 2 + 15, 0, -H / 2 + 5, 0, 1, () => M.casa[z](g, r));
      [-22, 0, 22].forEach(x => g.en(x + r() * 4, 0, H / 2 + 21, PI, 1, () => M.casa[z](g, r)));
    }
    for (let i = 0; i < 9; i++) arb((i - 4) * 9 + r() * 4, -H / 2 - 6 - r() * 9, 1.2 + r() * 0.5);
    for (let i = 0; i < 4; i++) { arb(-W / 2 - 5.5 - r() * 2, -H / 2 + i * H / 3.2); arb(W / 2 + 5.5 + r() * 2, -H / 2 + i * H / 3.2); }
    for (let i = 0; i < 6; i++) arb((i - 2.5) * 12 + 5 + r() * 2, H / 2 + 14 + r());
    const CE = [['#8cc774', '#7bb968'], ['#d39a6a', '#c2875a'], ['#8fc7b0', '#7ab6a2'], ['#7fae9a', '#93bfae'], ['#3f8f58', '#57a468'], ['#9ccf8a', '#86bf78']][z];
    for (let i = 0; i < 12; i++) { const an = i / 12 * PI * 2 + r() * 0.3, d = 95 + r() * 18; if (z === 3 || z === 1) g.cono(CE[i % 2], 24 + r() * 14, 16 + r() * 16, Math.cos(an) * d, -1, Math.sin(an) * d, 7); else g.bola(CE[i % 2], 24 + r() * 10, Math.cos(an) * d, -4, Math.sin(an) * d, 1.3, 0.5, 1); }
  };

  class Jardin {
    constructor(trab, semilla, curso) {
      this.trab = trab; this.semilla = semilla; this.esJardin = true;
      const r = MV.rng(semilla); this.r = r; this.z = trab.z;
      const W = trab.W, H = trab.H; this.W = W; this.H = H;
      this.nx = Math.floor(W / CS); this.nz = Math.floor(H / CS); this.x0 = -this.nx * CS / 2; this.z0 = -this.nz * CS / 2;
      const N = this.nx * this.nz; this.N = N;
      this.tipo = new Uint8Array(N).fill(ALTO); this.hoja = new Uint8Array(N); this.raya = new Uint8Array(N);
      this.crec = new Float32Array(N); this.hA = new Float32Array(N); this.hO = new Float32Array(N); this.vivas = new Set();
      this.group = new T.Group(); this.objs = []; this.rects = []; this.circ = []; this.drops = []; this.anim = [];
      this.tot = {}; this.hecho = {}; Object.keys(MV.TAREAS).forEach(k => { this.tot[k] = 0; this.hecho[k] = 0; });
      const cl = r(); this.clima = trab.id === '0-0' ? 'sol' : cl < 0.55 ? 'sol' : cl < 0.75 ? 'tarde' : cl < 0.88 ? 'lluvia' : 'noche';
      this.generar(); this.contar(); this.construir();
      this.trabajoTotal = Object.values(this.tot).reduce((a, b) => a + b, 0); this.trabajoHecho = 0; this.sorpresas = [];
      const nS = 1 + Math.floor(r() * 2.4); for (let i = 0; i < nS; i++) this.sorpresas.push(Math.floor(this.trabajoTotal * (0.12 + 0.8 * r())));
      this.inicial = curso || null;
    }
    // ---- cuadrícula
    ix(x, z) { const i = Math.floor((x - this.x0) / CS), j = Math.floor((z - this.z0) / CS); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
    cx(k) { return this.x0 + (k % this.nx + 0.5) * CS; }
    cz(k) { return this.z0 + (Math.floor(k / this.nx) + 0.5) * CS; }
    enRadio(x, z, R, f) {
      const i0 = Math.max(0, Math.floor((x - R - this.x0) / CS)), i1 = Math.min(this.nx - 1, Math.floor((x + R - this.x0) / CS));
      const j0 = Math.max(0, Math.floor((z - R - this.z0) / CS)), j1 = Math.min(this.nz - 1, Math.floor((z + R - this.z0) / CS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = this.x0 + (i + 0.5) * CS - x, dz = this.z0 + (j + 0.5) * CS - z; if (dx * dx + dz * dz <= R * R) f(j * this.nx + i); }
    }
    vaciar(x0, z0, x1, z1) { for (let k = 0; k < this.N; k++) { const x = this.cx(k), z = this.cz(k); if (x > x0 - 0.2 && x < x1 + 0.2 && z > z0 - 0.2 && z < z1 + 0.2) this.tipo[k] = NADA; } }
    libre(x, z, R) {
      if (Math.abs(x) > this.W / 2 - R - 0.2 || Math.abs(z) > this.H / 2 - R - 0.2) return false;
      if (this.ocup.some(o => x > o[0] - R && x < o[2] + R && z > o[1] - R && z < o[3] + R)) return false;
      return !this.ocupC.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + R);
    }
    lugar(R, intentos) { const r = this.r; for (let i = 0; i < (intentos || 60); i++) { const x = (r() - 0.5) * this.W, z = (r() - 0.5) * this.H; if (this.libre(x, z, R)) return [x, z]; } return null; }

    generar() {
      const r = this.r, t = this.trab, W = this.W, H = this.H, z = this.z, D = new M.Geo(); this.D = D; this.ocup = []; this.ocupC = [];
      const pide = k => t.tareas.includes(k), PC = PASTO[z];
      // casa al fondo
      const cg = new M.Geo(), vuelta = MV.rng(z * 100 + t.j * 7 + 3); let info; cg.en(0, 0, 0, 0, 1, () => { info = M.casa[z](cg, vuelta); });
      const hx = z === 5 ? 0 : (r() - 0.5) * Math.max(0, W - info.w - 5), hz = -H / 2 + info.d / 2 + 1.2 - info.oz * 0.2; this.casa = info;
      const cm = cg.malla(); cm.position.set(hx, 0, hz); this.group.add(cm); this.casaBox = [hx - info.w / 2, hz - info.d / 2, hx + info.w / 2, hz + info.d / 2 , info.h];
      const fz = hz + info.d / 2 + info.oz * 0.45; this.casaBox[3] = fz;
      this.rects.push([this.casaBox[0], this.casaBox[1], this.casaBox[2], fz]); this.ocup.push([this.casaBox[0], this.casaBox[1], this.casaBox[2], fz + 0.3]); this.vaciar(this.casaBox[0], this.casaBox[1], this.casaBox[2], fz);
      // camino de la puerta al portón
      const gx = hx + info.px; this.gx = gx; const an = z === 5 ? 1.5 : 0.95; this.ocup.push([gx - an, fz, gx + an, H / 2]); this.vaciar(gx - an, fz, gx + an, H / 2);
      const CAM = [['#d9d3c5', '#cbc4b4'], ['#c9764a', '#d98a5c'], ['#e6e4de', '#d6d4cd'], ['#a8a59a', '#99968a'], ['#a87848', '#966a3e'], ['#efe6d2', '#e0d3b8']][z];
      for (let zz = fz + 0.4, i = 0; zz < H / 2 + 0.5; zz += 0.98, i++) {
        if (z === 3) { D.cil(CAM[i % 2], 0.58, 0.62, 0.1, gx + (i % 2 ? 0.22 : -0.22), 0, zz, 7, 0, i); }
        else if (z === 1 || z === 5) for (let k = -1; k < 2; k++) D.caja(CAM[(i + k + 2) % 2], an * 0.64, 0.08, 0.92, gx + k * an * 0.67, 0, zz);
        else D.caja(CAM[i % 2], an * 1.94, 0.08, 0.9, gx + (z === 4 ? (r() - 0.5) * 0.15 : 0), 0, zz, 0, z === 4 ? (r() - 0.5) * 0.08 : 0);
      }
      // cerca con portón
      const post = (x, zz, ry) => D.en(x, 0, zz, ry, 1, () => M.poste[z](D));
      for (let x = -W / 2 + 0.5; x < W / 2; x += 1) { post(x, -H / 2, 0); if (Math.abs(x - gx) > 1.9) post(x, H / 2, 0); }
      for (let zz = -H / 2 + 0.5; zz < H / 2; zz += 1) { post(-W / 2, zz, PI / 2); post(W / 2, zz, PI / 2); }
      this.rects.push([-W / 2, H / 2 - 0.15, gx - 1.45, H / 2 + 0.15], [gx + 1.45, H / 2 - 0.15, W / 2, H / 2 + 0.15]);
      // jardineras junto a la casa y a los costados
      this.camas = [];
      const cama = (x, zz, w, d) => {
        const b = ['#f3efe6', '#c25b36', '#8f9aa0', '#8d8a80', '#7a5233', '#e8e3d6'][z];
        if (this.ocup.some(o => x - w / 2 < o[2] && x + w / 2 > o[0] && zz - d / 2 < o[3] - 0.32 && zz + d / 2 > o[1])) return;
        D.caja(b, w, 0.26, d, x, 0, zz); D.caja('#6b4a30', w - 0.24, 0.06, d - 0.24, x, 0.24, zz); this.camas.push([x, zz, w, d]); this.ocup.push([x - w / 2, zz - d / 2, x + w / 2, zz + d / 2]); this.vaciar(x - w / 2, zz - d / 2, x + w / 2, zz + d / 2);
      };
      const izq = gx - an - this.casaBox[0], der = this.casaBox[2] - gx - an;
      if (izq > 2.4) cama(this.casaBox[0] + izq / 2 - 0.1, fz + 0.75, izq - 0.7, 1.15); if (der > 2.4) cama(gx + an + der / 2 + 0.1, fz + 0.75, der - 0.7, 1.15);
      if (z === 5) { [-1, 1].forEach(s => { cama(gx + s * 3.1, H / 2 - 5, 2.4, 2.4); cama(gx + s * 3.1, H / 2 - 9.5, 2.4, 2.4); }); }
      else { cama(-W / 2 + 0.95, H * 0.12, 1.15, H * 0.3); if (t.flores > 9) cama(W / 2 - 0.95, H * 0.16, 1.15, H * 0.3); }
      // elementos propios de la zona
      const pon = (w, d, f, redondo) => { for (let i = 0; i < 80; i++) { const x = (r() - 0.5) * (W - w - 2), zz = fz + 1.5 + d / 2 + r() * Math.max(0.1, H / 2 - fz - d - 2.6); if (!this.libre(x, zz, Math.max(w, d) / 2 + 0.25)) continue;
        f(x, zz); if (redondo) { this.circ.push([x, zz, w / 2]); this.ocupC.push([x, zz, w / 2 + 0.15]); this.enRadio(x, zz, w / 2 + 0.2, k => this.tipo[k] = NADA); } else { this.rects.push([x - w / 2, zz - d / 2, x + w / 2, zz + d / 2]); this.ocup.push([x - w / 2, zz - d / 2, x + w / 2, zz + d / 2]); this.vaciar(x - w / 2, zz - d / 2, x + w / 2, zz + d / 2); } return true; } return false; };
      const pd = f => (x, zz) => D.en(x, 0, zz, 0, 1, () => f(D));
      if (z === 0) { pon(2, 0.8, pd(M.banca)); D.en(gx + 1.9, 0, H / 2 + 0.7, 0, 1, () => M.buzon(D)); }
      if (z === 1) { pon(3.4, 3.4, pd(M.fuente), true); pon(2, 0.8, pd(M.banca)); }
      if (z === 2) { pon(6.4, 3.8, (x, zz) => { D.caja('#e6e4de', 6.4, 0.16, 3.8, x, 0, zz); D.caja('#4fc3e8', 5.4, 0.04, 2.8, x, 0.15, zz); D.caja('#8fe0f5', 1.6, 0.045, 0.2, x - 1, 0.152, zz + 0.5); D.caja('#8fe0f5', 1.2, 0.045, 0.16, x + 1.3, 0.152, zz - 0.6); D.caja('#ffffff', 0.9, 0.08, 0.5, x - 2.9, 0.4, zz); }); pon(3.2, 2.2, pd(M.sombrilla)); }
      if (z === 3) { pon(5, 5, (x, zz) => { for (let i = 0; i < 14; i++) { const q = i / 14 * PI * 2; D.bola(i % 2 ? '#a8a59a' : '#8f8c80', 0.42, x + Math.cos(q) * 2.25, 0.1, zz + Math.sin(q) * 2.25, 1, 0.7, 1, 0); } D.cil('#4aa5b5', 2.2, 2.2, 0.08, x, 0.04, zz, 16); for (let i = 0; i < 4; i++) { D.cil('#4f9f56', 0.32, 0.32, 0.03, x + Math.cos(i * 2) * 1.2, 0.12, zz + Math.sin(i * 2) * 1.2, 8); D.bola(i % 2 ? '#ff7a2f' : '#ffffff', 0.14, x + Math.cos(i * 2 + 1) * 0.9, 0.12, zz + Math.sin(i * 2 + 1) * 0.9, 2, 0.4, 0.8, 0); } }, true); for (let i = 0; i < 3; i++) pon(0.9, 0.9, pd(M.farol), true); }
      if (z === 4) { pon(4, 4, (x, zz) => { D.cil('#4fb9c9', 1.9, 1.9, 0.07, x, 0.02, zz, 14); for (let i = 0; i < 11; i++) { const q = i / 11 * PI * 2; D.bola('#7d8a72', 0.45, x + Math.cos(q) * 1.9, 0.12, zz + Math.sin(q) * 1.9, 1, 0.8, 1, 0); } D.bola('#6f7d66', 1, x, 0.6, zz - 1.7, 1.3, 1.1, 0.7); D.caja('#bfeaf2', 0.6, 1.4, 0.1, x, 0.05, zz - 1.02); }, true); for (let i = 0; i < 4; i++) pon(0.6, 0.6, pd(M.antorcha), true); }
      if (z === 5) { pon(3.4, 3.4, pd(M.fuente), true); for (let i = 0; i < 4; i++) pon(1.2, 1.2, pd(M.estatua), true); pon(2, 0.8, pd(M.banca)); }
      // árboles sanos que dan sombra
      const nA = 2 + Math.round(t.W / 14); this.sombras = []; this.copas = [];
      for (let i = 0; i < nA; i++) { const p = this.lugar(1.3, 90); if (!p) break; const tipo = ARBOLES[z][Math.floor(r() * 3)]; const ag = new M.Geo(); ag.en(0, 0, 0, r() * 6, 1, () => M.arbol[tipo](ag, r)); const am = ag.malla(M.mat.clone()); am.position.set(p[0], 0, p[1]); this.group.add(am); this.copas.push(am); this.circ.push([p[0], p[1], 0.35]); this.ocupC.push([p[0], p[1], 0.7]); this.sombras.push(p); this.enRadio(p[0], p[1], 0.4, k => this.tipo[k] = NADA); }
      // arbustos descuidados
      if (pide('arbustos')) { const F = M.FORMAS[z]; let n = t.arbustos;
        const pone = (x, zz) => { if (n <= 0 || !this.libre(x, zz, 0.72)) return; n--; const f = F[Math.floor(r() * F.length)]; this.objs.push({ k: 'arbusto', x, z: zz, r: 0.75, forma: f, flor: r() < 0.45 ? FLORES[z][Math.floor(r() * 3)][1] : null }); this.ocupC.push([x, zz, 0.85]); this.enRadio(x, zz, 0.62, k => this.tipo[k] = NADA); };
        for (let i = 0; i < 6; i++) { pone(gx - an - 1, H / 2 - 1.4 - i * 2.3); pone(gx + an + 1, H / 2 - 1.4 - i * 2.3); if (n < t.arbustos * 0.5) break; }
        for (let i = 0; i < 60 && n > 0; i++) { const p = this.lugar(0.8, 20); if (p) pone(p[0], p[1]); } }
      if (pide('arboles')) for (let i = 0; i < t.arboles; i++) { const p = this.lugar(1.1, 90); if (!p) break; this.objs.push({ k: 'arbol', x: p[0], z: p[1], r: 0.5 }); this.ocupC.push([p[0], p[1], 0.8]); this.enRadio(p[0], p[1], 0.35, k => this.tipo[k] = NADA); }
      // parches de tierra
      if (pide('siembra')) for (let i = 0; i < t.parches; i++) { const p = this.lugar(1.2, 60); if (!p) break; const R = 1.4 + r() * 1.1; this.enRadio(p[0], p[1], R, k => { if (this.tipo[k] === ALTO && r() < 0.95) this.tipo[k] = TIERRA; }); }
      // hojas bajo los árboles
      if (pide('hojas')) for (let i = 0; i < t.hojas; i++) { const s = this.sombras[i % Math.max(1, this.sombras.length)], p = s && i < this.sombras.length ? [s[0] + (r() - 0.5), s[1] + (r() - 0.5)] : this.lugar(0.8, 60); if (!p) break; this.enRadio(p[0], p[1], 1.5 + r() * 1.0, k => { if (this.tipo[k] === ALTO && r() < 0.88) { this.tipo[k] = CORTO; this.hoja[k] = 1; } }); }
      // maleza
      if (pide('maleza')) for (let i = 0; i < t.maleza; i++) { const p = this.lugar(0.35, 60); if (!p) break; this.objs.push({ k: 'maleza', x: p[0], z: p[1], r: 0.4 }); this.ocupC.push([p[0], p[1], 0.55]); }
      // flores: huecos por plantar o plantas marchitas
      const h = []; this.camas.forEach(c => { const nx = Math.max(1, Math.floor((c[2] - 0.3) / 0.85)), nz = Math.max(1, Math.floor((c[3] - 0.3) / 0.85)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) h.push([c[0] + (i - (nx - 1) / 2) * 0.85, c[1] + (j - (nz - 1) / 2) * 0.85]); });
      const nF = pide('flores') ? t.flores : 0, nM = pide('riego') ? Math.round(3 + t.flores * 0.3) : 0;
      for (let i = h.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [h[i], h[j]] = [h[j], h[i]]; }
      h.forEach((p, i) => { const f = FLORES[z][Math.floor(r() * 3)]; this.objs.push({ k: 'flor', x: p[0], z: p[1], y: 0.28, r: 0.3, flor: f, est: i < nF ? 0 : i < nF + nM ? 1 : 2 }); });
      // gnomo escondido
      const g = this.lugar(0.4, 200) || [W / 2 - 1.2, -H / 2 + 1.2]; let mejor = g, md = 0; for (let i = 0; i < 14; i++) { const p = this.lugar(0.35, 20); if (p) { const d = Math.hypot(p[0] - gx, p[1] - H / 2); if (d > md) { md = d; mejor = p; } } }
      this.gnomo = { x: mejor[0], z: mejor[1], visto: false };
      MV.alrededores(D, z, W, H, r);
      this.camion = { x: gx + 4.6 > W / 2 + 4 ? gx - 4.6 : gx + 4.6, z: H / 2 + 5.1 };
      this.inicio = [gx, H / 2 + 1.6];
    }
    contar() {
      const T0 = this.tot; T0.pasto = T0.hojas = T0.siembra = T0.riego = T0.maleza = T0.arbustos = T0.arboles = T0.flores = 0;
      for (let k = 0; k < this.N; k++) { if (this.tipo[k] === ALTO) T0.pasto++; if (this.hoja[k]) T0.hojas++; if (this.tipo[k] === TIERRA) { T0.siembra++; T0.riego++; } }
      const d = this.trab.dureza;
      this.objs.forEach(o => {
        if (o.k === 'maleza') { T0.maleza++; o.hp = o.hp0 = 2.2 * d; } if (o.k === 'arbusto') { T0.arbustos++; o.hp = o.hp0 = 5.5 * d; } if (o.k === 'arbol') { T0.arboles++; o.hp = o.hp0 = 7 * d; }
        if (o.k === 'flor') { if (o.est === 0) T0.flores++; if (o.est < 2) T0.riego++; o.hp = o.hp0 = 1.7 * d; }
      });
    }
    // ---- malla
    construir() {
      const G = this.group, PC = PASTO[this.z], N = this.N, r = this.r;
      this.colores = { alto: new T.Color(PC[0]), a: new T.Color(PC[1]), b: new T.Color(PC[2]), tierra: new T.Color('#8a6242'), semb: new T.Color('#7a5538'), moj: new T.Color('#5d4029') };
      const dm = this.D.malla(); dm.castShadow = true; G.add(dm); this.D = null;
      // piso pintado con una textura de un pixel por tramo
      this.pix = new Uint8Array(N * 4); this.tex = new T.DataTexture(this.pix, this.nx, this.nz, T.RGBAFormat); this.tex.colorSpace = T.SRGBColorSpace; this.tex.magFilter = this.tex.minFilter = T.LinearFilter;
      const w = this.nx * CS / 2, h = this.nz * CS / 2, g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-w, 0, -h, -w, 0, h, w, 0, h, w, 0, -h], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const piso = new T.Mesh(g, new T.MeshLambertMaterial({ map: this.tex })); piso.position.y = 0.012; piso.receiveShadow = true; G.add(piso);
      // pasto: una mata por tramo
      this.inst = new Int32Array(N).fill(-1); let n = 0; this.giro = new Float32Array(N); this.tono = new Float32Array(N);
      for (let k = 0; k < N; k++) { this.giro[k] = r() * 6.28; this.tono[k] = 0.88 + r() * 0.24; if (this.tipo[k] !== NADA) this.inst[k] = n++; }
      _matP = _matP || matPasto(); this.pasto = new T.InstancedMesh(mata(), _matP, Math.max(1, n)); this.pasto.receiveShadow = true; this.pasto.frustumCulled = false; G.add(this.pasto);
      let m = 0; this.instH = new Int32Array(N).fill(-1); for (let k = 0; k < N; k++) if (this.hoja[k]) this.instH[k] = m++;
      this.matHoja = this.matHoja || new T.MeshLambertMaterial({ vertexColors: true }); this.hojas = new T.InstancedMesh(monton(), this.matHoja, Math.max(1, m)); this.hojas.count = m; this.hojas.frustumCulled = false; this.hojas.castShadow = true; G.add(this.hojas);
      const TH = this.z === 3 ? ['#ffc3da', '#f59fc0', '#ffe0ec'] : ['#d9822b', '#c9552b', '#e5b23a'], cc = new T.Color();
      for (let k = 0; k < N; k++) if (this.instH[k] >= 0) this.hojas.setColorAt(this.instH[k], cc.set(TH[Math.floor(r() * 3)]));
      for (let k = 0; k < N; k++) { this.hA[k] = this.hO[k] = this.altura(k); this.pinta(k); this.mPasto(k); this.mHoja(k); }
      // objetos
      this.objs.forEach(o => this.crearObj(o));
      // camioneta, cliente y gnomo
      const cam = M.camioneta(MV.p.equipo.camioneta).geometry; const cm = new T.Mesh(cam, M.mat); cm.castShadow = true; cm.position.set(this.camion.x, 0, this.camion.z); cm.rotation.y = PI / 2; G.add(cm); this.rects.push([this.camion.x - 2.7, this.camion.z - 1, this.camion.x + 2.7, this.camion.z + 1]);
      const q = MV.rng(this.z * 31 + this.trab.j * 5 + 1); this.cliente = M.persona({ piel: Math.floor(q() * 4), camisa: ['#ff8a5c', '#7fc4e8', '#c79bf0', '#ffd23f', '#8fd6a0'][Math.floor(q() * 5)], pantalon: ['#5a5147', '#3f5f8f', '#7a3f5f'][Math.floor(q() * 3)], pelo: ['#3a2a20', '#8a8a8a', '#e8e8e8', '#a5562f'][Math.floor(q() * 4)], largo: q() < 0.5 });
      this.cliente.position.set(this.gx + 2.1, 0, this.H / 2 + 1.3); this.cliente.rotation.y = -PI / 2; this.cliente.scale.setScalar(0.95); G.add(this.cliente); this.circ.push([this.gx + 2.1, this.H / 2 + 1.3, 0.4]);
      this.gnomo.m = M.gnomo(); this.gnomo.m.position.set(this.gnomo.x, 0, this.gnomo.z); this.gnomo.m.rotation.y = r() * 6; G.add(this.gnomo.m);
      this.zonas = [
        { x: this.camion.x, z: this.camion.z, r: 3.8, id: 'camion', t: 'Descargar mochila' },
        { x: this.cliente.position.x, z: this.cliente.position.z, r: 2.1, id: 'cliente', t: 'Hablar con ' + this.trab.cliente }
      ];
      this.lim = { x0: -this.W / 2 + 0.35, x1: this.W / 2 - 0.35, z0: -this.H / 2 + 0.35, z1: this.H / 2 + 5 };
    }
    altura(k) { const t = this.tipo[k]; return t === ALTO ? 0.95 + (this.z > 2 ? 0.1 : 0) : t === CORTO ? 0.27 : t === CRECE ? 0.27 * this.crec[k] : 0; }
    pinta(k) {
      const t = this.tipo[k], C = this.colores, c = t === ALTO ? C.alto : t === CORTO || t === NADA ? (this.raya[k] ? C.a : C.b) : t === TIERRA ? C.tierra : t === SEMBRADO ? C.semb : C.moj;
      const e = this._tmp || (this._tmp = new T.Color()); e.copy(c); if (t === CRECE) e.lerp(C.b, this.crec[k]); e.multiplyScalar(0.92 + (this.tono[k] - 0.88) * 0.4); const hex = e.getHex(T.SRGBColorSpace);
      this.pix[k * 4] = hex >> 16; this.pix[k * 4 + 1] = (hex >> 8) & 255; this.pix[k * 4 + 2] = hex & 255; this.pix[k * 4 + 3] = 255; this.tex.needsUpdate = true;
      if (this.inst[k] >= 0) { e.copy(t === ALTO ? C.alto : this.raya[k] ? C.a : C.b).multiplyScalar(this.tono[k] * 1.12); this.pasto.setColorAt(this.inst[k], e); this.pasto.instanceColor.needsUpdate = true; }
    }
    mPasto(k) {
      const i = this.inst[k]; if (i < 0) return; const m = this._m || (this._m = new T.Matrix4()), h = this.hA[k] * (0.9 + (this.tono[k] - 0.88)), g = this.giro[k], c = Math.cos(g), s = Math.sin(g), e = h > 0.01 ? 1.12 : 0.0001;
      m.set(c * e, 0, s * e, this.cx(k), 0, Math.max(0.0001, h), 0, 0, -s * e, 0, c * e, this.cz(k), 0, 0, 0, 1); this.pasto.setMatrixAt(i, m); this.pasto.instanceMatrix.needsUpdate = true;
    }
    mHoja(k) { const i = this.instH[k]; if (i < 0) return; const m = this._m, e = this.hoja[k] ? 1 : 0.0001, c = Math.cos(this.giro[k]) * e, s = Math.sin(this.giro[k]) * e; m.set(c, 0, s, this.cx(k), 0, e, 0, 0.1, -s, 0, c, this.cz(k), 0, 0, 0, 1); this.hojas.setMatrixAt(i, m); this.hojas.instanceMatrix.needsUpdate = true; }
    crearObj(o) {
      const r = this.r, G = this.group;
      if (o.k === 'maleza') { o.m = M.maleza(r); o.m.rotation.y = r() * 6; o.m.scale.setScalar(1.15 + r() * 0.4); }
      if (o.k === 'arbol') { o.m = M.arbolSeco(r); o.m.rotation.y = r() * 6; this.circ.push(o.col = [o.x, o.z, 0.38]); }
      if (o.k === 'arbusto') {
        o.m = M.arbusto(o.forma, o.flor); o.m.rotation.y = o.forma === 'cubo' ? 0 : r() * 6; o.brotes = []; this.circ.push([o.x, o.z, 0.68]);
        const alt = { cubo: 1, bola: 1.2, domo: 0.9, cono: 1.6, maceta: 1.5, nube: 1.7, tropical: 0.9, espiral: 2, pajaro: 1.5 }[o.forma], base = o.forma === 'maceta' ? 0.75 : 0.25;
        for (let i = 0; i < 12; i++) { const b = M.brote(r), an = i * 2.4, y = base + (i / 11) * (alt - base + 0.25), R = (o.forma === 'cono' || o.forma === 'espiral' ? 0.75 * (1.15 - y / 2.2) : 0.66) * (i > 9 ? 0.25 : 1); b.position.set(Math.cos(an) * R, y, Math.sin(an) * R); b.scale.setScalar(1 + r() * 0.45); b.rotation.y = -an; b.castShadow = i % 3 === 0; o.m.add(b); o.brotes.push(b); }
      }
      if (o.k === 'flor') { this.verFlor(o); return; }
      o.m.position.set(o.x, 0, o.z); G.add(o.m);
    }
    verFlor(o) {
      if (o.m) { this.group.remove(o.m); M.liberar(o.m); }
      if (o.est === 0) o.m = M.hacer(g => { g.cil('#4a3220', 0.2, 0.13, 0.03, 0, 0, 0, 8); g.caja('#d9b36a', 0.05, 0.4, 0.05, 0, 0, -0.18); g.caja('#fff4df', 0.24, 0.16, 0.04, 0, 0.34, -0.18); });
      else { o.m = M.florSimple(o.flor[0], o.flor[1], o.flor[2]); if (o.est === 1) { o.m.material = Jardin.matSeco || (Jardin.matSeco = new T.MeshLambertMaterial({ vertexColors: true, color: '#b59a6a' })); o.m.scale.set(0.85, 0.55, 0.85); o.m.rotation.z = 0.4; } else o.m.rotation.y = (o.x * 7 + o.z * 3) % 6; }
      o.m.position.set(o.x, o.y, o.z); this.group.add(o.m);
    }

    // ---- trabajo
    sumar(tarea, n, x, z) {
      this.hecho[tarea] += n; this.trabajoHecho += n; MV.contar(tarea, n);
      while (this.sorpresas.length && this.sorpresas.some(s => this.trabajoHecho >= s)) { this.sorpresas.splice(this.sorpresas.findIndex(s => this.trabajoHecho >= s), 1); this.soltar(x, z); }
      if (this.hecho[tarea] === this.tot[tarea]) MV.tareaLista(tarea);
    }
    soltar(x, z) {
      const s = MV.sucursalSuerte(), e = MV.sortearEspecie(this.z, Math.random, s), c = MV.RAREZA[e.r].c, g = new T.Group(); g.add(M.semilla(c));
      const ha = new T.Mesh(new T.CylinderGeometry(0.16, 0.3, 5, 10, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false })); ha.position.y = 2.4; g.add(ha);
      g.position.set(x, 0.6, z); this.group.add(g); this.drops.push({ e, x, z, m: g, t: 0 }); MV.audio.fx('raro'); MV.ui.aviso('Apareció una semilla ' + MV.RAREZA[e.r].n.toLowerCase() + ', recógela', c);
      if (MV.p.mascota === 'gato' && !this._doble) { this._doble = true; this.soltar(x + 1.1, z); this._doble = false; }
    }
    // Herramientas de suelo: podadora, rastrillo, sembradora y regadera.
    suelo(h, x, z, R, dx, dz) {
      let n = 0; const raya = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 0) : (dz > 0 ? 1 : 0), P = MV.part;
      this.enRadio(x, z, R, k => {
        const t = this.tipo[k], X = this.cx(k), Z = this.cz(k);
        if (h === 'podadora' && (t === ALTO || t === CORTO) && !this.hoja[k]) {
          if (this.raya[k] !== raya && t === CORTO) { this.raya[k] = raya; this.pinta(k); }
          if (t === ALTO) { this.tipo[k] = CORTO; this.raya[k] = raya; this.hO[k] = 0.27; this.vivas.add(k); this.pinta(k); n++; if (Math.random() < 0.5) P.emite(X, 0.35, Z, PASTO[this.z][1], 1, 2.4); MV.desecho(0.35); this.sumar('pasto', 1, X, Z); }
        }
        if (h === 'rastrillo' && this.hoja[k]) { this.hoja[k] = 0; this.mHoja(k); n++; P.emite(X, 0.2, Z, this.z === 3 ? '#f59fc0' : '#d9822b', 2, 3); MV.desecho(0.8); this.sumar('hojas', 1, X, Z); }
        if (h === 'semillas' && t === TIERRA) { this.tipo[k] = SEMBRADO; this.pinta(k); n++; P.emite(X, 0.7, Z, '#e8d49a', 2, 0.8); this.sumar('siembra', 1, X, Z); }
        if (h === 'regadera' && t === SEMBRADO) { this.tipo[k] = CRECE; this.crec[k] = 0; this.raya[k] = 1; this.vivas.add(k); this.pinta(k); n++; this.sumar('riego', 1, X, Z); }
      });
      if (h === 'regadera') this.objs.forEach(o => { if (o.k === 'flor' && o.est === 1 && Math.hypot(o.x - x, o.z - z) < R + 0.35) { this.florece(o); n++; } });
      return n;
    }
    florece(o) { o.est = 2; this.verFlor(o); this.anima(o.m, 'brota'); MV.part.emite(o.x, 0.9, o.z, o.flor[1], 4, 1.6); MV.audio.fx('pop'); this.sumar('riego', 1, o.x, o.z); }
    pendiente(o, h) { const t = MV.herr[h].tarea; return (t === 'maleza' && o.k === 'maleza' || t === 'arbustos' && o.k === 'arbusto' || t === 'arboles' && o.k === 'arbol') ? o.hp > 0 : t === 'flores' ? o.k === 'flor' && o.est === 0 : t === 'riego' ? o.k === 'flor' && o.est === 1 : false; }
    objetivo(h, x, z, alc) { let m = null, d = alc; for (const o of this.objs) { if (!this.pendiente(o, h)) continue; const q = Math.hypot(o.x - x, o.z - z) - o.r; if (q < d) { d = q; m = o; } } return m; }
    // Objeto pendiente más cercano sin importar la herramienta: para sugerir cuál usar.
    sugerencia(x, z) {
      let m = null, d = 1.7;
      for (const o of this.objs) { const h = o.k === 'maleza' && o.hp > 0 ? 'azadon' : o.k === 'arbusto' && o.hp > 0 ? 'tijeras' : o.k === 'arbol' && o.hp > 0 ? 'hacha' : o.k === 'flor' && o.est === 0 ? 'pala' : o.k === 'flor' && o.est === 1 ? 'regadera' : null; if (!h) continue; const q = Math.hypot(o.x - x, o.z - z) - o.r; if (q < d) { d = q; m = h; } }
      if (m) return m; const k = this.ix(x, z); if (k < 0) return null; const t = this.tipo[k];
      return this.hoja[k] ? 'rastrillo' : t === ALTO ? 'podadora' : t === TIERRA ? 'semillas' : t === SEMBRADO ? 'regadera' : null;
    }
    golpe(o, dano) {
      const P = MV.part, fx = MV.audio.fx; o.hp -= dano; o.sac = 1;
      if (o.k === 'maleza') { fx('raiz'); P.emite(o.x, 0.3, o.z, '#7a5538', 4, 2.2); if (o.hp <= 0) { fx('pop'); P.emite(o.x, 0.6, o.z, '#7da33d', 6, 3); MV.desecho(3); this.anima(o.m, 'sale'); this.sumar('maleza', 1, o.x, o.z); } }
      if (o.k === 'arbusto') {
        fx('tijera'); const q = Math.max(0, Math.ceil(o.brotes.length * Math.max(0, o.hp) / o.hp0));
        while (o.brotes.filter(b => b.visible).length > q) { const b = o.brotes.filter(b => b.visible), e = b[Math.floor(Math.random() * b.length)]; e.visible = false; P.emite(o.x + e.position.x, e.position.y, o.z + e.position.z, '#8fbf45', 6, 2.6); }
        if (o.hp <= 0) { fx('listo'); MV.desecho(8); P.emite(o.x, 1.2, o.z, '#ffe98a', 8, 2.4); this.anima(o.m, 'rebota'); this.sumar('arbustos', 1, o.x, o.z); }
      }
      if (o.k === 'arbol') {
        fx('hacha'); P.emite(o.x, 0.9, o.z, '#d9b98a', 5, 3);
        if (o.hp <= 0) { this.circ.splice(this.circ.indexOf(o.col), 1); const an = Math.atan2(o.x - MV.j.x, o.z - MV.j.z); o.m.rotation.order = 'YXZ'; o.m.rotation.y = an; this.anima(o.m, 'cae', () => { fx('cae'); P.emite(o.x + Math.sin(an) * 1.6, 0.3, o.z + Math.cos(an) * 1.6, '#c9b08a', 16, 4); for (let i = 0; i < 4; i++) { const t = M.tronco(); t.position.set(o.x + Math.sin(an) * (0.5 + i * 0.75), 0.4, o.z + Math.cos(an) * (0.5 + i * 0.75)); t.rotation.y = an + (i - 1.5) * 0.3; this.group.add(t); this.anima(t, 'vuela', null, 0.25 + i * 0.1); } });
          const tc = M.tocon(); tc.position.set(o.x, 0, o.z); this.group.add(tc); this.anima(tc, 'hunde', null, 2); MV.desecho(25); this.sumar('arboles', 1, o.x, o.z); }
      }
      if (o.k === 'flor') { fx('raiz'); P.emite(o.x, 0.5, o.z, '#6b4a30', 4, 2); if (o.hp <= 0) { o.est = 1; this.verFlor(o); this.anima(o.m, 'rebota'); fx('pop'); this.sumar('flores', 1, o.x, o.z); } }
    }
    anima(m, tipo, fin, espera) { this.anim.push({ m, tipo, t: -(espera || 0), fin, e: m.scale.clone(), y: m.position.y }); }
    // Con muy poco pendiente, el resto del suelo se completa solo: nadie busca la última hojita.
    remate(tarea) {
      const f = this.tot[tarea] - this.hecho[tarea]; if (!f || f > Math.max(5, this.tot[tarea] * 0.015)) return;
      if (tarea === 'pasto') for (let k = 0; k < this.N; k++) if (this.tipo[k] === ALTO) this.suelo('podadora', this.cx(k), this.cz(k), 0.1, 0, 1);
      if (tarea === 'hojas') for (let k = 0; k < this.N; k++) if (this.hoja[k]) this.suelo('rastrillo', this.cx(k), this.cz(k), 0.1, 0, 1);
      if (tarea === 'siembra') for (let k = 0; k < this.N; k++) if (this.tipo[k] === TIERRA) this.suelo('semillas', this.cx(k), this.cz(k), 0.1, 0, 1);
    }
    avance() { let s = 0, w = 0; for (const k in this.tot) if (this.tot[k]) { const p = { pasto: 3, arbustos: 2, arboles: 1.5 }[k] || 1; w += p; s += p * this.hecho[k] / this.tot[k]; } return w ? s / w : 1; }
    faltantes(h) { // puntos pendientes de una herramienta, para el rastreador
      const l = [], t = MV.herr[h].tarea;
      this.objs.forEach(o => { if (this.pendiente(o, h)) l.push([o.x, { arbol: 3.4, arbusto: 2, maleza: 1.3, flor: 1.3 }[o.k], o.z]); });
      const q = t === 'pasto' ? k => this.tipo[k] === ALTO : t === 'hojas' ? k => this.hoja[k] : t === 'siembra' ? k => this.tipo[k] === TIERRA : t === 'riego' ? k => this.tipo[k] === SEMBRADO : null;
      if (q) { const c = []; for (let k = 0; k < this.N; k++) if (q(k)) c.push(k); const paso = Math.max(1, Math.ceil(c.length / 70)); for (let i = 0; i < c.length; i += paso) l.push([this.cx(c[i]), 1.3, this.cz(c[i])]); }
      return l.slice(0, 120);
    }
    actualizar(dt) {
      for (const k of this.vivas) {
        if (this.tipo[k] === CRECE) { this.crec[k] = Math.min(1, this.crec[k] + dt / 3.5); this.hO[k] = this.hA[k] = 0.27 * this.crec[k]; if (this.crec[k] >= 1) { this.tipo[k] = CORTO; this.vivas.delete(k); } this.pinta(k); }
        else { this.hA[k] += (this.hO[k] - this.hA[k]) * Math.min(1, dt * 14); if (Math.abs(this.hA[k] - this.hO[k]) < 0.01) { this.hA[k] = this.hO[k]; this.vivas.delete(k); } }
        this.mPasto(k);
      }
      if (this.clima === 'lluvia') { this._ll = (this._ll || 0) + dt; if (this._ll > 0.5) { this._ll = 0; const c = []; for (let k = 0; k < this.N; k++) if (this.tipo[k] === SEMBRADO) c.push(k); if (c.length) { const k = c[Math.floor(Math.random() * c.length)]; this.suelo('regadera', this.cx(k), this.cz(k), 0.9, 0, 1); } } }
      for (const o of this.objs) if (o.sac > 0 && o.m) { o.sac = Math.max(0, o.sac - dt * 5); const s = Math.sin(o.sac * 18) * o.sac * 0.1; if (o.hp > 0) o.m.rotation.z = s; }
      for (let i = this.anim.length - 1; i >= 0; i--) { const a = this.anim[i]; a.t += dt; if (a.t < 0) continue; const t = a.t; let fin = false;
        if (a.tipo === 'sale') { a.m.position.y = a.y + t * 5 - t * t * 9; a.m.rotation.x += dt * 9; a.m.scale.copy(a.e).multiplyScalar(Math.max(0.01, 1 - t * 1.9)); fin = t > 0.5; if (fin) a.m.visible = false; }
        if (a.tipo === 'rebota') { const s = 1 + Math.sin(t * 16) * 0.16 * Math.max(0, 1 - t * 2); a.m.scale.set(a.e.x / s, a.e.y * s, a.e.z / s); fin = t > 0.5; if (fin) a.m.scale.copy(a.e); }
        if (a.tipo === 'brota') { const s = Math.min(1, t * 2.4), q = s + Math.sin(s * PI) * 0.3; a.m.scale.copy(a.e).multiplyScalar(Math.max(0.05, q)); fin = t > 0.45; if (fin) a.m.scale.copy(a.e); }
        if (a.tipo === 'cae') { a.m.rotation.x = Math.min(PI / 2, t * t * 2.1); fin = a.m.rotation.x >= PI / 2; if (fin) a.m.visible = false; }
        if (a.tipo === 'vuela') { const J = MV.j; a.m.position.x += (J.x - a.m.position.x) * dt * 5; a.m.position.z += (J.z - a.m.position.z) * dt * 5; a.m.position.y = 0.4 + Math.sin(Math.min(1, t * 1.6) * PI) * 1.8; a.m.scale.copy(a.e).multiplyScalar(Math.max(0.05, 1 - t * 1.4)); a.m.rotation.x += dt * 8; fin = t > 0.62; if (fin) { this.group.remove(a.m); MV.audio.fx('pop'); } }
        if (a.tipo === 'hunde') { a.m.position.y = -t * 0.6; fin = t > 0.7; if (fin) this.group.remove(a.m); }
        if (fin) { this.anim.splice(i, 1); if (a.fin) a.fin(); }
      }
      const J = MV.j;
      for (let i = this.drops.length - 1; i >= 0; i--) { const d = this.drops[i]; d.t += dt; d.m.children[0].rotation.y += dt * 2; d.m.position.y = 0.6 + Math.sin(d.t * 2.6) * 0.13; const q = Math.hypot(d.x - J.x, d.z - J.z); if (d.t > 0.5 && q < 1.5) { this.group.remove(d.m); this.drops.splice(i, 1); MV.ganarSemilla(d.e, true); } }
      if (!this.gnomo.visto && Math.hypot(this.gnomo.x - J.x, this.gnomo.z - J.z) < 1.3) { this.gnomo.visto = true; this.anima(this.gnomo.m, 'rebota'); MV.hallarGnomo(this); }
      const C = this.cliente, P = C.userData, t = uni.t.value; P.cabeza.rotation.y = Math.sin(t * 0.7) * 0.2; const feliz = this.avance() >= 0.999; P.brazoD.rotation.z = feliz ? 2.6 + Math.sin(t * 9) * 0.35 : 0.06; P.brazoI.rotation.z = feliz ? -2.6 - Math.sin(t * 9) * 0.35 : -0.06; C.position.y = feliz ? Math.abs(Math.sin(t * 6)) * 0.22 : 0;
      this._rem = (this._rem || 0) + dt; if (this._rem > 0.6) { this._rem = 0; ['pasto', 'hojas', 'siembra'].forEach(k => this.remate(k)); }
    }
    // ---- guardar a medias
    guardar() {
      const rl = a => { let s = '', i = 0; while (i < a.length) { let j = i; while (j < a.length && a[j] === a[i]) j++; s += a[i] + (j - i).toString(36) + '.'; i = j; } return s; };
      const tp = Array.from(this.tipo, t => t === CRECE ? CORTO : t);
      return { id: this.trab.id, sem: this.semilla, t: rl(tp), h: rl(this.hoja), y: rl(this.raya), o: this.objs.map(o => o.k === 'flor' ? o.est : Math.max(0, Math.round(o.hp / o.hp0 * 100))), g: this.gnomo.visto ? 1 : 0, s: this.sorpresas, w: this.trabajoHecho, extra: MV.job ? { bolsa: MV.job.bolsa, ganado: MV.job.ganado } : null };
    }
    restaurar(c) {
      const de = (s, a) => { let i = 0; s.split('.').forEach(p => { if (!p) return; const v = +p[0], n = parseInt(p.slice(1), 36); for (let k = 0; k < n && i < a.length; k++) a[i++] = v; }); };
      de(c.t, this.tipo); de(c.h, this.hoja); de(c.y, this.raya);
      for (let k = 0; k < this.N; k++) { this.hA[k] = this.hO[k] = this.altura(k); this.pinta(k); this.mPasto(k); this.mHoja(k); }
      this.objs.forEach((o, i) => { const v = c.o[i]; if (v === undefined) return;
        if (o.k === 'flor') { if (o.est !== v) { o.est = v; this.verFlor(o); } return; }
        o.hp = o.hp0 * v / 100; if (o.k === 'arbusto') { const q = Math.ceil(o.brotes.length * v / 100); o.brotes.forEach((b, j) => b.visible = j < q); }
        if (v <= 0 && o.k !== 'arbusto') { o.m.visible = false; if (o.k === 'arbol') this.circ.splice(this.circ.indexOf(o.col), 1); } });
      this.gnomo.visto = !!c.g; this.sorpresas = c.s || []; this.trabajoHecho = c.w || 0;
      const f = { pasto: 0, hojas: 0, siembra: 0, riego: 0, maleza: 0, arbustos: 0, arboles: 0, flores: 0 };
      for (let k = 0; k < this.N; k++) { if (this.tipo[k] === ALTO) f.pasto++; if (this.hoja[k]) f.hojas++; if (this.tipo[k] === TIERRA) f.siembra++; if (this.tipo[k] === TIERRA || this.tipo[k] === SEMBRADO) f.riego++; }
      this.objs.forEach(o => { if (o.k === 'maleza' && o.hp > 0) f.maleza++; if (o.k === 'arbusto' && o.hp > 0) f.arbustos++; if (o.k === 'arbol' && o.hp > 0) f.arboles++; if (o.k === 'flor') { if (o.est === 0) f.flores++; if (o.est < 2) f.riego++; } });
      for (const k in f) this.hecho[k] = this.tot[k] - f[k];
    }
    destruir() { M.liberar(this.group); this.tex.dispose(); }
  }
  MV.Jardin = Jardin; MV.PASTO = PASTO; MV.CS = CS;
})();
