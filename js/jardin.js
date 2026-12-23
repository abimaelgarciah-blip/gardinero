/* Mano Verde · el jardín de un cliente: se genera a partir de una semilla,
   guarda el estado de cada tramo de pasto y responde a las herramientas. */
(function () {
  'use strict';
  const T = THREE, M = MV.M, G = MV.G, C = MV.Ca, P = MV.Pl, PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);
  const CS = 0.7, F = 7, PX = CS / F, MAR = 8; // tramo lógico · pixeles por tramo · tramos de margen alrededor
  const NADA = 0, ALTO = 1, CORTO = 2, TIERRA = 3, SEMBRADO = 4, CRECE = 5, HA = 44, HC = 13;
  MV.TIPO = { NADA, ALTO, CORTO, TIERRA, SEMBRADO, CRECE };
  // césped: claro, oscuro, puntas del pasto alto
  const PASTO = MV.PASTO = [['#7f9a45', '#5f7f38', '#8f9a4e'], ['#8d9a4b', '#74803d', '#a69c58'], ['#76a047', '#578539', '#88a050'], ['#6f9047', '#54753b', '#83924f'], ['#5f9442', '#467a35', '#7d9b4a'], ['#779f4b', '#5b863a', '#8ca254']];
  const VERDE = ['#8fae5c', '#a3ad66', '#8cb562', '#86a65e', '#74a558', '#8fb364'];
  const FLORES = [
    [['margarita', '#f7f5ee', '#e8b838'], ['tulipan', '#d8434f', '#ef8f8c'], ['tulipan', '#e9b52f', '#f5d987']],
    [['racimo', '#c8367f', '#e88fbb'], ['dalia', '#d9701f', '#f0ad58'], ['margarita', '#e8b52e', '#8a4420']],
    [['tropical', '#e8762a', '#f0b53a'], ['lirio', '#f4efe6', '#e8c25a'], ['racimo', '#8a5cc0', '#c3a4e0']],
    [['espiga', '#7d5cb0', '#b79ad6'], ['lirio', '#e58fb0', '#f6dbe4'], ['margarita', '#f3f1ea', '#d8a83a']],
    [['tropical', '#d8402e', '#f0a03a'], ['orquidea', '#b04fa0', '#efc4e4'], ['espiga', '#d85a3a', '#f0a060']],
    [['rosa', '#b8263a', '#d95a66'], ['rosa', '#ecc6c8', '#f7ece8'], ['espiga', '#4f63bd', '#9aa8e2']]
  ];
  const ARBOLES = [['roble', 'arce', 'fresno'], ['jacaranda', 'cipres', 'encino'], ['palma', 'fresno', 'palma'], ['cerezo', 'pino', 'arce'], ['ceiba', 'platano', 'palma'], ['cipres', 'encino', 'roble']];
  const HOJAS = [['#b9682a', '#9c4a22', '#c9923a'], ['#8f6fb0', '#a98ac4', '#b58a4a'], ['#a88a4a', '#8a6a34', '#b9a05a'], ['#e8b4c4', '#dc93aa', '#f2d5dc'], ['#8a6a30', '#6f5a2a', '#a9883e'], ['#b5762e', '#8f5526', '#c79a48']];

  // cerros lejanos: un anillo con relieve
  function cerros(z, r) {
    const A = [13, 30, 11, 34, 26, 16][z], n = 96, m = 9, p = [], I = [], f = [r() * 9, r() * 9, r() * 9]; for (let j = 0; j <= m; j++) { const R = 105 + Math.pow(j / m, 1.4) * 330; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, s = Math.sin(a * 3 + f[0]) * 0.35 + Math.sin(a * 7 + f[1]) * 0.22 + Math.sin(a * 13 + f[2] + j) * 0.12 + 0.55, k = Math.sin(Math.min(1, j / m * 1.25) * PI * 0.62); p.push(Math.cos(a) * R, j ? -0.6 + Math.max(0, s) * k * A * (1 + j * 0.08) : -0.6, Math.sin(a) * R); } }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); const q = new T.Mesh(g, campo(z)); return q;
  }
  const CAMPO = {}; const campo = z => CAMPO[z] || (CAMPO[z] = G.matCampo(PASTO[z], [0, 0.35, 0, 0.08, 0.1, 0][z]));
  const arboleda = (g, tipos, lug, sombra) => { const D = {}; lug.forEach((l, i) => { const t = tipos[l[5] % tipos.length], k = t + '|' + (1 + l[5] % 2); (D[k] || (D[k] = [])).push(l); }); for (const k in D) { const q = k.split('|'); g.add(P.bosque(q[0], +q[1], D[k], sombra)); } };

  // Alrededores: calle, casas vecinas, árboles y cerros. Los usan el jardín y el vivero.
  MV.alrededores = function (grupo, z, W, H, r) {
    const g = new G.Geo(), f = H / 2, ca = ['asfalto', 'adoquin', 'asfalto', 'grava#d8d0c0', 'tierra#e8d4b8', 'losa#dcd2c0'][z], ba = ['concreto#d6d3ca', 'barro#e2cdb8', 'concreto#e2e0da', 'losa#c9c4b6', 'madera#b08c60', 'losa#e8dfcc'][z];
    const su = new T.Mesh(new T.PlaneGeometry(260, 260).rotateX(-PI / 2), campo(z)); su.position.y = -0.035; su.receiveShadow = true; grupo.add(su, cerros(z, r));
    [[f + 1.9, 2.3], [f + 11.4, 2.3]].forEach(q => { for (let x = -88; x < 88; x += 2) g.caja(ba, 1.97, 0.1, q[1], x + 1, -0.03, q[0]); }); if (z < 3 || z === 5) [f + 3.12, f + 10.18].forEach(q => g.caja('concreto#c5c2ba', 176, 0.13, 0.16, 0, -0.05, q)); g.caja(ca, 176, 0.05, 7.1, 0, -0.045, f + 6.65);
    if (z === 0 || z === 2) for (let x = -84; x < 84; x += 4.5) g.caja('pintura#d9cfa0', 1.9, 0.006, 0.11, x, 0.006, f + 6.65);
    const s = i => Math.floor(i * 1.7) % 3; [[-1, 0], [1, 1]].forEach(q => g.en(q[0] * (W / 2 + 15.5), 0, -f + 7, 0, 0.94, () => C.casa(g, z, s(q[1] + 1)))); [-24, 1, 25].forEach((x, i) => g.en(x + r() * 3, 0, f + 21.5, PI, 0.94, () => C.casa(g, z, s(i + 2)))); [-24, 1, 25].forEach(x => { C.valla(g, z, x - 9, f + 13, x - 2, f + 13); C.valla(g, z, x + 2, f + 13, x + 9, f + 13); });
    [-15, 17].forEach(x => g.en(x, 0, f + 2.7, 0, 1, () => z === 4 ? C.antorcha(g) : C.poste(g))); if (z !== 3 && z !== 4) { g.en(-13, 0, f + 9.1, 0, 1, () => C.auto(g, ['#6d7a86', '#8a2f28', '#dfe2e3', '', '', '#1f2428'][z] || '#6d7a86')); }
    grupo.add(g.grupo()); const L = [], lej = []; for (let i = 0; i < 11; i++) L.push([(i - 5) * 6.4 + r() * 3, -f - 5.5 - r() * 7, r() * 6, 0.95 + r() * 0.4, -0.05, Math.floor(r() * 6)]); [-1, 1].forEach(q => { for (let i = 0; i < 3; i++) L.push([q * (W / 2 + 4.5 + r() * 2.5), -f + 9 + i * 7 + r() * 3, r() * 6, 0.8 + r() * 0.35, -0.05, Math.floor(r() * 6)]); });
    for (let i = 0; i < 6; i++) L.push([(i - 2.5) * 13 + 6 + r() * 2, f + 14.8 + r(), r() * 6, 0.75 + r() * 0.3, -0.05, Math.floor(r() * 6)]); for (let i = 0; i < 46; i++) { const a = r() * 2 * PI, R = 48 + r() * 60, x = Math.cos(a) * R, y = Math.sin(a) * R; if (y > f - 2 && y < f + 14 || y > f + 14 && Math.abs(x) < 36 && y < f + 30) continue; lej.push([x, y, r() * 6, 0.9 + r() * 0.8, -0.1, Math.floor(r() * 6)]); }
    arboleda(grupo, ARBOLES[z], L, true); arboleda(grupo, ARBOLES[z].filter(t => t !== 'platano'), lej, false);
  };
  // Césped con su mapa de estado: lo comparten el jardín y el vivero.
  class Cesped {
    constructor(nx, nz, z, margen) {
      const m = this.m = margen * F; this.w = (nx + margen * 2) * F; this.h = (nz + margen * 2) * F; this.nx = nx; this.x0 = -nx * CS / 2 - margen * CS; this.z0 = -nz * CS / 2 - margen * CS; const N = this.w * this.h; this.d = new Uint8Array(N * 4); this.tapa = new Uint8Array(N); this.sube = new Set(); this.z = z; for (let i = 0; i < N; i++) { this.d[i * 4] = HC + 2; this.d[i * 4 + 2] = 128; } this.tex = G.textura(this.d, this.w, this.h);
    }
    px(x, z) { const i = Math.floor((x - this.x0) / PX), j = Math.floor((z - this.z0) / PX); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
    rect(x0, z0, x1, z1, f) { const i0 = Math.max(0, Math.ceil((x0 - this.x0) / PX - 0.5)), i1 = Math.min(this.w - 1, Math.floor((x1 - this.x0) / PX - 0.5)), j0 = Math.max(0, Math.ceil((z0 - this.z0) / PX - 0.5)), j1 = Math.min(this.h - 1, Math.floor((z1 - this.z0) / PX - 0.5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * this.w + i, i, j); }
    circ(x, z, R, f) { this.rect(x - R, z - R, x + R, z + R, (k, i, j) => { const a = this.x0 + (i + 0.5) * PX - x, b = this.z0 + (j + 0.5) * PX - z; if (a * a + b * b <= R * R) f(k); }); }
    tapar(x0, z0, x1, z1) { this.rect(x0, z0, x1, z1, k => this.quita(k)); }
    taparC(x, z, R) { this.circ(x, z, R, k => this.quita(k)); }
    quita(k) { this.tapa[k] = 1; this.d[k * 4] = 0; this.d[k * 4 + 1] = 0; }
    tramo(k, f) { const a = k % this.nx, b = Math.floor(k / this.nx), o = (b * F + this.m) * this.w + a * F + this.m; for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) { const q = o + j * this.w + i; if (!this.tapa[q]) f(q); } }
    construir(col) {
      const par = [], S = Math.round(G.PAR / PX * 10) / 10, W = this.w * PX, H = this.h * PX; for (let x = G.PAR / 2; x < W; x += G.PAR) for (let z = G.PAR / 2; z < H; z += G.PAR) { let v = false; this.rect(this.x0 + x - G.PAR / 2, this.z0 + z - G.PAR / 2, this.x0 + x + G.PAR / 2, this.z0 + z + G.PAR / 2, k => { if (!this.tapa[k]) v = true; }); if (v) par.push([this.x0 + x, this.z0 + z]); }
      this.pasto = new G.Pasto(this.tex, this.x0, this.z0, W, H, par, col); const s = this.suelo = new T.Mesh(new T.PlaneGeometry(W, H).rotateX(-PI / 2).translate(this.x0 + W / 2, 0, this.z0 + H / 2), G.matSuelo(this.tex, this.x0, this.z0, W, H, col)); s.receiveShadow = true; const g = new T.Group(); g.add(s, this.pasto.g); return g;
    }
    toca() { this.sucio = true; }
    sube1() { if (this.sucio) { this.sucio = false; this.tex.needsUpdate = true; } }
    destruir() { this.pasto.destruir(); this.suelo.material.dispose(); this.tex.dispose(); }
  }
  MV.Cesped = Cesped;

  // Muchas plantas iguales en pocas llamadas de dibujo
  class Lote { // sólo se dibujan las que tienen tamaño: las activas van siempre juntas al principio
    constructor(modelo, n, padre) { this.ms = []; this.lug = new Map(); this.quien = []; modelo.updateMatrixWorld(true); modelo.traverse(o => { if (!o.isMesh) return; const m = new T.InstancedMesh(o.geometry, o.material, n); m.count = 0; m.userData.fino = o.castShadow; m.castShadow = o.castShadow && G.nivel === 2; m.receiveShadow = true; m.frustumCulled = false; padre.add(m); this.ms.push([m, o.matrixWorld.clone()]); }); }
    pon(i, x, y, z, ry, s, rz) {
      const a = Lote.a, b = Lote.b; let k = this.lug.get(i); if (!s) { if (k === undefined) return; const u = this.quien.pop(); this.lug.delete(i); if (u !== i) { this.quien[k] = u; this.lug.set(u, k); } this.ms.forEach(q => { if (u !== i) { q[0].getMatrixAt(this.quien.length, b); q[0].setMatrixAt(k, b); q[0].instanceMatrix.needsUpdate = true; } q[0].count = this.quien.length; }); return; }
      if (k === undefined) { k = this.quien.length; this.quien.push(i); this.lug.set(i, k); } a.compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, rz || 0)), typeof s === 'number' ? V(s, s, s) : V(...s)); this.ms.forEach(q => { q[0].setMatrixAt(k, b.multiplyMatrices(a, q[1])); q[0].count = this.quien.length; q[0].instanceMatrix.needsUpdate = true; });
    }
  }
  Lote.a = new T.Matrix4(); Lote.b = new T.Matrix4(); MV.Lote = Lote;

  class Jardin {
    constructor(trab, semilla) {
      this.trab = trab; this.semilla = semilla; this.esJardin = true; const r = this.r = MV.rng(semilla); this.z = trab.z; const W = this.W = trab.W, H = this.H = trab.H;
      this.nx = Math.floor(W / CS); this.nz = Math.floor(H / CS); this.x0 = -this.nx * CS / 2; this.z0 = -this.nz * CS / 2; const N = this.N = this.nx * this.nz;
      this.tipo = new Uint8Array(N).fill(ALTO); this.hoja = new Uint8Array(N); this.raya = new Uint8Array(N); this.crec = new Float32Array(N); this.cort = new Uint8Array(N); this.entero = new Uint8Array(N); this.vivas = new Set(); this.ces = new Cesped(this.nx, this.nz, this.z, MAR);
      this.group = new T.Group(); this.objs = []; this.rects = []; this.circ = []; this.drops = []; this.anim = []; this.copas = []; this.tot = {}; this.hecho = {}; Object.keys(MV.TAREAS).forEach(k => { this.tot[k] = 0; this.hecho[k] = 0; });
      const cl = r(); this.clima = trab.id === '0-0' ? 'sol' : cl < 0.58 ? 'sol' : cl < 0.8 ? 'tarde' : cl < 0.9 ? 'lluvia' : 'noche';
      this.generar(); this.contar(); this.construir(); this.fases = MV.FASES.map((f, i) => ({ i, n: f.n, t: f.t.filter(k => this.tot[k] > 0) })).filter(f => f.t.length);
      this.trabajoTotal = Object.values(this.tot).reduce((a, b) => a + b, 0); this.trabajoHecho = 0; this.sorpresas = []; const nS = 1 + Math.floor(r() * 2.4); for (let i = 0; i < nS; i++) this.sorpresas.push(Math.floor(this.trabajoTotal * (0.12 + 0.8 * r())));
    }
    // ---- cuadrícula
    ix(x, z) { const i = Math.floor((x - this.x0) / CS), j = Math.floor((z - this.z0) / CS); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
    cx(k) { return this.x0 + (k % this.nx + 0.5) * CS; }
    cz(k) { return this.z0 + (Math.floor(k / this.nx) + 0.5) * CS; }
    enRadio(x, z, R, f) { const i0 = Math.max(0, Math.floor((x - R - this.x0) / CS)), i1 = Math.min(this.nx - 1, Math.floor((x + R - this.x0) / CS)), j0 = Math.max(0, Math.floor((z - R - this.z0) / CS)), j1 = Math.min(this.nz - 1, Math.floor((z + R - this.z0) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = this.x0 + (i + 0.5) * CS - x, dz = this.z0 + (j + 0.5) * CS - z; if (dx * dx + dz * dz <= R * R) f(j * this.nx + i); } }
    vaciar(x0, z0, x1, z1) { for (let k = 0; k < this.N; k++) { const x = this.cx(k), z = this.cz(k); if (x > x0 - 0.2 && x < x1 + 0.2 && z > z0 - 0.2 && z < z1 + 0.2) this.tipo[k] = NADA; } }
    libre(x, z, R) { if (Math.abs(x) > this.W / 2 - R - 0.2 || Math.abs(z) > this.H / 2 - R - 0.2) return false; if (this.ocup.some(o => x > o[0] - R && x < o[2] + R && z > o[1] - R && z < o[3] + R)) return false; return !this.ocupC.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + R); }
    lugar(R, intentos) { const r = this.r; for (let i = 0; i < (intentos || 60); i++) { const x = (r() - 0.5) * this.W, z = (r() - 0.5) * this.H; if (this.libre(x, z, R)) return [x, z]; } return null; }
    // un tramo cualquiera con pasto, para lotes donde ya no cabe nada holgado
    hueco() { const l = []; for (let k = 0; k < this.N; k++) if (this.tipo[k] === ALTO) l.push(k); if (!l.length) return null; const k = l[Math.floor(this.r() * l.length)]; return [this.cx(k), this.cz(k)]; }

    generar() {
      const r = this.r, t = this.trab, W = this.W, H = this.H, z = this.z, D = new G.Geo(), E = this.ces; this.D = D; this.ocup = []; this.ocupC = []; const pide = k => t.tareas.includes(k);
      // casa al fondo
      const cg = new G.Geo(); let info; cg.en(0, 0, 0, 0, 1, () => { info = C.casa(cg, z, t.casa); }); const es = Math.min(1, (W - 3.4) / info.w), w = info.w * es, d = info.d * es, fr = info.fr * es, hx = z === 5 ? 0 : (r() - 0.5) * Math.max(0, W - w - 5), hz = -H / 2 + d / 2 + 0.9; const cm = cg.grupo(); cm.scale.setScalar(es); cm.position.set(hx, 0, hz); this.group.add(cm); this.casa = info;
      const fz = hz + d / 2 + fr, B = this.casaBox = [hx - w / 2, hz - d / 2, hx + w / 2, fz, info.h * es]; this.rects.push([B[0], B[1], B[2], fz]); this.ocup.push([B[0], B[1], B[2], fz + 0.3]); this.vaciar(B[0], B[1], B[2], fz); E.tapar(B[0], B[1], B[2], hz + d / 2 + (fr > 0.6 ? fr : 0));
      // camino de la puerta al portón
      const gx = this.gx = hx + info.px * es, an = z === 5 ? 1.5 : 0.95; this.ocup.push([gx - an, fz, gx + an, H / 2]); this.vaciar(gx - an, fz, gx + an, H / 2); C.camino(D, z, gx, hz + d / 2 + (fr > 0.6 ? fr : 0), H / 2 + 0.75, an, r); E.tapar(gx - an, hz + d / 2, gx + an, H / 2 + 0.8);
      // cerca con portón; atrás y a los lados se prolonga el césped del vecino
      [[-W / 2, -H / 2, W / 2, -H / 2], [-W / 2, H / 2, -W / 2, -H / 2], [W / 2, -H / 2, W / 2, H / 2], [-W / 2, H / 2, gx - 1.4, H / 2], [gx + 1.4, H / 2, W / 2, H / 2]].forEach(q => C.valla(D, z, ...q)); [-1, 1].forEach(s => D.caja(['maderaP#f7f5ee', 'estuco#ecd9b4', 'pintura#2a2d30', 'corteza#7a6550', 'corteza#c9b69a', 'piedra#e0d8c6'][z], 0.2, [1.25, 1.6, 1.4, 1.5, 1.35, 1.9][z], 0.2, gx + s * 1.42, 0, H / 2)); this.rects.push([-W / 2, H / 2 - 0.12, gx - 1.4, H / 2 + 0.12], [gx + 1.4, H / 2 - 0.12, W / 2, H / 2 + 0.12]);
      if (z === 1 || z === 5) [[-W / 2 - 0.2, -H / 2 - 0.2, W / 2 + 0.2, -H / 2 + 0.2], [-W / 2 - 0.2, -H / 2, -W / 2 + 0.2, H / 2], [W / 2 - 0.2, -H / 2, W / 2 + 0.2, H / 2], [-W / 2, H / 2 - 0.2, W / 2, H / 2 + 0.2]].forEach(q => E.tapar(...q)); E.tapar(-99, H / 2 + 0.72, 99, 99);
      // jardineras junto a la casa y a los costados
      this.camas = []; const cama = (x, zz, w, d) => { if (this.ocup.some(o => x - w / 2 < o[2] && x + w / 2 > o[0] && zz - d / 2 < o[3] - 0.32 && zz + d / 2 > o[1])) return; C.cama(D, z, x, zz, w, d); this.camas.push([x, zz, w, d]); this.ocup.push([x - w / 2, zz - d / 2, x + w / 2, zz + d / 2]); this.vaciar(x - w / 2, zz - d / 2, x + w / 2, zz + d / 2); E.tapar(x - w / 2, zz - d / 2, x + w / 2, zz + d / 2); };
      const izq = gx - an - B[0], der = B[2] - gx - an; if (izq > 2.4) cama(B[0] + izq / 2 - 0.1, fz + 0.75, izq - 0.7, 1.15); if (der > 2.4) cama(gx + an + der / 2 + 0.1, fz + 0.75, der - 0.7, 1.15);
      if (z === 5) [-1, 1].forEach(s => { cama(gx + s * 3.1, H / 2 - 5, 2.4, 2.4); cama(gx + s * 3.1, H / 2 - 9.5, 2.4, 2.4); }); else { cama(-W / 2 + 0.95, H * 0.12, 1.15, H * 0.3); if (t.flores > 9) cama(W / 2 - 0.95, H * 0.16, 1.15, H * 0.3); }
      // elementos propios del mundo
      const pon = (w, d, f, redondo) => { for (let i = 0; i < 80; i++) { const x = (r() - 0.5) * (W - w - 2), zz = fz + 1.5 + d / 2 + r() * Math.max(0.1, H / 2 - fz - d - 2.6); if (!this.libre(x, zz, Math.max(w, d) / 2 + 0.25)) continue; D.en(x, 0, zz, 0, 1, () => f(D));
        if (redondo) { this.circ.push([x, zz, w / 2]); this.ocupC.push([x, zz, w / 2 + 0.15]); this.enRadio(x, zz, w / 2 + 0.2, k => this.tipo[k] = NADA); E.taparC(x, zz, w / 2); } else { this.rects.push([x - w / 2, zz - d / 2, x + w / 2, zz + d / 2]); this.ocup.push([x - w / 2, zz - d / 2, x + w / 2, zz + d / 2]); this.vaciar(x - w / 2, zz - d / 2, x + w / 2, zz + d / 2); if (redondo !== null) E.tapar(x - w / 2, zz - d / 2, x + w / 2, zz + d / 2); } return true; } return false; };
      if (z === 0) { pon(2, 0.8, C.banca, null); D.en(gx + 1.95, 0, H / 2 + 0.5, 0, 1, () => C.buzon(D)); } if (z === 1) { pon(3.5, 3.5, C.fuente, true); pon(2, 0.8, C.banca, null); }
      if (z === 2) { pon(6.4, 3.8, g => C.alberca(g, 6.4, 3.8)); pon(3.2, 2.6, C.sombrilla, null); } if (z === 3) { pon(5, 5, g => C.estanque(g, 2.3), true); for (let i = 0; i < 3; i++) pon(0.8, 0.8, C.farolPiedra, true); }
      if (z === 4) { pon(4.2, 4.2, g => C.estanque(g, 1.9, true), true); for (let i = 0; i < 4; i++) pon(0.4, 0.4, C.antorcha, true); } if (z === 5) { pon(3.5, 3.5, C.fuente, true); for (let i = 0; i < 4; i++) pon(0.8, 0.8, C.estatua, true); pon(2, 0.8, C.banca, null); }
      // árboles sanos que dan sombra
      const nA = 2 + Math.round(t.W / 14); this.sombras = []; for (let i = 0; i < nA; i++) { const p = this.lugar(1.5, 90); if (!p) break; const a = P.arbol(ARBOLES[z][Math.floor(r() * 3)], 1 + Math.floor(r() * 2)), h = a.userData.hojas; h.material = h.material.userData.nueva(); a.position.set(p[0], 0, p[1]); a.rotation.y = r() * 6; a.scale.setScalar(0.85 + r() * 0.2); a.userData.R = a.userData.r * a.scale.x; this.group.add(a); this.copas.push(a); this.circ.push([p[0], p[1], 0.35]); this.ocupC.push([p[0], p[1], 0.8]); this.sombras.push(p); this.enRadio(p[0], p[1], 0.4, k => this.tipo[k] = NADA); }
      // arbustos descuidados
      if (pide('arbustos')) { const O = P.FORMAS[z]; let n = t.arbustos; const pone = (x, zz) => { if (n <= 0 || !this.libre(x, zz, 0.72)) return; n--; this.objs.push({ k: 'arbusto', x, z: zz, r: 0.75, forma: O[Math.floor(r() * O.length)], flor: r() < 0.5 ? FLORES[z][Math.floor(r() * 3)][1] : null }); this.ocupC.push([x, zz, 0.85]); this.enRadio(x, zz, 0.62, k => this.tipo[k] = NADA); };
        for (let i = 0; i < 6; i++) { pone(gx - an - 1, H / 2 - 1.4 - i * 2.3); pone(gx + an + 1, H / 2 - 1.4 - i * 2.3); if (n < t.arbustos * 0.5) break; } for (let i = 0; i < 60 && n > 0; i++) { const p = this.lugar(0.8, 20); if (p) pone(p[0], p[1]); } }
      if (pide('arboles')) for (let i = 0; i < t.arboles; i++) { const p = this.lugar(1.1, 90) || this.lugar(0.7, 90); if (!p) break; this.objs.push({ k: 'arbol', x: p[0], z: p[1], r: 0.5 }); this.ocupC.push([p[0], p[1], 0.8]); this.enRadio(p[0], p[1], 0.35, k => this.tipo[k] = NADA); }
      if (pide('siembra')) for (let i = 0; i < t.parches; i++) { const p = this.lugar(1.2, 60) || this.hueco(); if (!p) break; const R = 1.4 + r() * 1.1; this.enRadio(p[0], p[1], R, k => { if (this.tipo[k] === ALTO && r() < 0.95) this.tipo[k] = TIERRA; }); }
      if (pide('hojas')) for (let i = 0; i < t.hojas; i++) { const s = this.sombras[i % Math.max(1, this.sombras.length)], p = s && i < this.sombras.length ? [s[0] + (r() - 0.5), s[1] + (r() - 0.5)] : this.lugar(0.8, 60) || this.hueco(); if (!p) break; this.enRadio(p[0], p[1], 1.5 + r() * 1.0, k => { if (this.tipo[k] === ALTO && r() < 0.88) { this.tipo[k] = CORTO; this.hoja[k] = 1; } }); }
      if (pide('maleza')) for (let i = 0; i < t.maleza; i++) { const p = this.lugar(0.35, 60); if (!p) break; this.objs.push({ k: 'maleza', x: p[0], z: p[1], r: 0.4 }); this.ocupC.push([p[0], p[1], 0.55]); }
      // los pasillos angostos entre la casa y la cerca ya vienen podados: ahí no cabe maniobrar
      const cb = this.casaBox; if (cb) { const a = cb[0] + W / 2 < 2.4, b = W / 2 - cb[2] < 2.4, c = cb[1] + H / 2 < 2.4; for (let k = 0; k < this.N; k++) { if (this.tipo[k] !== ALTO) continue; const x = this.cx(k), zz = this.cz(k), eX = x > cb[0] - 0.4 && x < cb[2] + 0.4, eZ = zz < cb[3] + 0.1; if (c && zz < cb[1] && eX || a && eZ && x < cb[0] || b && eZ && x > cb[2] || c && zz < cb[1] && (a && x < cb[0] || b && x > cb[2])) this.tipo[k] = CORTO; } }
      if (!pide('pasto')) for (let k = 0; k < this.N; k++) if (this.tipo[k] === ALTO) { this.tipo[k] = CORTO; this.raya[k] = Math.floor((k % this.nx) / 2) % 2; }
      // flores: huecos por plantar o plantas marchitas
      const h = []; this.camas.forEach(c => { const nx = Math.max(1, Math.floor((c[2] - 0.3) / 0.62)), nz = Math.max(1, Math.floor((c[3] - 0.3) / 0.62)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) h.push([c[0] + (i - (nx - 1) / 2) * 0.62, c[1] + (j - (nz - 1) / 2) * 0.62]); });
      const nF = pide('flores') ? t.flores : 0, nM = pide('riego') ? Math.round(3 + t.flores * 0.3) : 0; for (let i = h.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [h[i], h[j]] = [h[j], h[i]]; } h.slice(0, 70).forEach((p, i) => { this.objs.push({ k: 'flor', x: p[0], z: p[1], y: 0.21, r: 0.3, fl: Math.floor(r() * 3), est: i < nF ? 0 : i < nF + nM ? 1 : 2 }); });
      // gnomo escondido
      const g = this.lugar(0.4, 200) || [W / 2 - 1.2, -H / 2 + 1.2]; let mejor = g, md = 0; for (let i = 0; i < 14; i++) { const p = this.lugar(0.35, 20); if (p) { const d = Math.hypot(p[0] - gx, p[1] - H / 2); if (d > md) { md = d; mejor = p; } } } this.gnomo = { x: mejor[0], z: mejor[1], visto: false };
      MV.alrededores(this.group, z, W, H, r); this.camion = { x: gx + 4.6 > W / 2 + 4 ? gx - 4.6 : gx + 4.6, z: H / 2 + 5.1 }; this.inicio = [gx, H / 2 + 1.6];
    }
    contar() {
      const T0 = this.tot; for (let k = 0; k < this.N; k++) { if (this.tipo[k] === ALTO) T0.pasto++; if (this.hoja[k]) T0.hojas++; if (this.tipo[k] === TIERRA) { T0.siembra++; T0.riego++; } } const d = this.trab.dureza;
      this.objs.forEach(o => { if (o.k === 'maleza') { T0.maleza++; o.hp = o.hp0 = 2.2 * d; } if (o.k === 'arbusto') { T0.arbustos++; o.hp = o.hp0 = 5.5 * d; } if (o.k === 'arbol') { T0.arboles++; o.hp = o.hp0 = 7 * d; } if (o.k === 'flor') { if (o.est === 0) T0.flores++; if (o.est < 2) T0.riego++; o.hp = o.hp0 = 1.7 * d; } });
    }
    construir() {
      const G0 = this.group, r = this.r, N = this.N, z = this.z; G0.add(this.D.grupo()); this.D = null;
      for (let k = 0; k < N; k++) { this.pinta(k, true); this.ces.tramo(k, () => this.entero[k]++); if (this.tipo[k] === ALTO && !this.entero[k]) this.entero[k] = 1; } G0.add(this.ces.construir(PASTO[z]));
      let m = 0; this.instH = new Int32Array(N).fill(-1); this.giro = new Float32Array(N); for (let k = 0; k < N; k++) { this.giro[k] = r() * 6.28; if (this.hoja[k]) this.instH[k] = m++; }
      this.hojas = new T.InstancedMesh(P.hojarasca(), Jardin.mh || (Jardin.mh = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82 })), Math.max(1, m)); this.hojas.count = m; this.hojas.frustumCulled = false; this.hojas.castShadow = false; this.hojas.receiveShadow = true; G0.add(this.hojas); const c = new T.Color(); for (let k = 0; k < N; k++) if (this.instH[k] >= 0) { this.hojas.setColorAt(this.instH[k], c.set(HOJAS[z][Math.floor(r() * 3)])); this.mHoja(k); }
      // flores en lotes
      const fl = this.objs.filter(o => o.k === 'flor'), cu = [0, 0, 0]; fl.forEach(o => o.i = cu[o.fl]++); this.lot = FLORES[z].map((f, i) => cu[i] ? [new Lote(P.flor(f[0], f[1], f[2], i), cu[i], G0), new Lote(P.flor(f[0], f[1], f[2], i, true), cu[i], G0)] : null);
      const hueco = G.hacer(g => { g.torno('tierra#bfa98e', [[0.17, 0.0], [0.13, 0.045], [0.07, 0.015], [0, 0.002]], 0, 0, 0, 14); g.caja('madera#d8b88a', 0.035, 0.3, 0.012, 0, 0, -0.17); g.caja('maderaP#f0eadb', 0.12, 0.085, 0.012, 0, 0.24, -0.163); }); this.huecos = new Lote(hueco, Math.max(1, fl.length), G0); fl.forEach((o, i) => { o.h = i; this.verFlor(o); });
      this.objs.forEach(o => { if (o.k !== 'flor') this.crearObj(o); });
      const cm = M.camioneta(MV.p.equipo.camioneta); cm.position.set(this.camion.x, 0, this.camion.z); G0.add(cm); this.mCam = cm; this.rects.push([this.camion.x - 2.6, this.camion.z - 1, this.camion.x + 2.6, this.camion.z + 1]);
      const cx = this.gx + 2.25, cz = this.H / 2 + 1.35; this.cliente = { x: cx, z: cz }; this.circ.push([cx, cz, 0.35]); const id = this.trab.persona; MV.Gente.cargar(id).then(() => { if (this.fin) return; const p = this.pc = new MV.Gente.Persona(id); p.g.position.set(cx, 0.07, cz); p.g.rotation.y = -PI / 2; G0.add(p.g); });
      this.gnomo.m = M.gnomo(); this.gnomo.m.position.set(this.gnomo.x, 0, this.gnomo.z); this.gnomo.m.rotation.y = r() * 6; G0.add(this.gnomo.m);
      this.zonas = [{ x: this.camion.x, z: this.camion.z, r: 3.8, id: 'camion', t: 'Descargar mochila' }, { x: cx, z: cz, r: 2.1, id: 'cliente', t: 'Hablar con ' + this.trab.cliente }]; this.lim = { x0: -this.W / 2 + 0.35, x1: this.W / 2 - 0.35, z0: -this.H / 2 + 0.35, z1: this.H / 2 + 5 };
    }
    // Pasa el estado de un tramo al mapa fino. inicio: también dibuja la orilla sin podar
    pinta(k, inicio) {
      const t = this.tipo[k], d = this.ces.d, alto = this.trab.tareas.includes('pasto'); this.ces.tramo(k, q => { const i = q * 4; if (t === ALTO || t === NADA && inicio && alto) { d[i] = HA; d[i + 1] = 0; } else if (t === CORTO || t === NADA) { d[i] = HC; d[i + 1] = 0; if (t === CORTO) d[i + 2] = this.raya[k] ? 205 : 50; } else if (t === TIERRA) { d[i] = 0; d[i + 1] = 255; d[i + 3] = 0; } else if (t === SEMBRADO) { d[i] = 0; d[i + 1] = 255; d[i + 3] = 95; } else { d[i] = HC * this.crec[k]; d[i + 1] = this.crec[k] > 0.35 ? 255 * (1 - (this.crec[k] - 0.35) / 0.65) : 255; d[i + 3] = 235 * (1 - this.crec[k] * 0.9); d[i + 2] = 205; } }); this.ces.toca();
    }
    mHoja(k) { const i = this.instH[k]; if (i < 0) return; const m = this._m || (this._m = new T.Matrix4()), e = this.hoja[k] ? 1.05 : 0, c = Math.cos(this.giro[k]) * e, s = Math.sin(this.giro[k]) * e; m.set(c, 0, s, this.cx(k), 0, e, 0, 0.035, -s, 0, c, this.cz(k), 0, 0, 0, 1); this.hojas.setMatrixAt(i, m); this.hojas.instanceMatrix.needsUpdate = true; }
    crearObj(o) {
      const r = this.r; if (o.k === 'maleza') { o.m = P.maleza(r); o.m.rotation.y = r() * 6; o.m.scale.setScalar(0.9 + r() * 0.35); } if (o.k === 'arbol') { o.m = P.seco(r); o.m.rotation.y = r() * 6; this.circ.push(o.col = [o.x, o.z, 0.3]); }
      if (o.k === 'arbusto') { o.sug = o.forma; o.m = P.arbusto(o.forma, r, o.flor); o.m.rotation.y = o.forma === 'cubo' ? 0 : r() * 6; this.circ.push([o.x, o.z, 0.68]); } o.m.position.set(o.x, 0, o.z); this.group.add(o.m);
    }
    // cambia un arbusto de forma (sólo antes de empezar a podarlo)
    rehacer(o, forma) { const ry = o.m.rotation.y; this.group.remove(o.m); G.liberar(o.m); o.forma = forma; o.m = P.arbusto(forma, MV.rng(Math.round(o.x * 97 + o.z * 31) + 500), o.flor); o.m.position.set(o.x, 0, o.z); o.m.rotation.y = ry; this.group.add(o.m); }
    podado1(o) { o.hp = 0; o.m.userData.crece(0); if (o.m.userData.flores) o.m.userData.flores.visible = true; MV.audio.fx('listo'); MV.desecho(8); this.anima(o.m, 'rebota'); this.sumar('arbustos', 1, o.x, o.z); }
    verFlor(o, s) { const L = this.lot[o.fl], gi = (o.x * 7 + o.z * 3) % 6, e = 1.15 * (s === undefined ? 1 : s); this.huecos.pon(o.h, o.x, o.y, o.z, 0, o.est === 0 ? 1 : 0); L[0].pon(o.i, o.x, o.y, o.z, gi, o.est === 2 ? e : 0); L[1].pon(o.i, o.x, o.y, o.z, gi, o.est === 1 ? [e, e * 0.72, e] : 0, 0.22); }

    // ---- fases: sólo se trabaja la fase abierta
    faseActual() { for (let i = 0; i < this.fases.length; i++) if (this.fases[i].t.some(k => this.hecho[k] < this.tot[k])) return i; return this.fases.length; }
    abierta(tarea) { const f = this.fases[this.faseActual()]; return !f || f.i >= MV.faseDe(tarea); }
    // ---- trabajo
    sumar(tarea, n, x, z) {
      const f = this.faseActual(); this.hecho[tarea] += n; this.trabajoHecho += n; MV.contar(tarea, n);
      while (this.sorpresas.length && this.sorpresas.some(s => this.trabajoHecho >= s)) { this.sorpresas.splice(this.sorpresas.findIndex(s => this.trabajoHecho >= s), 1); this.soltar(x, z); }
      if (this.hecho[tarea] === this.tot[tarea]) { if (tarea === 'pasto') this.orillas(); MV.tareaLista(tarea); if (this.faseActual() > f && this.fases[f]) MV.faseLista(this.fases[f], this.fases[f + 1]); }
    }
    orillas() { const d = this.ces.d, w = this.ces; for (let i = 0; i < w.tapa.length; i++) if (!w.tapa[i] && d[i * 4] > HC) w.sube.add(i); }
    soltar(x, z) {
      const e = MV.sortearEspecie(this.z, Math.random, MV.sucursalSuerte()), c = MV.RAREZA[e.r].c, g = new T.Group(); g.add(M.semilla(c)); const h = new T.Mesh(new T.CylinderGeometry(0.03, 0.16, 2.6, 14, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); h.position.y = 1.2; g.add(h);
      g.position.set(x, 0.55, z); this.group.add(g); this.drops.push({ e, x, z, m: g, t: 0 }); MV.audio.fx('raro'); MV.ui.aviso('Apareció una semilla ' + MV.RAREZA[e.r].n.toLowerCase() + ', recógela', c); if (MV.p.mascota === 'gato' && !this._doble) { this._doble = true; this.soltar(x + 1.1, z); this._doble = false; }
    }
    // Herramientas de suelo: podadora, rastrillo, sembradora y regadera.
    suelo(h, x, z, R, dx, dz) {
      if (h === 'podadora') return this.podar(x, z, dx, dz, R * 2, R * 2); if (!this.abierta(MV.herr[h].tarea)) return 0; let n = 0; const Q = MV.part;
      this.enRadio(x, z, R, k => {
        const t = this.tipo[k], X = this.cx(k), Z = this.cz(k);
        if (h === 'rastrillo' && this.hoja[k]) { this.hoja[k] = 0; this.mHoja(k); n++; Q.emite(X, 0.15, Z, HOJAS[this.z][k % 3], 3, 2.4, null, 1); MV.desecho(0.8); this.sumar('hojas', 1, X, Z); }
        if (h === 'semillas' && t === TIERRA) { this.tipo[k] = SEMBRADO; this.pinta(k); n++; Q.emite(X, 0.5, Z, '#d8c08a', 3, 0.7); this.sumar('siembra', 1, X, Z); }
        if (h === 'regadera' && t === SEMBRADO) { this.tipo[k] = CRECE; this.crec[k] = 0; this.raya[k] = 1; this.vivas.add(k); this.pinta(k); n++; this.sumar('riego', 1, X, Z); }
      });
      if (h === 'regadera') this.objs.forEach(o => { if (o.k === 'flor' && o.est === 1 && Math.hypot(o.x - x, o.z - z) < R + 0.35) { this.florece(o); n++; } }); return n;
    }
    // Corta exactamente la franja que cubre la máquina: W de ancho, L de largo, orientada hacia (fx, fz).
    // Un tramo cuenta como podado con el 60 % cortado; lo que sobra sigue alto hasta que se poda alrededor.
    podar(x, z, fx, fz, W, L) {
      if (!this.abierta('pasto')) return 0; const E = this.ces, d = E.d, raya = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 1 : 0) : (fz > 0 ? 1 : 0), a = W / 2, b = L / 2, R = Math.hypot(a, b), toc = new Set(); let c = 0, n = 0;
      E.rect(x - R, z - R, x + R, z + R, (q, i, j) => {
        const X = E.x0 + (i + 0.5) * PX - x, Z = E.z0 + (j + 0.5) * PX - z; if (E.tapa[q] || Math.abs(X * fz - Z * fx) > a || Math.abs(X * fx + Z * fz) > b) return; const p = q * 4; if (d[p] < HC - 2 || d[p + 1] > 60) return; const u = Math.floor((i - E.m) / F), v = Math.floor((j - E.m) / F), k = u >= 0 && v >= 0 && u < this.nx && v < this.nz ? v * this.nx + u : -1; if (k >= 0 && this.hoja[k]) return;
        d[p + 2] = raya ? 205 : 50; if (d[p] > HC) { d[p] = HC; E.sube.delete(q); c++; if (k >= 0) { this.cort[k]++; toc.add(k); } } }); E.toca();
      toc.forEach(k => { if (this.tipo[k] === ALTO && this.cort[k] >= this.entero[k] * 0.6) { this.raya[k] = raya; this.podado(k); n++; } }); if (c && Math.random() < 0.5) MV.part.emite(x, 0.1, z, VERDE[this.z], 1, 1.3); return n + (c ? 0.5 : 0);
    }
    podado(k) { this.tipo[k] = CORTO; this.vecinos(k); MV.desecho(0.35); this.sumar('pasto', 1, this.cx(k), this.cz(k)); }
    // las orillas junto a caminos y muros bajan cuando ya no queda pasto alto al lado
    vecinos(k) { const nx = this.nx, nz = this.nz, E = this.ces, ve = (q, f) => { const a = q % nx, b = Math.floor(q / nx); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (a + i >= 0 && b + j >= 0 && a + i < nx && b + j < nz) f((b + j) * nx + a + i); }; ve(k, q => { if (this.tipo[q] !== NADA && this.tipo[q] !== CORTO) return; let hay = false; ve(q, w => { if (this.tipo[w] === ALTO) hay = true; }); if (!hay) E.tramo(q, w => { if (E.d[w * 4] > HC) E.sube.add(w); }); }); }
    florece(o) { o.est = 2; this.verFlor(o, 0.05); this.anim.push({ o, tipo: 'brota', t: 0 }); MV.part.emite(o.x, 0.6, o.z, FLORES[this.z][o.fl][1], 5, 1.3, null, 1); MV.audio.fx('pop'); this.sumar('riego', 1, o.x, o.z); }
    pendiente(o, h) { const t = MV.herr[h].tarea; return (t === 'maleza' && o.k === 'maleza' || t === 'arbustos' && o.k === 'arbusto' || t === 'arboles' && o.k === 'arbol') ? o.hp > 0 : t === 'flores' ? o.k === 'flor' && o.est === 0 : t === 'riego' ? o.k === 'flor' && o.est === 1 : false; }
    objetivo(h, x, z, alc) { if (!this.abierta(MV.herr[h].tarea)) return null; let m = null, d = alc; for (const o of this.objs) { if (!this.pendiente(o, h)) continue; const q = Math.hypot(o.x - x, o.z - z) - o.r; if (q < d) { d = q; m = o; } } return m; }
    // Pendiente más cercano sin importar la herramienta: para sugerir cuál usar.
    sugerencia(x, z) {
      let m = null, d = 1.7; const ab = h => this.abierta(MV.herr[h].tarea);
      for (const o of this.objs) { const h = o.k === 'maleza' && o.hp > 0 ? 'azadon' : o.k === 'arbusto' && o.hp > 0 ? 'tijeras' : o.k === 'arbol' && o.hp > 0 ? 'hacha' : o.k === 'flor' && o.est === 0 ? 'pala' : o.k === 'flor' && o.est === 1 ? 'regadera' : null; if (!h || !ab(h)) continue; const q = Math.hypot(o.x - x, o.z - z) - o.r; if (q < d) { d = q; m = h; } }
      if (m) return m; const k = this.ix(x, z); if (k < 0) return null; const t = this.tipo[k], h = this.hoja[k] ? 'rastrillo' : t === ALTO ? 'podadora' : t === TIERRA ? 'semillas' : t === SEMBRADO ? 'regadera' : null; return h && ab(h) ? h : null;
    }
    golpe(o, dano) {
      const Q = MV.part, fx = MV.audio.fx; o.hp -= dano; if (o.hp <= o.hp0 * 0.05) o.hp = 0; o.sac = 1;
      if (o.k === 'maleza') { fx('raiz'); Q.emite(o.x, 0.15, o.z, '#6b4a34', 6, 1.9); if (o.hp <= 0) { fx('pop'); Q.emite(o.x, 0.4, o.z, '#7d8f45', 7, 2.3); MV.desecho(3); this.anima(o.m, 'sale'); this.sumar('maleza', 1, o.x, o.z); } }
      if (o.k === 'arbusto') { fx('tijera'); const v = Math.max(0, o.hp / o.hp0); o.m.userData.crece(v); const a = Math.random() * 6.3; Q.emite(o.x + Math.cos(a) * 0.5, 0.5 + Math.random() * 0.8, o.z + Math.sin(a) * 0.5, VERDE[this.z], 9, 2, null, 1); if (o.hp <= 0) this.podado1(o); }
      if (o.k === 'arbol') {
        fx('hacha'); Q.emite(o.x, 0.85, o.z, '#d8b98c', 7, 2.4); if (o.hp <= 0) { this.circ.splice(this.circ.indexOf(o.col), 1); const an = Math.atan2(o.x - MV.j.x, o.z - MV.j.z); o.m.rotation.order = 'YXZ'; o.m.rotation.y = an; this.anima(o.m, 'cae', () => { fx('cae'); Q.emite(o.x + Math.sin(an) * 1.6, 0.2, o.z + Math.cos(an) * 1.6, '#b9a07c', 20, 3); for (let i = 0; i < 4; i++) { const t = M.tronco(); t.position.set(o.x + Math.sin(an) * (0.5 + i * 0.75), 0.1, o.z + Math.cos(an) * (0.5 + i * 0.75)); t.rotation.y = an + PI / 2 + (i - 1.5) * 0.3; this.group.add(t); this.anima(t, 'vuela', null, 0.35 + i * 0.12); } });
          const tc = M.tocon(); tc.position.set(o.x, 0, o.z); this.group.add(tc); this.anima(tc, 'hunde', null, 2); MV.desecho(25); this.sumar('arboles', 1, o.x, o.z); }
      }
      if (o.k === 'flor') { fx('raiz'); Q.emite(o.x, 0.35, o.z, '#5d4030', 5, 1.7); if (o.hp <= 0) { o.est = 1; this.verFlor(o); fx('pop'); this.sumar('flores', 1, o.x, o.z); } }
    }
    anima(m, tipo, fin, espera) { this.anim.push({ m, tipo, t: -(espera || 0), fin, e: m.scale.clone(), y: m.position.y }); }
    // Al 95 % la tarea se completa sola: nadie busca la última hojita. Cada arbusto, árbol, maleza o flor también cede al 95 % de su propio trabajo (ver golpe).
    remate(tarea) {
      const f = this.tot[tarea] - this.hecho[tarea]; if (!f || !this.abierta(tarea) || f > Math.max({ pasto: 6, hojas: 6, siembra: 6 }[tarea] || 0, this.tot[tarea] * 0.05 + 1e-6)) return;
      const suelo = { pasto: ['podadora', k => this.tipo[k] === ALTO], hojas: ['rastrillo', k => this.hoja[k]], siembra: ['semillas', k => this.tipo[k] === TIERRA], riego: ['regadera', k => this.tipo[k] === SEMBRADO] }[tarea], ob = this.objs.filter(o => tarea === 'maleza' ? o.k === 'maleza' && o.hp > 0 : o.k === 'flor' && o.est === { flores: 0, riego: 1 }[tarea]);
      if (tarea === 'riego') { let n = ob.length; for (let k = 0; k < this.N; k++) if (suelo[1](k)) n++; if (n < f) return; } // aún falta sembrar o plantar
      if (suelo) for (let k = 0; k < this.N; k++) if (suelo[1](k)) tarea === 'pasto' ? this.podado(k) : this.suelo(suelo[0], this.cx(k), this.cz(k), 0.4, 0, 1); ob.forEach(o => { if (tarea === 'riego') { if (o.est === 1) this.florece(o); } else this.golpe(o, 1e9); });
    }
    avance() { let s = 0, w = 0; for (const k in this.tot) if (this.tot[k]) { const p = { pasto: 3, arbustos: 2, arboles: 1.5 }[k] || 1; w += p; s += p * this.hecho[k] / this.tot[k]; } return w ? s / w : 1; }
    faltantes(h) { // puntos pendientes de una herramienta, para el rastreador
      const l = [], t = MV.herr[h].tarea; this.objs.forEach(o => { if (this.pendiente(o, h)) l.push([o.x, { arbol: 3.9, arbusto: 2.2, maleza: 1.3, flor: 1 }[o.k], o.z]); }); const q = t === 'pasto' ? k => this.tipo[k] === ALTO : t === 'hojas' ? k => this.hoja[k] : t === 'siembra' ? k => this.tipo[k] === TIERRA : t === 'riego' ? k => this.tipo[k] === SEMBRADO : null;
      if (q) { const c = []; for (let k = 0; k < this.N; k++) if (q(k)) c.push(k); const paso = Math.max(1, Math.ceil(c.length / 70)); for (let i = 0; i < c.length; i += paso) l.push([this.cx(c[i]), 1.1, this.cz(c[i])]); } return l.slice(0, 120);
    }
    actualizar(dt) {
      const E = this.ces, d = E.d; if (E.sube.size) { const b = dt * 110; for (const q of E.sube) { const i = q * 4, v = d[i] - b; if (v <= HC) { d[i] = HC; E.sube.delete(q); } else d[i] = v; } E.toca(); }
      for (const k of this.vivas) { this.crec[k] = Math.min(1, this.crec[k] + dt / 4); if (this.crec[k] >= 1) { this.tipo[k] = CORTO; this.vivas.delete(k); } this.pinta(k); }
      E.sube1(); E.pasto.ver(G.cam);
      if (this.clima === 'lluvia') { this._ll = (this._ll || 0) + dt; if (this._ll > 0.5) { this._ll = 0; const c = []; for (let k = 0; k < this.N; k++) if (this.tipo[k] === SEMBRADO) c.push(k); if (c.length) { const k = c[Math.floor(Math.random() * c.length)]; this.suelo('regadera', this.cx(k), this.cz(k), 0.9, 0, 1); } } }
      for (const o of this.objs) if (o.sac > 0 && o.m) { o.sac = Math.max(0, o.sac - dt * 5); if (o.hp > 0) o.m.rotation.z = Math.sin(o.sac * 18) * o.sac * 0.05; }
      for (let i = this.anim.length - 1; i >= 0; i--) { const a = this.anim[i]; a.t += dt; if (a.t < 0) continue; const t = a.t; let fin = false;
        if (a.tipo === 'sale') { a.m.position.y = a.y + t * 3 - t * t * 5; a.m.rotation.x += dt * 5; a.m.scale.copy(a.e).multiplyScalar(Math.max(0.01, 1 - t * 1.8)); fin = t > 0.54; if (fin) a.m.visible = false; }
        if (a.tipo === 'rebota') { const s = 1 + Math.sin(t * 14) * 0.04 * Math.max(0, 1 - t * 2); a.m.scale.set(a.e.x / s, a.e.y * s, a.e.z / s); fin = t > 0.5; if (fin) a.m.scale.copy(a.e); }
        if (a.tipo === 'brota') { const s = Math.min(1, t * 1.7); this.verFlor(a.o, 0.05 + 0.95 * (1 - Math.pow(1 - s, 3))); fin = s >= 1; }
        if (a.tipo === 'cae') { a.m.rotation.x = Math.min(PI / 2, t * t * 1.7); fin = a.m.rotation.x >= PI / 2; if (fin) a.m.visible = false; }
        if (a.tipo === 'vuela') { const J = MV.j; a.m.position.x += (J.x - a.m.position.x) * dt * 5; a.m.position.z += (J.z - a.m.position.z) * dt * 5; a.m.position.y = 0.1 + Math.sin(Math.min(1, t * 1.6) * PI) * 1.2; a.m.scale.copy(a.e).multiplyScalar(Math.max(0.05, 1 - t * 1.4)); fin = t > 0.62; if (fin) { this.group.remove(a.m); MV.audio.fx('pop'); } }
        if (a.tipo === 'hunde') { a.m.position.y = -t * 0.5; fin = t > 0.7; if (fin) this.group.remove(a.m); } if (fin) { this.anim.splice(i, 1); if (a.fin) a.fin(); }
      }
      const J = MV.j; for (let i = this.drops.length - 1; i >= 0; i--) { const q = this.drops[i]; q.t += dt; q.m.children[0].rotation.y += dt * 1.4; q.m.position.y = 0.55 + Math.sin(q.t * 2.2) * 0.07; if (q.t > 0.5 && Math.hypot(q.x - J.x, q.z - J.z) < 1.5) { this.group.remove(q.m); this.drops.splice(i, 1); MV.ganarSemilla(q.e, true); } }
      if (!this.gnomo.visto && Math.hypot(this.gnomo.x - J.x, this.gnomo.z - J.z) < 1.3) { this.gnomo.visto = true; this.anima(this.gnomo.m, 'rebota'); MV.hallarGnomo(this); }
      if (this.pc) { const t = MV.uni.t.value, f = this.avance() >= 0.999, dx = J.x - this.cliente.x, dz = J.z - this.cliente.z, ce = Math.hypot(dx, dz) < 7; let a = ce ? Math.atan2(dx, dz) + PI / 2 : 0; a = MV.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.2, 1.2); this._mi = (this._mi || 0) + (a - (this._mi || 0)) * Math.min(1, dt * 4); this.pc.pose({ vel: 0, t, mira: [0.06, this._mi], giro: this._mi * 0.35, saluda: f || ce && Math.hypot(dx, dz) > 3.5 && t % 9 < 2 }); }
      this._rem = (this._rem || 0) + dt; if (this._rem > 0.6) { this._rem = 0; ['maleza', 'pasto', 'hojas', 'flores', 'siembra', 'riego'].forEach(k => this.remate(k)); }
    }
    // ---- guardar a medias
    guardar() {
      const rl = a => { let s = '', i = 0; while (i < a.length) { let j = i; while (j < a.length && a[j] === a[i]) j++; s += a[i] + (j - i).toString(36) + '.'; i = j; } return s; };
      return { id: this.trab.id, sem: this.semilla, t: rl(Array.from(this.tipo, t => t === CRECE ? CORTO : t)), h: rl(this.hoja), y: rl(this.raya), o: this.objs.map(o => o.k === 'flor' ? o.est : Math.max(0, Math.round(o.hp / o.hp0 * 100))), f: this.objs.filter(o => o.k === 'arbusto').map(o => o.forma === o.sug ? '' : o.forma).join(), g: this.gnomo.visto ? 1 : 0, s: this.sorpresas, w: this.trabajoHecho, extra: MV.job ? { bolsa: MV.job.bolsa, ganado: MV.job.ganado, fases: MV.job.fases } : null };
    }
    restaurar(c) {
      const de = (s, a) => { let i = 0; s.split('.').forEach(p => { if (!p) return; const v = +p[0], n = parseInt(p.slice(1), 36); for (let k = 0; k < n && i < a.length; k++) a[i++] = v; }); }; de(c.t, this.tipo); de(c.h, this.hoja); de(c.y, this.raya); for (let k = 0; k < this.N; k++) { if (this.tipo[k] !== NADA) this.pinta(k); this.mHoja(k); } for (let k = 0; k < this.N; k++) if (this.tipo[k] === CORTO) this.vecinos(k);
      if (c.f) { const f = c.f.split(','); this.objs.filter(o => o.k === 'arbusto').forEach((o, i) => { if (f[i]) this.rehacer(o, f[i]); }); }
      this.objs.forEach((o, i) => { const v = c.o[i]; if (v === undefined) return; if (o.k === 'flor') { if (o.est !== v) { o.est = v; this.verFlor(o); } return; } o.hp = o.hp0 * v / 100; if (o.k === 'arbusto') { o.m.userData.crece(v / 100); if (v <= 0 && o.m.userData.flores) o.m.userData.flores.visible = true; } if (v <= 0 && o.k !== 'arbusto') { o.m.visible = false; if (o.k === 'arbol') this.circ.splice(this.circ.indexOf(o.col), 1); } });
      this.gnomo.visto = !!c.g; this.sorpresas = c.s || []; this.trabajoHecho = c.w || 0; const f = { pasto: 0, hojas: 0, siembra: 0, riego: 0, maleza: 0, arbustos: 0, arboles: 0, flores: 0 };
      for (let k = 0; k < this.N; k++) { if (this.tipo[k] === ALTO) f.pasto++; if (this.hoja[k]) f.hojas++; if (this.tipo[k] === TIERRA) f.siembra++; if (this.tipo[k] === TIERRA || this.tipo[k] === SEMBRADO) f.riego++; } this.objs.forEach(o => { if (o.k === 'maleza' && o.hp > 0) f.maleza++; if (o.k === 'arbusto' && o.hp > 0) f.arbustos++; if (o.k === 'arbol' && o.hp > 0) f.arboles++; if (o.k === 'flor') { if (o.est === 0) f.flores++; if (o.est < 2) f.riego++; } }); for (const k in f) this.hecho[k] = this.tot[k] - f[k]; if (!f.pasto) this.orillas();
    }
    destruir() { this.fin = true; if (this.pc) this.pc.liberar(); this.copas.forEach(a => a.userData.hojas.material.dispose()); G.liberar(this.group); this.ces.destruir(); }
  }
  MV.Jardin = Jardin; MV.CS = CS;
})();
