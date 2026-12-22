/* Mano Verde · modelos 3D.
   Todo se construye con piezas simples y color por vértice, y se une en una sola
   malla por objeto para que el juego corra bien en teléfonos. */
(function () {
  'use strict';
  const T = THREE, cache = {};
  const _c = {}, col = c => _c[c] || (_c[c] = new T.Color(c));
  const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c3 = new T.Vector3();
  const q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), mL = new T.Matrix4(), mW = new T.Matrix4();

  function base(k, f) {
    if (!cache[k]) { let g = f(); if (g.index) g = g.toNonIndexed(); cache[k] = g.attributes.position.array; }
    return cache[k];
  }

  class Geo {
    constructor() { this.p = []; this.n = []; this.c = []; this.pila = [new T.Matrix4()]; this.h = 1; }
    pieza(pos, color, x, y, z, rx, ry, rz, sx, sy, sz) {
      mL.compose(v.set(x || 0, y || 0, z || 0), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), s.set(sx, sy, sz));
      mW.multiplyMatrices(this.pila[this.pila.length - 1], mL);
      const k = col(color), P = this.p, N = this.n, C = this.c;
      for (let i = 0; i < pos.length; i += 9) {
        a.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(mW);
        b.set(pos[i + 3], pos[i + 4], pos[i + 5]).applyMatrix4(mW);
        c3.set(pos[i + 6], pos[i + 7], pos[i + 8]).applyMatrix4(mW);
        P.push(a.x, a.y, a.z, b.x, b.y, b.z, c3.x, c3.y, c3.z);
        const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = c3.x - a.x, wy = c3.y - a.y, wz = c3.z - a.z;
        let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        this.h = (this.h * 16807) % 2147483647;
        const j = 0.96 + (this.h % 100) / 100 * 0.08;
        for (let t = 0; t < 3; t++) { N.push(nx, ny, nz); C.push(k.r * j, k.g * j, k.b * j); }
      }
      return this;
    }
    // En caja, cilindro y cono, y es la base de la pieza.
    caja(c, w, h, d, x, y, z, rx, ry, rz) { return this.pieza(base('caja', () => new T.BoxGeometry(1, 1, 1)), c, x, (y || 0) + h / 2, z, rx, ry, rz, w, h, d); }
    cil(c, r1, r2, h, x, y, z, seg, rx, ry, rz) {
      seg = seg || 8; const m = Math.max(r1, r2) || 1, k = (r1 / m).toFixed(2) + '/' + (r2 / m).toFixed(2) + '/' + seg;
      return this.pieza(base('cil' + k, () => new T.CylinderGeometry(r1 / m, r2 / m, 1, seg)), c, x, (y || 0) + h / 2, z, rx, ry, rz, m, h, m);
    }
    cono(c, r, h, x, y, z, seg, rx, ry, rz) { return this.cil(c, 0, r, h, x, y, z, seg || 7, rx, ry, rz); }
    bola(c, r, x, y, z, sx, sy, sz, det) { det = det === undefined ? 1 : det; return this.pieza(base('ico' + det, () => new T.IcosahedronGeometry(1, det)), c, x, y, z, 0, r * 7, 0, r * (sx || 1), r * (sy || 1), r * (sz || 1)); }
    toro(c, R, r, x, y, z, rx, ry, rz) { return this.pieza(base('toro' + (r / R).toFixed(2), () => new T.TorusGeometry(1, r / R, 6, 16)), c, x, y, z, rx, ry, rz, R, R, R); }
    // Techo de dos aguas (cumbrera sobre x) o de cuatro aguas si se da 'cum'.
    techo(c, w, h, d, x, y, z, ry, cum) {
      const k = cum === undefined ? 1 : cum;
      const p = base('techo' + k.toFixed(2), () => {
        const X = 0.5, Z = 0.5, t = [], g = new T.BufferGeometry(), r = k * 0.5;
        const A = [-X, 0, Z], B = [X, 0, Z], C = [X, 0, -Z], D = [-X, 0, -Z], E = [-r, 1, 0], F = [r, 1, 0];
        [[A, B, F], [A, F, E], [C, D, E], [C, E, F], [B, C, F], [D, A, E], [A, C, B], [A, D, C]].forEach(f => f.forEach(q => t.push(...q)));
        g.setAttribute('position', new T.Float32BufferAttribute(t, 3)); return g;
      });
      return this.pieza(p, c, x, y, z, 0, ry, 0, w, h, d);
    }
    en(x, y, z, ry, esc, f) {
      const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(esc || 1, esc || 1, esc || 1));
      this.pila.push(m.premultiply(this.pila[this.pila.length - 1])); f(this); this.pila.pop(); return this;
    }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      return g;
    }
    malla(mat, sinSombra) {
      const m = new T.Mesh(this.geo(), mat || M.mat);
      m.castShadow = !sinSombra; m.receiveShadow = true; return m;
    }
  }

  const M = MV.M = { Geo };
  M.mat = new T.MeshLambertMaterial({ vertexColors: true });
  M.matLuz = new T.MeshBasicMaterial({ vertexColors: true });
  M.matMut = {
    dorada: new T.MeshLambertMaterial({ vertexColors: false, color: '#ffc928', emissive: '#7a4a00' }),
    rocio: new T.MeshLambertMaterial({ vertexColors: true, color: '#a8e4ff', emissive: '#0a3a55' }),
    lunar: new T.MeshLambertMaterial({ vertexColors: true, color: '#b3bbff', emissive: '#2a2f8a' }),
    arcoiris: new T.MeshLambertMaterial({ vertexColors: false, color: '#ff5aa0', emissive: '#401030' })
  };
  const hacer = f => { const g = new Geo(); f(g); return g.malla(); };
  M.hacer = hacer;
  const PI = Math.PI;

  // ----------------------------------------------------------- vegetación
  M.arbol = {
    redondo(g, r, c) {
      c = c || ['#4f9e3f', '#5fb04a', '#74c257']; const h = 1.6 + r() * 0.8;
      g.cil('#7a5233', 0.17, 0.28, h, 0, 0, 0, 7); g.cil('#7a5233', 0.08, 0.12, 0.9, 0.3, h * 0.6, 0, 5, 0, 0, -0.8);
      g.bola(c[0], 1.35, 0, h + 0.75, 0, 1, 0.85, 1); g.bola(c[1], 0.95, 0.75, h + 1.15, 0.25); g.bola(c[1], 0.85, -0.7, h + 1.05, 0.35); g.bola(c[2], 0.85, 0.05, h + 1.75, -0.1);
    },
    cerezo(g, r) { M.arbol.redondo(g, r, ['#f29bbd', '#f9b9d0', '#ffd7e4']); },
    jacaranda(g, r) { M.arbol.redondo(g, r, ['#8a63cf', '#a27fe0', '#bda2ee']); },
    pino(g, r) {
      g.cil('#6d482d', 0.14, 0.2, 1, 0, 0, 0, 6);
      ['#2f7a45', '#378a4e', '#429b59'].forEach((c, i) => g.cono(c, 1.25 - i * 0.3, 1.5, 0, 0.8 + i * 0.85, 0, 8, 0, i));
    },
    cipres(g) { g.cil('#6d482d', 0.1, 0.13, 0.5, 0, 0, 0, 6); g.bola('#2f7548', 0.55, 0, 2, 0, 1, 3, 1); g.bola('#3b8a55', 0.45, 0.08, 2.5, 0.08, 1, 2.8, 1); },
    palma(g, r) {
      const h = 3 + r() * 1.3; let x = 0; const inc = (r() - 0.5) * 0.22;
      for (let i = 0; i < 6; i++) { g.cil(i % 2 ? '#a57c4f' : '#96703f', 0.14, 0.18, h / 6 + 0.03, x, i * h / 6, 0, 7); x += inc; }
      for (let i = 0; i < 8; i++) { const an = i / 8 * PI * 2;
        g.en(x, h, 0, an, 1, () => { g.caja(i % 2 ? '#3f9e4a' : '#52b255', 0.42, 0.05, 1.1, 0, 0.08, 0.5, -0.25); g.caja(i % 2 ? '#3a9245' : '#49a64e', 0.34, 0.05, 1.1, 0, -0.16, 1.4, 0.62); }); }
      g.bola('#8a5a2c', 0.16, x + 0.15, h - 0.12, 0.1, 1, 1, 1, 0); g.bola('#8a5a2c', 0.16, x - 0.12, h - 0.14, 0.12, 1, 1, 1, 0);
    },
    bambu(g, r) {
      for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 1.1, z = (r() - 0.5) * 1.1, h = 2.6 + r() * 1.6;
        g.cil(i % 2 ? '#7bb84f' : '#8fc95c', 0.07, 0.08, h, x, 0, z, 6, 0, 0, (r() - 0.5) * 0.12);
        for (let k = 1; k < 4; k++) g.cil('#5d963a', 0.09, 0.09, 0.05, x, h * k / 4, z, 6);
        g.bola('#5aa845', 0.4, x + 0.1, h, z, 1.2, 0.55, 1, 0); }
    },
    ceiba(g, r) {
      g.cil('#8a7a5c', 0.3, 0.55, 3, 0, 0, 0, 7); for (let i = 0; i < 4; i++) g.caja('#7d6d50', 0.14, 1, 0.8, Math.cos(i * 1.57) * 0.4, 0, Math.sin(i * 1.57) * 0.4, 0, -i * 1.57 + 1.57);
      g.bola('#2f8a4a', 1.9, 0, 3.6, 0, 1.15, 0.5, 1.15); g.bola('#3f9f56', 1.3, 0.8, 4.1, 0.2, 1, 0.5, 1); g.bola('#52b564', 1.1, -0.7, 4.2, -0.2, 1, 0.5, 1);
    }
  };
  M.arbolSeco = r => hacer(g => {
    const h = 2.7 + r() * 0.7, c = '#8c7863', d = '#75624f';
    g.cil(c, 0.17, 0.3, h, 0, 0, 0, 7);
    for (let i = 0; i < 5; i++) { const an = i * 1.35 + r(), y = h * (0.45 + i * 0.12), L = 1.1 - i * 0.1;
      g.en(0, y, 0, an, 1, () => { g.cil(d, 0.05, 0.1, L, 0.38, -0.1, 0, 5, 0, 0, -0.9); g.cil(d, 0.02, 0.05, 0.6, 0.85, 0.35, 0, 4, 0, 0, -0.25); g.bola('#b98d45', 0.17, 0.95, 0.85, 0, 1, 0.6, 1, 0); }); }
  });
  M.tocon = () => hacer(g => { g.cil('#75624f', 0.28, 0.34, 0.3, 0, 0, 0, 8); g.cil('#d9b98a', 0.24, 0.24, 0.02, 0, 0.3, 0, 8); });
  M.tronco = () => hacer(g => { g.cil('#8c7863', 0.2, 0.2, 0.7, 0, 0, 0, 8, 0, 0, PI / 2); g.cil('#d9b98a', 0.17, 0.17, 0.72, 0, 0, 0, 8, 0, 0, PI / 2); });

  M.FORMAS = [['cubo', 'bola'], ['bola', 'maceta'], ['cubo', 'domo'], ['nube', 'domo'], ['bola', 'tropical'], ['espiral', 'pajaro', 'cono', 'cubo']];
  M.arbusto = (forma, flor) => hacer(g => {
    const A = '#3f8f45', B = '#4fa351', C = '#62b75f';
    if (forma === 'cubo') { g.caja(A, 1.25, 0.95, 1.25, 0, 0, 0); g.caja(B, 1.15, 0.12, 1.15, 0, 0.93, 0); }
    if (forma === 'bola') { g.bola(A, 0.72, 0, 0.66, 0); g.bola(B, 0.5, 0.12, 0.95, 0.1); }
    if (forma === 'domo') { g.bola(A, 0.78, 0, 0.35, 0, 1, 0.9, 1); g.bola(B, 0.55, 0, 0.62, 0, 1, 0.8, 1); }
    if (forma === 'cono') { g.cono(A, 0.72, 1.9, 0, 0, 0, 9); g.cono(B, 0.5, 1.2, 0, 0.8, 0, 9); }
    if (forma === 'maceta') { g.cil('#c8643c', 0.52, 0.36, 0.6, 0, 0, 0, 9); g.cil('#d97a4e', 0.58, 0.58, 0.12, 0, 0.55, 0, 9); g.bola(A, 0.58, 0, 1.1, 0); g.bola(B, 0.4, 0.1, 1.38, 0.08); }
    if (forma === 'nube') { g.cil('#7a5233', 0.09, 0.14, 1.3, 0, 0, 0, 6, 0, 0, 0.12); g.bola(A, 0.55, -0.45, 0.75, 0, 1.2, 0.5, 1); g.bola(B, 0.5, 0.42, 1.1, 0.1, 1.2, 0.5, 1); g.bola(C, 0.5, -0.1, 1.55, 0, 1.2, 0.55, 1); }
    if (forma === 'tropical') for (let i = 0; i < 9; i++) g.en(0, 0, 0, i * 0.7, 1, () => { g.caja(i % 2 ? A : C, 0.4, 0.05, 0.75, 0, 0.45, 0.32, -0.75); g.caja(i % 2 ? '#36823d' : B, 0.34, 0.05, 0.45, 0, 0.6, 0.78, 0.35); });
    if (forma === 'espiral') { g.cil('#7a5233', 0.08, 0.1, 2.2, 0, 0, 0, 6); for (let i = 0; i < 15; i++) { const t = i / 15, an = t * PI * 5, R = 0.52 * (1 - t); g.bola(i % 2 ? A : B, 0.36 - t * 0.17, Math.cos(an) * R, 0.35 + t * 1.8, Math.sin(an) * R, 1, 1, 1, 0); } g.bola(C, 0.2, 0, 2.25, 0); }
    if (forma === 'pajaro') { g.caja(A, 0.9, 0.5, 0.9, 0, 0, 0); g.bola(B, 0.5, 0, 0.95, 0, 0.9, 0.8, 1.2); g.bola(C, 0.28, 0, 1.45, 0.42); g.cono(B, 0.1, 0.3, 0, 1.3, 0.75, 5, PI / 2); g.cono(A, 0.3, 0.9, 0, 0.9, -0.75, 5, -1.1); }
    if (flor) for (let i = 0; i < 7; i++) { const an = i * 0.9, y = forma === 'maceta' ? 1.15 : 0.7; g.bola(flor, 0.1, Math.cos(an) * 0.6, y + Math.sin(i * 2.3) * 0.25, Math.sin(an) * 0.6, 1, 1, 1, 0); }
  });
  M.brote = (r) => hacer(g => { // rama despeinada que se recorta
    const c = ['#7fae3c', '#8fbf45', '#6f9f37'][Math.floor(r() * 3)];
    g.bola(c, 0.34, 0, 0, 0, 1, 0.8, 1, 0);
    for (let i = 0; i < 4; i++) g.en(0, 0, 0, i * 1.6 + r(), 1, () => { g.cono(c, 0.1, 0.55, 0.22, 0.02, 0, 4, 0, 0, -0.75); g.caja('#a5cf5a', 0.05, 0.2, 0.14, 0.44, 0.3, 0, 0, 0, -0.7); });
  });
  M.maleza = r => hacer(g => {
    const k = Math.floor(r() * 3);
    if (k === 0) { for (let i = 0; i < 7; i++) g.en(0, 0, 0, i * 0.9, 1, () => g.caja('#5f8a2e', 0.14, 0.04, 0.55, 0, 0.12, 0.26, -0.45)); g.cil('#7da33d', 0.03, 0.03, 0.55, 0, 0, 0, 5); g.bola('#ffd21f', 0.14, 0, 0.6, 0, 1, 0.6, 1, 0); }
    if (k === 1) { for (let i = 0; i < 6; i++) g.en(0, 0, 0, i * 1.05, 1, () => g.cono('#6f7f35', 0.09, 0.75, 0.16, 0, 0, 4, 0, 0, -0.4)); g.cil('#6f7f35', 0.04, 0.05, 0.8, 0, 0, 0, 5); g.bola('#a35bc4', 0.17, 0, 0.88, 0, 1, 1, 1, 0); }
    if (k === 2) for (let i = 0; i < 9; i++) g.en((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4, i * 0.7, 1, () => g.cono(i % 2 ? '#8b9a3a' : '#76892f', 0.06, 0.6 + r() * 0.5, 0.1, 0, 0, 3, 0, 0, -0.35));
  });

  // ------------------------------------------------------ flores y especies
  const TALLO = '#4a9a3e', HOJA = '#5cb04a';
  function tallo(g, h) { g.cil(TALLO, 0.035, 0.045, h, 0, 0, 0, 5); g.caja(HOJA, 0.12, 0.03, 0.34, 0.02, h * 0.3, 0.16, -0.5); g.caja(HOJA, 0.12, 0.03, 0.34, -0.02, h * 0.42, -0.16, 0.5); }
  function petalos(g, c, n, R, l, w, y, inc) { for (let i = 0; i < n; i++) g.en(0, y, 0, i / n * PI * 2, 1, () => g.caja(c, w, 0.05, l, 0, 0, R + l / 2, inc || 0)); }
  const F = {
    margarita(g, a, b) { tallo(g, 0.7); petalos(g, a, 9, 0.08, 0.26, 0.15, 0.7, -0.15); g.bola(b, 0.13, 0, 0.76, 0, 1, 0.6, 1); },
    tulipan(g, a, b) { tallo(g, 0.75); g.bola(a, 0.2, 0, 0.88, 0, 1, 1.15, 1); for (let i = 0; i < 5; i++) g.en(0, 0.85, 0, i * 1.257, 1, () => g.cono(i % 2 ? a : b, 0.12, 0.36, 0, 0, 0.13, 4, -0.1)); },
    girasol(g, a, b) { tallo(g, 1.25); g.en(0, 1.3, 0.05, 0, 1, () => { for (let i = 0; i < 12; i++) { const n = i / 12 * PI * 2; g.caja(a, 0.13, 0.32, 0.05, Math.cos(n) * 0.36, Math.sin(n) * 0.36 - 0.16, 0, 0, 0, n - PI / 2); } g.cil(b, 0.24, 0.24, 0.12, 0, -0.06, 0.03, 12, PI / 2); }); },
    rosa(g, a, b) { tallo(g, 0.7); g.bola(a, 0.25, 0, 0.85, 0, 1, 0.85, 1); petalos(g, a, 6, 0.1, 0.2, 0.2, 0.78, -0.5); g.bola(b, 0.15, 0, 1, 0, 1, 0.7, 1); petalos(g, b, 5, 0.03, 0.13, 0.13, 0.98, -0.8); },
    dalia(g, a, b) { tallo(g, 0.65); petalos(g, a, 12, 0.1, 0.26, 0.12, 0.72, 0.05); petalos(g, b, 10, 0.07, 0.2, 0.11, 0.8, -0.4); petalos(g, a, 7, 0.03, 0.15, 0.1, 0.87, -0.85); g.bola(b, 0.1, 0, 0.93, 0); },
    racimo(g, a, b) { tallo(g, 0.45); g.bola(HOJA, 0.38, 0, 0.42, 0, 1, 0.7, 1); for (let i = 0; i < 16; i++) { const n = i * 2.4, t = i / 16, R = 0.42 * Math.sqrt(1 - t * t * 0.9); g.bola(i % 3 ? a : b, 0.13, Math.cos(n) * R, 0.5 + t * 0.42, Math.sin(n) * R, 1, 1, 1, 0); } },
    cactus(g, a, b) { g.cil(a, 0.24, 0.27, 0.85, 0, 0, 0, 9); g.bola(a, 0.24, 0, 0.85, 0); g.cil(a, 0.12, 0.13, 0.35, 0.38, 0.35, 0, 7); g.cil(a, 0.1, 0.1, 0.3, 0.24, 0.27, 0, 6, 0, 0, PI / 2); g.cil(a, 0.12, 0.13, 0.3, -0.36, 0.5, 0, 7); g.cil(a, 0.1, 0.1, 0.3, -0.24, 0.4, 0, 6, 0, 0, PI / 2); [[0, 1.1], [0.38, 0.75], [-0.36, 0.85]].forEach(p => g.en(p[0], p[1], 0, 0, 0.7, () => { petalos(g, b, 6, 0.02, 0.18, 0.13, 0, -0.6); g.bola('#ffe15a', 0.07, 0, 0.05, 0, 1, 1, 1, 0); })); },
    estrella(g, a, b) { tallo(g, 0.55); petalos(g, HOJA, 6, 0.1, 0.38, 0.2, 0.5, 0.15); petalos(g, a, 7, 0.05, 0.4, 0.19, 0.6, 0.02); petalos(g, a, 5, 0.03, 0.26, 0.15, 0.67, -0.35); for (let i = 0; i < 5; i++) g.bola(b, 0.05, Math.cos(i * 1.26) * 0.07, 0.74, Math.sin(i * 1.26) * 0.07, 1, 1, 1, 0); },
    espiga(g, a, b) { for (let k = 0; k < 4; k++) g.en(Math.cos(k * 1.7) * 0.16, 0, Math.sin(k * 1.7) * 0.16, k, 0.85 + k * 0.08, () => { g.cil(TALLO, 0.025, 0.03, 0.5, 0, 0, 0, 4); for (let i = 0; i < 6; i++) g.bola(i % 2 ? a : b, 0.12 - i * 0.012, 0, 0.45 + i * 0.12, 0, 1, 0.75, 1, 0); }); },
    loto(g, a, b) { g.cil('#3f9455', 0.5, 0.5, 0.05, 0, 0.02, 0, 12); petalos(g, a, 9, 0.08, 0.32, 0.17, 0.14, -0.45); petalos(g, a, 7, 0.05, 0.26, 0.15, 0.22, -0.8); g.bola(b, 0.12, 0, 0.26, 0, 1, 0.8, 1); },
    bambu(g, a, b) { for (let i = 0; i < 5; i++) { const x = Math.cos(i * 1.26) * 0.16, z = Math.sin(i * 1.26) * 0.16, h = 0.7 + i * 0.16; g.cil(i % 2 ? a : b, 0.055, 0.055, h, x, 0, z, 6); g.cil('#e0b43c', 0.065, 0.065, 0.04, x, h * 0.55, z, 6); g.caja(b, 0.1, 0.03, 0.34, x, h, z + 0.14, -0.5, i); } },
    bonsai(g, a, b) { g.caja('#3f5f8f', 0.7, 0.18, 0.5, 0, 0, 0); g.cil('#7a5233', 0.07, 0.12, 0.5, 0, 0.15, 0, 6, 0, 0, 0.3); g.cil('#7a5233', 0.05, 0.07, 0.4, -0.05, 0.55, 0, 6, 0, 0, -0.5); g.bola(a, 0.34, -0.25, 0.75, 0, 1.2, 0.55, 1); g.bola(b, 0.3, 0.25, 0.98, 0.05, 1.2, 0.55, 1); g.bola(a, 0.26, 0, 1.22, 0, 1.2, 0.6, 1); },
    ave(g, a, b) { tallo(g, 0.95); g.caja(HOJA, 0.16, 0.03, 0.6, 0.15, 0.4, 0.1, -0.9, 1); g.cono('#4a9a3e', 0.09, 0.55, 0, 0.72, 0.2, 5, PI / 2 - 0.2); for (let i = 0; i < 4; i++) g.cono(a, 0.08, 0.5, 0, 0.98, -0.08 + i * 0.09, 4, -0.35 + i * 0.3); g.cono(b, 0.07, 0.42, 0, 0.92, 0.26, 4, 1.05); },
    helecho(g, a, b) { for (let i = 0; i < 10; i++) g.en(0, 0, 0, i * 0.63, 1, () => { g.caja(i % 2 ? a : b, 0.17, 0.03, 0.45, 0, 0.32, 0.18, -0.95); g.caja(i % 2 ? a : b, 0.14, 0.03, 0.36, 0, 0.55, 0.48, -0.2); g.caja(i % 2 ? b : a, 0.1, 0.03, 0.25, 0, 0.5, 0.74, 0.6); }); },
    orquidea(g, a, b) { petalos(g, HOJA, 4, 0.02, 0.4, 0.16, 0.05, -0.25); g.cil(TALLO, 0.025, 0.035, 0.95, 0, 0, 0, 5, 0, 0, -0.12); [[0.06, 0.95], [0.02, 0.68], [0.1, 0.46]].forEach((p, k) => g.en(p[0], p[1], 0.08, k * 0.4, 1 - k * 0.13, () => { for (let i = 0; i < 5; i++) { const n = i * 1.257 + 0.3; g.bola(a, 0.13, Math.cos(n) * 0.15, Math.sin(n) * 0.15, 0, 1, 1, 0.35, 0); } g.bola(b, 0.08, 0, -0.02, 0.06, 1, 1, 1, 0); })); },
    carnivora(g, a, b) { tallo(g, 0.6); g.en(0, 0.75, 0, 0, 1, () => { g.bola(b, 0.32, 0, -0.06, 0.1, 1, 0.5, 1); g.bola(b, 0.32, 0, 0.2, 0.02, 1, 0.5, 1); g.bola(a, 0.27, 0, 0.05, 0.14, 1, 0.45, 1); for (let i = 0; i < 7; i++) { const n = -1.1 + i * 0.37; g.cono('#ffffff', 0.04, 0.14, Math.sin(n) * 0.31, i % 2 ? 0 : 0.06, 0.1 + Math.cos(n) * 0.31, 4, i % 2 ? 0 : PI); } }); }
  };
  M.planta = function (esp, mut) { const m = hacer(g => F[esp.forma](g, esp.c1, esp.c2)); if (mut) m.material = M.matMut[mut]; return m; };
  M.florSimple = (forma, c1, c2) => hacer(g => g.en(0, 0, 0, 0, 0.85, () => F[forma](g, c1, c2)));
  M.semilla = c => hacer(g => { g.bola(c, 0.2, 0, 0, 0, 0.8, 1.15, 0.8); g.caja('#6fce58', 0.1, 0.03, 0.22, 0, 0.24, 0.08, -0.7); g.caja('#6fce58', 0.1, 0.03, 0.22, 0, 0.24, -0.08, 0.7); });
  M.gnomo = () => hacer(g => { g.cil('#3a66c9', 0.18, 0.25, 0.4, 0, 0, 0, 8); g.cil('#5b3a22', 0.26, 0.26, 0.06, 0, 0.18, 0, 8); g.bola('#f2c39b', 0.17, 0, 0.5, 0); g.bola('#ffffff', 0.17, 0, 0.4, 0.09, 1, 1.1, 0.7); g.bola('#e89a7a', 0.05, 0, 0.52, 0.17, 1, 1, 1, 0); g.cono('#dd3b2f', 0.22, 0.5, 0, 0.58, 0, 8); });

  // ------------------------------------------------------------ personajes
  const PIEL = ['#f0c19a', '#c98d62', '#8d5a3b', '#e3a77c'];
  function gorro(g, id) {
    if (id === 'paja') { g.cil('#e6c26a', 0.62, 0.66, 0.06, 0, 0.52, 0, 14); g.cil('#eccb78', 0.3, 0.37, 0.28, 0, 0.56, 0, 12); g.cil('#c8452f', 0.375, 0.385, 0.08, 0, 0.58, 0, 12); }
    if (id === 'gorra') { g.cil('#d63b32', 0.32, 0.38, 0.24, 0, 0.45, 0, 12); g.caja('#b82d26', 0.5, 0.05, 0.36, 0, 0.46, 0.42); }
    if (id === 'flores') { for (let i = 0; i < 10; i++) { const n = i * 0.628; g.bola(['#ff7cc0', '#ffd23f', '#ffffff', '#ff7a4f'][i % 4], 0.11, Math.cos(n) * 0.36, 0.52, Math.sin(n) * 0.36, 1, 1, 1, 0); } g.toro('#4a9a3e', 0.35, 0.05, 0, 0.48, 0, PI / 2); }
    if (id === 'vaquero') { g.cil('#8a5a35', 0.58, 0.62, 0.06, 0, 0.5, 0, 14); g.cil('#96643c', 0.26, 0.36, 0.38, 0, 0.55, 0, 10); g.cil('#3a2415', 0.355, 0.365, 0.07, 0, 0.57, 0, 10); }
    if (id === 'copa') { g.cil('#2a2c35', 0.54, 0.54, 0.05, 0, 0.5, 0, 14); g.cil('#2a2c35', 0.36, 0.33, 0.6, 0, 0.53, 0, 12); g.cil('#8a3fd1', 0.345, 0.345, 0.1, 0, 0.56, 0, 12); }
    if (id === 'corona') { g.cil('#f5b521', 0.37, 0.36, 0.2, 0, 0.48, 0, 10); for (let i = 0; i < 8; i++) { const n = i * 0.785; g.cono('#f5b521', 0.1, 0.24, Math.cos(n) * 0.33, 0.66, Math.sin(n) * 0.33, 4); g.bola(i % 2 ? '#e8263c' : '#2f86e0', 0.05, Math.cos(n) * 0.38, 0.58, Math.sin(n) * 0.38, 1, 1, 1, 0); } }
  }
  M.gorroSolo = id => hacer(g => { g.bola('#e8e4da', 0.34, 0, 0.25, 0); gorro(g, id); });
  // Persona de bloques. Devuelve grupo con extremidades sueltas para animar.
  M.persona = function (o) {
    const piel = PIEL[o.piel || 0], G = new T.Group(), P = {};
    const parte = (n, x, y, z, f) => { const m = hacer(f); m.position.set(x, y, z); G.add(m); P[n] = m; };
    parte('torso', 0, 0.75, 0, g => {
      g.caja(o.camisa || '#f4efe2', 0.78, 0.8, 0.44, 0, 0, 0);
      if (o.overol) { g.caja(o.overol, 0.82, 0.34, 0.48, 0, -0.02, 0); g.caja(o.overol, 0.52, 0.36, 0.05, 0, 0.3, 0.235); g.caja(o.overol, 0.12, 0.5, 0.5, -0.24, 0.33, 0); g.caja(o.overol, 0.12, 0.5, 0.5, 0.24, 0.33, 0);
        g.cil('#ffd23f', 0.045, 0.045, 0.03, -0.2, 0.58, 0.27, 8, PI / 2); g.cil('#ffd23f', 0.045, 0.045, 0.03, 0.2, 0.58, 0.27, 8, PI / 2); }
    });
    parte('cabeza', 0, 1.56, 0, g => {
      g.cil(piel, 0.34, 0.34, 0.54, 0, 0.02, 0, 14);
      g.cil('#22262b', 0.045, 0.045, 0.03, -0.13, 0.3, 0.325, 8, PI / 2); g.cil('#22262b', 0.045, 0.045, 0.03, 0.13, 0.3, 0.325, 8, PI / 2);
      for (let i = -2; i <= 2; i++) g.caja('#7a3328', 0.06, 0.03, 0.03, i * 0.05, 0.13 + Math.abs(i) * Math.abs(i) * 0.009, 0.335 - Math.abs(i) * 0.01, 0, i * 0.12);
      if (o.pelo) { g.cil(o.pelo, 0.37, 0.37, 0.16, 0, 0.44, 0, 12); g.caja(o.pelo, 0.6, 0.4, 0.2, 0, 0.18, -0.26); if (o.largo) g.bola(o.pelo, 0.2, 0, 0.62, -0.12); }
      if (o.gorro) gorro(g, o.gorro);
    });
    const brazo = g => { g.caja(o.camisa || '#f4efe2', 0.25, 0.34, 0.3, 0, -0.32, 0); g.caja(piel, 0.22, 0.42, 0.26, 0, -0.72, 0); if (o.guantes) g.caja(o.guantes, 0.25, 0.18, 0.29, 0, -0.76, 0); };
    parte('brazoI', -0.53, 1.52, 0, brazo); parte('brazoD', 0.53, 1.52, 0, brazo);
    const pierna = g => { g.caja(o.overol || o.pantalon || '#5a5147', 0.35, 0.62, 0.38, 0, -0.62, 0); g.caja(o.botas || '#4b3a2c', 0.38, 0.2, 0.5, 0, -0.75, 0.05); };
    parte('piernaI', -0.2, 0.76, 0, pierna); parte('piernaD', 0.2, 0.76, 0, pierna);
    G.userData = P; return G;
  };

  M.mascota = id => {
    const G = new T.Group(), pata = c => hacer(g => g.caja(c, 0.12, 0.3, 0.12, 0, -0.3, 0)), patas = [];
    const poner = (c, x, y, z) => { const m = pata(c); m.position.set(x, y, z); G.add(m); patas.push(m); };
    const cuadru = (c, c2, y) => { [[-0.17, 0.3], [0.17, 0.3], [-0.17, -0.3], [0.17, -0.3]].forEach(p => poner(c2, p[0], y, p[1])); };
    if (id === 'gallina') { G.add(hacer(g => { g.bola('#fff8ea', 0.32, 0, 0.5, 0, 0.85, 0.9, 1.1); g.bola('#fff8ea', 0.18, 0, 0.85, 0.24); g.cono('#ff9d1f', 0.07, 0.16, 0, 0.76, 0.45, 5, PI / 2); g.caja('#e0342b', 0.05, 0.16, 0.2, 0, 0.98, 0.22); g.cono('#efe3cc', 0.2, 0.4, 0, 0.55, -0.4, 5, -0.8); g.bola('#222222', 0.03, 0.12, 0.88, 0.36, 1, 1, 1, 0); g.bola('#222222', 0.03, -0.12, 0.88, 0.36, 1, 1, 1, 0); })); poner('#ff9d1f', -0.1, 0.27, 0); poner('#ff9d1f', 0.1, 0.27, 0); }
    if (id === 'pato') { G.add(hacer(g => { g.bola('#3f9fd8', 0.32, 0, 0.45, 0, 0.85, 0.75, 1.25); g.bola('#1f7f5a', 0.2, 0, 0.88, 0.28); g.cil('#ffffff', 0.12, 0.14, 0.1, 0, 0.66, 0.26, 8); g.caja('#ffb01f', 0.18, 0.06, 0.24, 0, 0.82, 0.5); g.cono('#e9f3f8', 0.15, 0.3, 0, 0.45, -0.45, 5, -0.9); g.bola('#222222', 0.03, 0.13, 0.94, 0.4, 1, 1, 1, 0); g.bola('#222222', 0.03, -0.13, 0.94, 0.4, 1, 1, 1, 0); })); poner('#ffb01f', -0.1, 0.27, 0); poner('#ffb01f', 0.1, 0.27, 0); }
    if (id === 'perro') { G.add(hacer(g => { g.caja('#c98a4b', 0.42, 0.38, 0.8, 0, 0.32, 0); g.caja('#d59a5c', 0.4, 0.38, 0.38, 0, 0.6, 0.5); g.caja('#f0d3ab', 0.22, 0.18, 0.2, 0, 0.6, 0.76); g.caja('#2b2220', 0.09, 0.07, 0.04, 0, 0.73, 0.87); g.caja('#8a5729', 0.1, 0.28, 0.16, -0.23, 0.68, 0.48); g.caja('#8a5729', 0.1, 0.28, 0.16, 0.23, 0.68, 0.48); g.caja('#8a5729', 0.1, 0.36, 0.1, 0, 0.6, -0.45, -0.5); g.caja('#222222', 0.05, 0.06, 0.02, -0.1, 0.82, 0.7); g.caja('#222222', 0.05, 0.06, 0.02, 0.1, 0.82, 0.7); g.caja('#dd3b2f', 0.43, 0.08, 0.1, 0, 0.58, 0.3); })); cuadru('', '#b97a3d', 0.33); }
    if (id === 'cabra') { G.add(hacer(g => { g.caja('#f3efe6', 0.5, 0.45, 0.9, 0, 0.42, 0); g.caja('#f8f4ec', 0.32, 0.4, 0.42, 0, 0.8, 0.55); g.caja('#d9cfbe', 0.24, 0.2, 0.16, 0, 0.8, 0.8); g.cono('#8d7b62', 0.07, 0.38, -0.1, 1.15, 0.45, 5, -0.4); g.cono('#8d7b62', 0.07, 0.38, 0.1, 1.15, 0.45, 5, -0.4); g.cono('#d9cfbe', 0.07, 0.22, 0, 0.62, 0.78, 4, PI); g.caja('#222222', 0.05, 0.06, 0.02, -0.11, 1.05, 0.77); g.caja('#222222', 0.05, 0.06, 0.02, 0.11, 1.05, 0.77); g.caja('#4a9a3e', 0.52, 0.09, 0.12, 0, 0.72, 0.3); })); cuadru('', '#d9cfbe', 0.42); }
    if (id === 'gato') { G.add(hacer(g => { g.caja('#3a3d4a', 0.34, 0.32, 0.7, 0, 0.3, 0); g.caja('#444858', 0.38, 0.34, 0.34, 0, 0.55, 0.42); g.cono('#444858', 0.1, 0.18, -0.12, 0.87, 0.42, 4); g.cono('#444858', 0.1, 0.18, 0.12, 0.87, 0.42, 4); g.caja('#ffe15a', 0.07, 0.07, 0.02, -0.1, 0.72, 0.6); g.caja('#ffe15a', 0.07, 0.07, 0.02, 0.1, 0.72, 0.6); g.caja('#f7a8b8', 0.05, 0.04, 0.02, 0, 0.65, 0.6); g.caja('#3a3d4a', 0.08, 0.55, 0.08, 0, 0.5, -0.42, -0.35); g.caja('#ffffff', 0.2, 0.14, 0.02, 0, 0.35, 0.36); })); cuadru('', '#33363f', 0.32); }
    G.userData.patas = patas; return G;
  };

  // ---------------------------------------------------------- herramientas
  // Poses: abajo (mango hacia el suelo), arriba (cabeza alta), frente (cañón), empuja y monta.
  M.POSE = {
    podadora: ['empuja', 'empuja', 'empuja', 'empuja', 'monta', 'monta'],
    azadon: ['arriba', 'arriba', 'arriba', 'arriba', 'abajo', 'abajo'],
    tijeras: ['frente', 'frente', 'frente', 'frente', 'frente', 'frente'],
    rastrillo: ['abajo', 'abajo', 'abajo', 'frente', 'frente', 'frente'],
    hacha: ['arriba', 'arriba', 'frente', 'frente', 'frente', 'frente'],
    semillas: ['frente', 'frente', 'frente', 'empuja', 'frente', 'frente'],
    regadera: ['frente', 'frente', 'frente', 'frente', 'frente', 'frente'],
    pala: ['abajo', 'abajo', 'abajo', 'abajo', 'abajo', 'abajo']
  };
  const MADERA = '#b07a45', NEGRO = '#2c3036', ACERO = '#c4ced6';
  M.herramienta = (id, n) => hacer(g => {
    const c = MV.TIER[n - 1], P = M.POSE[id][n - 1];
    const mangoU = (z, y) => { g.cil(NEGRO, 0.035, 0.035, 1.05, -0.28, 0.32, z - 0.42, 6, -0.75); g.cil(NEGRO, 0.035, 0.035, 1.05, 0.28, 0.32, z - 0.42, 6, -0.75); g.cil(c, 0.045, 0.045, 0.62, 0, 0.93, z - 0.78, 6, 0, 0, PI / 2); };
    const rueda = (x, z, r, w) => { g.cil(NEGRO, r, r, w || 0.12, x, r - (w || 0.12) / 2, z, 12, 0, 0, PI / 2); g.cil('#d8dde2', r * 0.5, r * 0.5, (w || 0.12) + 0.02, x, r - (w || 0.12) / 2 - 0.01, z, 8, 0, 0, PI / 2); };
    const tanque = (k) => { g.caja(NEGRO, 0.5, 0.7, 0.08, -0.45, -0.25, -0.72); g.cil(k, 0.24, 0.26, 0.66, -0.45, -0.22, -0.95, 10); g.cil(NEGRO, 0.1, 0.1, 0.08, -0.45, 0.44, -0.95, 8); };
    if (id === 'podadora') {
      if (n === 1) { rueda(-0.42, 0, 0.22); rueda(0.42, 0, 0.22); for (let i = 0; i < 5; i++) g.caja(ACERO, 0.72, 0.03, 0.16, 0, 0.2, 0, i * PI / 5); g.caja(c, 0.76, 0.08, 0.1, 0, 0.36, -0.06); mangoU(-0.05); }
      else if (P === 'empuja') { g.caja(c, 0.92, 0.26, 1.05, 0, 0.16, 0); g.caja(c, 0.7, 0.12, 0.8, 0, 0.42, 0); g.cil(NEGRO, 0.22, 0.26, n > 2 ? 0.28 : 0.14, 0, 0.52, 0.08, 10); if (n > 2) { g.caja('#e8e8e8', 0.2, 0.1, 0.3, 0, 0.8, 0.08); g.cil(ACERO, 0.05, 0.05, 0.22, 0.32, 0.5, 0.25, 6); } if (n > 3) { g.caja(NEGRO, 0.6, 0.42, 0.5, 0, 0.42, -0.62); g.caja('#ffd23f', 0.94, 0.05, 1.07, 0, 0.3, 0); } [[-0.46, 0.4], [0.46, 0.4], [-0.46, -0.4], [0.46, -0.4]].forEach(p => rueda(p[0], p[1], 0.17)); mangoU(-0.25); }
      else { const w = n === 6 ? 2.1 : 1.6; g.caja(n === 6 ? NEGRO : c, w, 0.2, 0.85, 0, 0.14, n === 6 ? 1.15 : 0.55); g.caja(c, 0.75, 0.5, 1.1, 0, 0.45, n === 6 ? -0.5 : 0.85); g.caja(NEGRO, 0.8, 0.12, 1.2, 0, 0.42, -0.1); g.caja('#ffd23f', w + 0.02, 0.05, 0.87, 0, 0.24, n === 6 ? 1.15 : 0.55); g.caja(NEGRO, 0.6, 0.14, 0.5, 0, 0.72, -0.3); g.caja(NEGRO, 0.6, 0.5, 0.12, 0, 0.8, -0.56, -0.15);
        if (n === 5) { g.cil(NEGRO, 0.03, 0.03, 0.5, 0, 0.85, 0.35, 6, -0.6); g.toro(NEGRO, 0.2, 0.03, 0, 1.28, 0.2, PI / 2 - 0.6); g.bola('#fff3b0', 0.09, -0.24, 0.75, 1.4, 1, 1, 0.4, 0); g.bola('#fff3b0', 0.09, 0.24, 0.75, 1.4, 1, 1, 0.4, 0); }
        else { g.cil(ACERO, 0.03, 0.03, 0.6, -0.3, 0.75, 0.15, 6, 0.2); g.cil(ACERO, 0.03, 0.03, 0.6, 0.3, 0.75, 0.15, 6, 0.2); g.caja(ACERO, 0.08, 1.3, 0.08, -0.42, 0.6, -0.8); g.caja(ACERO, 0.08, 1.3, 0.08, 0.42, 0.6, -0.8); g.caja(ACERO, 0.92, 0.08, 0.08, 0, 1.86, -0.8); }
        rueda(-0.62, -0.5, 0.42, 0.26); rueda(0.62, -0.5, 0.42, 0.26); rueda(-0.48, n === 6 ? 1.65 : 1.15, 0.22, 0.16); rueda(0.48, n === 6 ? 1.65 : 1.15, 0.22, 0.16); }
    }
    if (id === 'azadon') {
      if (n === 1) { g.cil(MADERA, 0.05, 0.05, 0.5, 0, -0.2, 0, 7); g.caja(c, 0.16, 0.06, 0.3, 0, 0.32, 0.12, 0.3); g.caja(c, 0.05, 0.05, 0.2, 0, 0.3, 0.02); }
      else if (n < 5) { g.cil(MADERA, 0.05, 0.055, 1.5, 0, -0.5, 0, 7); g.caja(c, 0.4, 0.05, 0.42, 0, 0.93, 0.22, 0.35); g.cil(NEGRO, 0.08, 0.08, 0.14, 0, 0.9, 0, 7); if (n > 2) g.caja('#ffffff', 0.4, 0.03, 0.05, 0, 0.88, 0.42, 0.35); }
      else { g.cil(ACERO, 0.045, 0.045, 1.7, 0, -1.05, 0, 7); g.caja(c, 0.26, 0.3, 0.34, 0, 0.55, 0); g.cil(NEGRO, 0.05, 0.05, 0.45, 0.15, 0.1, 0, 6, 0, 0, PI / 2); g.cil(c, 0.2, 0.26, 0.14, 0, -1.08, 0, 10); g.cil(n === 6 ? '#ffd23f' : ACERO, 0.4, 0.4, 0.03, 0, -1.12, 0, n === 6 ? 6 : 10); }
    }
    if (id === 'tijeras') {
      if (n < 4) { const L = 0.5 + n * 0.12; g.caja(c, 0.07, 0.03, L, -0.09, 0, 0.1 + L / 2, 0, -0.16); g.caja(c, 0.07, 0.03, L, 0.09, 0.03, 0.1 + L / 2, 0, 0.16); g.cil(NEGRO, 0.05, 0.05, 0.08, 0, -0.02, 0.1, 8); const m = 0.25 + n * 0.1; g.caja(n === 1 ? MADERA : NEGRO, 0.08, 0.07, m, -0.12, -0.01, 0.05 - m / 2, 0, 0.35); g.caja(n === 1 ? MADERA : NEGRO, 0.08, 0.07, m, 0.12, -0.01, 0.05 - m / 2, 0, -0.35); }
      else { const L = 0.9 + (n - 4) * 0.2; g.caja(c, 0.28, 0.24, 0.42, 0, -0.12, 0); g.cil(NEGRO, 0.04, 0.04, 0.34, 0, 0.1, 0.16, 6, 0, 0, PI / 2); g.caja(NEGRO, 0.1, 0.2, 0.2, 0, -0.1, -0.28); g.caja(ACERO, 0.12, 0.04, L, 0, -0.04, 0.2 + L / 2); for (let i = 0; i < 7; i++) { g.cono(ACERO, 0.05, 0.13, -0.1, -0.08, 0.3 + i * L / 7.5, 4, 0, 0, PI / 2); g.cono(ACERO, 0.05, 0.13, 0.1, -0.08, 0.3 + i * L / 7.5, 4, 0, 0, -PI / 2); } if (n > 5) g.caja('#ffffff', 0.3, 0.05, 0.44, 0, 0, 0); }
    }
    if (id === 'rastrillo') {
      if (n < 4) { const w = 0.55 + n * 0.17; g.cil(n === 1 ? '#d9b36a' : MADERA, 0.04, 0.045, 1.75, 0, -1.0, 0, 7); g.caja(c, w, 0.05, 0.06, 0, -1.02, 0.02); for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * w; g.caja(c, 0.035, 0.04, 0.34, x, -1.1, 0.16, 0.35, x * 0.7); } }
      else { g.cil(NEGRO, 0.1, 0.13, 0.9, 0, -0.1 - 0.35, 0.5, 9, -PI / 2 + 0.05); g.cil(c, 0.15, 0.12, 0.35, 0, -0.18, 0.05, 9, PI / 2); g.caja(c, 0.3, 0.32, 0.3, 0, -0.18, -0.16); g.caja(NEGRO, 0.08, 0.08, 0.3, 0, 0.16, -0.05); if (n > 4) { g.caja(c, 0.6, 0.72, 0.32, -0.45, -0.2, -0.85); g.cil(NEGRO, 0.2, 0.2, 0.08, -0.45, -0.05, -1.02, 10, PI / 2); } if (n > 5) g.cil('#ffd23f', 0.2, 0.2, 0.1, 0, -0.08, 0.92, 10, PI / 2); }
    }
    if (id === 'hacha') {
      if (n < 3) { g.cil(MADERA, 0.05, 0.06, 1.25, 0, -0.45, 0, 7); g.caja(c, 0.09, 0.28, 0.26, 0, 0.52, 0.1); g.caja(n === 2 ? '#e6edf2' : '#b59a7c', 0.05, 0.4, 0.14, 0, 0.46, 0.28); g.caja(c, 0.09, 0.18, 0.12, 0, 0.57, -0.1); }
      else if (n === 3) { g.toro(c, 0.48, 0.035, 0, 0.02, 0.5, 0, PI / 2); g.caja(ACERO, 0.02, 0.1, 0.98, 0, -0.08, 0.5); g.caja(NEGRO, 0.09, 0.26, 0.09, 0, -0.12, 0); }
      else { const L = 0.75 + (n - 4) * 0.2; g.caja(c, 0.3, 0.32, 0.5, 0, -0.18, 0); g.caja(NEGRO, 0.08, 0.08, 0.4, 0, 0.18, 0.02); g.caja(NEGRO, 0.1, 0.24, 0.12, 0, -0.14, -0.32); g.caja(ACERO, 0.05, 0.2, L, 0, -0.1, 0.24 + L / 2); g.cil(ACERO, 0.1, 0.1, 0.05, 0, -0.03, 0.24 + L, 10, 0, 0, PI / 2); for (let i = 0; i < 7; i++) g.caja(NEGRO, 0.06, 0.04, 0.06, 0, i % 2 ? 0.1 : -0.14, 0.3 + i * L / 7); if (n > 5) g.caja('#ffffff', 0.32, 0.07, 0.52, 0, -0.05, 0); }
    }
    if (id === 'semillas') {
      if (n === 1) { g.bola('#c9a36a', 0.2, 0, -0.08, 0.05, 1, 1.1, 0.8); g.cil(c, 0.13, 0.08, 0.1, 0, 0.1, 0.05, 8); }
      if (n === 2) { g.bola('#d8c49a', 0.34, 0, -0.1, 0.1, 1, 1.15, 0.75); g.cil(c, 0.2, 0.14, 0.16, 0, 0.24, 0.1, 9); g.caja('#4a9a3e', 0.24, 0.2, 0.02, 0, -0.18, 0.37); }
      if (n === 3) { g.cil(c, 0.3, 0.14, 0.4, 0, -0.05, 0.2, 10); g.cil(ACERO, 0.24, 0.24, 0.04, 0, -0.14, 0.2, 10); g.caja(NEGRO, 0.08, 0.26, 0.08, 0, -0.2, 0); g.cil('#d8c49a', 0.26, 0.26, 0.03, 0, 0.32, 0.2, 10); }
      if (n === 4) { g.cil(c, 0.5, 0.2, 0.55, 0, 0.3, 0, 10); g.cil('#d8c49a', 0.45, 0.45, 0.04, 0, 0.82, 0, 10); rueda(-0.42, 0, 0.24); rueda(0.42, 0, 0.24); g.cil(ACERO, 0.3, 0.3, 0.04, 0, 0.24, 0, 10); mangoU(-0.2); }
      if (n > 4) { tanque(c); g.cil(NEGRO, 0.06, 0.06, 0.8, 0, -0.4, 0.35, 8, PI / 2); g.cil(c, 0.16, 0.07, 0.22, 0, -0.12, 0.8, 9, PI / 2); if (n > 5) g.cil('#ffd23f', 0.18, 0.18, 0.06, 0, -0.04, 0.9, 9, PI / 2); }
    }
    if (id === 'regadera') {
      if (n < 3) { const k = n === 1 ? 1 : 1.25; g.en(0, 0, 0, 0, k, () => { g.cil(n === 1 ? '#93a3ad' : '#3fa8c9', 0.2, 0.22, 0.36, 0, -0.3, 0.12, 10); g.cil(ACERO, 0.03, 0.05, 0.5, 0, -0.27, 0.48, 6, 0.9); g.cil(ACERO, 0.11, 0.05, 0.1, 0, 0.08, 0.68, 8, 0.9); g.toro(c, 0.16, 0.03, 0, 0.06, 0.06, 0, PI / 2); }); }
      else if (n < 5) { g.cil('#2f9e58', 0.05, 0.05, 0.6, 0, -0.35, -0.2, 7, PI / 2 - 0.4); g.cil(c, 0.07, 0.06, 0.4, 0, -0.18, 0.2, 8, PI / 2); g.cil(ACERO, n === 4 ? 0.13 : 0.09, 0.06, 0.14, 0, -0.05, 0.45, 8, PI / 2); g.toro('#2f9e58', 0.24, 0.05, -0.3, -0.3, -0.35, PI / 2 - 0.3); }
      else { tanque('#4db6e8'); g.cil(NEGRO, 0.05, 0.05, 0.9, 0, -0.45, 0.4, 8, PI / 2); g.cil(c, n === 6 ? 0.22 : 0.13, 0.07, 0.24, 0, -0.12, 0.9, 10, PI / 2); if (n === 6) g.toro('#ffd23f', 0.2, 0.03, 0, 0, 1.02); }
    }
    if (id === 'pala') {
      if (n === 1) { g.cil(MADERA, 0.05, 0.05, 0.32, 0, -0.1, 0, 7); g.caja(c, 0.2, 0.34, 0.05, 0, -0.44, 0.02); g.cono(c, 0.13, 0.16, 0, -0.58, 0.02, 4, PI, 0.78); }
      else if (n < 4) { g.cil(MADERA, 0.05, 0.05, 1.2, 0, -0.62, 0, 7); g.cil(MADERA, 0.04, 0.04, 0.3, 0, 0.42, 0, 6, 0, 0, PI / 2); g.caja(c, 0.36, 0.42, 0.05, 0, -1.02, 0.02); g.cono(c, 0.25, 0.18, 0, -1.18, 0.02, 4, PI, 0.78); if (n === 3) g.caja('#eef3f6', 0.36, 0.05, 0.07, 0, -0.66, 0.02); }
      else { g.cil(ACERO, 0.045, 0.045, 1.3, 0, -1.05, 0, 7); g.caja(c, 0.34, 0.3, 0.34, 0, 0.12, 0); g.cil(NEGRO, 0.04, 0.04, 0.95, 0, 0.2, 0, 6, 0, 0, PI / 2); for (let i = 0; i < 9; i++) g.en(0, -1.0 + i * 0.09, 0, i * 0.8, 1, () => g.caja(n === 6 ? '#ffd23f' : c, 0.2, 0.03, 0.18, 0.1, 0, 0, 0, 0, 0.1)); }
    }
  });
  // Mochila y botas para la tienda
  M.mochila = n => hacer(g => { const c = MV.TIER[n - 1], k = 0.75 + n * 0.09; g.en(0, 0, 0, 0, k, () => { g.caja(c, 0.72, 0.85, 0.36, 0, 0, 0); g.caja(NEGRO, 0.5, 0.3, 0.14, 0, 0.1, 0.24); g.caja('#e8d9b0', 0.74, 0.16, 0.38, 0, 0.72, 0); g.caja('#ffd23f', 0.1, 0.12, 0.04, 0, 0.32, 0.32); if (n > 2) { g.cil('#5cb04a', 0.12, 0.12, 0.74, 0, 0.9, 0, 9, 0, 0, PI / 2); } if (n > 4) { g.caja(NEGRO, 0.14, 0.5, 0.26, -0.43, 0.1, 0); g.caja(NEGRO, 0.14, 0.5, 0.26, 0.43, 0.1, 0); } }); });
  M.botas = n => hacer(g => { const c = n === 1 ? '#c9c2b4' : MV.TIER[n - 1]; [-0.26, 0.26].forEach(x => { g.caja(c, 0.34, n === 1 ? 0.24 : 0.62, 0.36, x, 0.1, -0.1); g.caja(c, 0.34, 0.26, 0.4, x, 0.1, 0.24); g.caja(NEGRO, 0.38, 0.1, 0.82, x, 0, 0.06); if (n > 4) g.caja('#ffffff', 0.06, 0.2, 0.36, x + (x > 0 ? 0.2 : -0.2), 0.45, -0.2, 0.4); }); });
  M.camioneta = (n, sinCaja) => hacer(g => {
    const c = ['#b07a45', '#c8563f', '#3f8f5a', '#2f78c9', '#7a4fd0', '#f0b01f'][n - 1];
    const ru = (x, z, r) => { g.cil(NEGRO, r, r, 0.3, x, r - 0.15, z, 12, 0, 0, PI / 2); g.cil('#d8dde2', r * 0.5, r * 0.5, 0.32, x, r - 0.16, z, 8, 0, 0, PI / 2); };
    if (n === 1) { g.caja(c, 1.2, 0.5, 1.6, 0, 0.5, 0); g.caja('#8f6032', 1.0, 0.06, 1.4, 0, 0.98, 0); g.bola('#5cb04a', 0.45, 0, 1.0, 0, 1, 0.5, 1.2); g.caja('#8f6032', 0.1, 0.1, 1.3, -0.4, 0.75, -1.3, 0.15); g.caja('#8f6032', 0.1, 0.1, 1.3, 0.4, 0.75, -1.3, 0.15); ru(-0.7, 0.1, 0.4); ru(0.7, 0.1, 0.4); return; }
    const L = n > 4 ? 5.2 : 4.2, h = n > 4 ? 1.5 : 0.75;
    g.caja(c, 1.9, 0.6, L, 0, 0.5, 0); g.caja(c, 1.8, 0.85, 1.4, 0, 1.1, L / 2 - 1.75 + (n > 4 ? 0.5 : 0)); g.caja('#bfe6f5', 1.6, 0.55, 1.44, 0, 1.25, L / 2 - 1.75 + (n > 4 ? 0.5 : 0)); g.caja('#bfe6f5', 1.84, 0.5, 1.05, 0, 1.25, L / 2 - 1.75 + (n > 4 ? 0.5 : 0));
    g.caja('#e8e8e8', 1.95, 0.18, 0.2, 0, 0.5, L / 2); g.bola('#fff3b0', 0.16, -0.65, 0.88, L / 2, 1, 1, 0.4, 0); g.bola('#fff3b0', 0.16, 0.65, 0.88, L / 2, 1, 1, 0.4, 0); g.caja('#dd3b2f', 0.3, 0.14, 0.05, -0.7, 0.8, -L / 2); g.caja('#dd3b2f', 0.3, 0.14, 0.05, 0.7, 0.8, -L / 2);
    const lb = L - 2.4, zb = -L / 2 + lb / 2 + 0.1, cj = n > 2 ? '#e8d9b0' : c; g.caja(cj, 0.1, h, lb, -0.9, 1.1, zb); g.caja(cj, 0.1, h, lb, 0.9, 1.1, zb); g.caja(cj, 1.8, h * 0.6, 0.1, 0, 1.1, zb - lb / 2);
    g.bola('#5cb04a', 0.6, -0.3, 1.25, zb - 0.3, 1, 0.6, 1); g.bola('#4a9a3e', 0.6, 0.3, 1.25, zb + 0.4, 1, 0.6, 1); g.cil(MADERA, 0.04, 0.04, 2, 0.6, 1.1, zb, 6, -0.5);
    if (n > 3) { g.caja('#ffffff', 0.02, 0.36, 0.9, -0.96, 1.2, zb); g.caja('#ffffff', 0.02, 0.36, 0.9, 0.96, 1.2, zb); g.bola('#4a9a3e', 0.16, 0.97, 1.4, zb, 0.2, 1, 1.4, 0); }
    if (n > 5) { g.caja('#ffd23f', 1.94, 0.1, L, 0, 0.75, 0); for (let i = -2; i < 3; i++) g.bola('#fff3b0', 0.09, i * 0.3, 2.02, L / 2 - 1.3, 1, 1, 1, 0); }
    ru(-0.9, L / 2 - 0.9, 0.42); ru(0.9, L / 2 - 0.9, 0.42); ru(-0.9, -L / 2 + 0.9, 0.42); ru(0.9, -L / 2 + 0.9, 0.42);
  });

  // ---------------------------------------------------------------- casas
  // Cada casa mira hacia +z y devuelve {w, d, h} para colisiones.
  const elige = (r, l) => l[Math.floor(r() * l.length)];
  function ventana(g, x, y, z, w, h, marco, flor) { g.caja(marco, w + 0.2, h + 0.2, 0.1, x, y - 0.1, z); g.caja('#a9dcef', w, h, 0.12, x, y, z + 0.02); g.caja(marco, 0.07, h, 0.14, x, y, z + 0.02); g.caja(marco, w, 0.07, 0.14, x, y + h / 2, z + 0.02);
    if (flor) { g.caja('#9a5f38', w + 0.2, 0.22, 0.3, x, y - 0.36, z + 0.15); for (let i = 0; i < 5; i++) g.bola(i % 2 ? flor : '#5cb04a', 0.13, x + (i / 4 - 0.5) * w, y - 0.08, z + 0.17, 1, 1, 1, 0); } }
  function puerta(g, x, z, c, h) { h = h || 2.2; g.caja('#ffffff', 1.4, h + 0.12, 0.1, x, 0.2, z); g.caja(c, 1.15, h, 0.16, x, 0.2, z); g.caja('#a9dcef', 0.6, 0.5, 0.18, x, h - 0.6, z); g.bola('#ffd23f', 0.07, x + 0.4, 1.2, z + 0.12, 1, 1, 1, 0); g.caja('#cfc8ba', 2, 0.2, 0.9, x, 0, z + 0.4); }
  M.casa = [
    function (g, r) {
      const p = elige(r, ['#fff3d6', '#bfe3f2', '#ffd9c7', '#d8efc9', '#fbe38e']), t = elige(r, ['#b5483a', '#4f6f8f', '#7a5a48']), w = 8.5, d = 5.6;
      g.caja('#d6d0c4', w + 0.3, 0.25, d + 0.3, 0, 0, 0); g.caja(p, w, 3.1, d, 0, 0.2, 0); g.techo(t, w + 1.1, 2.1, d + 1.1, 0, 3.25, 0); g.caja('#ffffff', w + 1.1, 0.12, d + 1.1, 0, 3.16, 0);
      g.en(-2.3, 0, d / 2 + 0.3, 0, 1, () => { g.caja(p, 3.2, 3.1, 1.6, 0, 0.2, 0); g.techo(t, 2.4, 1.6, 3.9, 0, 3.25, -0.15, PI / 2); ventana(g, 0, 1.2, 0.82, 1.5, 1.2, '#ffffff', '#ff7a9c'); });
      puerta(g, 1.2, d / 2 + 0.05, elige(r, ['#d8473a', '#2f8f6a', '#2f6fb0'])); ventana(g, 3.1, 1.3, d / 2 + 0.05, 1.1, 1.1, '#ffffff', '#ffd23f');
      g.caja('#ffffff', 0.16, 2.6, 0.16, 0.2, 0.2, d / 2 + 1.3); g.caja('#ffffff', 0.16, 2.6, 0.16, 2.2, 0.2, d / 2 + 1.3); g.caja(t, 2.6, 0.14, 1.7, 1.2, 2.8, d / 2 + 0.75, 0.12); g.caja('#a5523f', 0.7, 1.7, 0.7, 2.6, 4, -0.8);
      return { w: w + 0.4, d: d + 2.2, h: 5.2, px: 1.2, oz: 0.8 };
    },
    function (g, r) {
      const p = elige(r, ['#f2b33d', '#e8836b', '#d9577a', '#5fb3b0']), w = 9.5, d = 5.4, t = '#c25b36';
      g.caja('#8a4a35', w + 0.1, 0.7, d + 0.1, 0, 0, 0); g.caja(p, w, 3.4, d, 0, 0, 0); g.caja('#fff4df', w + 0.3, 0.3, d + 0.3, 0, 3.4, 0); g.techo(t, w + 1, 1.3, d + 1, 0, 3.7, 0, 0, 0.6);
      for (let i = 0; i < 12; i++) g.cil('#d97248', 0.16, 0.16, 0.5, -w / 2 - 0.1 + i * (w + 0.2) / 11, 3.45, d / 2 + 0.4, 6, PI / 2 + 0.35);
      for (let i = 0; i < 4; i++) { const x = -3.6 + i * 2.4; g.caja('#fff4df', 0.4, 2.5, 0.4, x, 0, d / 2 + 1.7); } g.caja('#fff4df', 7.8, 0.45, 0.45, 0, 2.5, d / 2 + 1.7); g.caja(t, 8.4, 0.16, 2.2, 0, 2.95, d / 2 + 0.95, 0.16);
      puerta(g, 0, d / 2 + 0.05, '#6f3f22', 2.3); ventana(g, -2.6, 1.1, d / 2 + 0.05, 1.1, 1.5, '#2f6f8f', '#ff4f9a'); ventana(g, 2.6, 1.1, d / 2 + 0.05, 1.1, 1.5, '#2f6f8f', '#ff4f9a');
      ['#ff4f8b', '#ffd23f', '#3fb0e0', '#7ccf5b', '#ff8a2f', '#b45be0', '#ff4f8b', '#ffd23f'].forEach((c, i) => g.caja(c, 0.6, 0.45, 0.03, -3 + i * 0.86, 2.0 + Math.abs(i - 3.5) * 0.07, d / 2 + 1.95));
      g.cil('#b5532f', 0.4, 0.28, 0.6, 3.9, 0, d / 2 + 2.2, 9); g.en(3.9, 0.55, d / 2 + 2.2, 0, 1.1, () => F.cactus(g, '#4d9a4f', '#ff4f8b'));
      return { w: w + 0.4, d: d + 2.6, h: 5, px: 0, oz: 1.1 };
    },
    function (g, r) {
      const p = '#f7f6f2', m = elige(r, ['#b98a5a', '#5a6a72', '#c96f4a']), w = 10, d = 5.6;
      g.caja('#d3d6d6', w + 0.6, 0.2, d + 0.6, 0, 0, 0); g.caja(p, w, 2.9, d, 0, 0.1, 0); g.caja('#3a4248', w + 0.8, 0.22, d + 1, 0, 3, 0.1);
      g.caja(m, 5.6, 2.4, d - 0.8, -1.6, 3.2, -0.2); g.caja('#3a4248', 6.2, 0.2, d, -1.6, 5.6, -0.1); g.caja('#9fd8ec', 4.4, 1.5, 0.12, -1.6, 3.7, d / 2 - 0.55); for (let i = 0; i < 4; i++) g.caja('#3a4248', 0.08, 1.5, 0.16, -3.8 + i * 1.47, 3.7, d / 2 - 0.54);
      g.caja('#9fd8ec', 4, 2.1, 0.12, -2.5, 0.4, d / 2 + 0.02); g.caja('#3a4248', 0.08, 2.1, 0.16, -2.5, 0.4, d / 2 + 0.03); puerta(g, 1.6, d / 2 + 0.05, m, 2.3); for (let i = 0; i < 6; i++) g.caja(m, 0.12, 2.8, 0.12, 3.2 + i * 0.3, 0.1, d / 2 + 0.1);
      g.caja('#c9e7ef', 3, 0.7, 0.06, 3.2, 3.2, d / 2 + 0.3);
      return { w: w + 0.6, d: d + 0.8, h: 5.8, px: 1.6, oz: 0 };
    },
    function (g, r) {
      const w = 9, d = 5.4, k = '#5a3a28', t = elige(r, ['#3f4a5a', '#4a5548']);
      g.caja('#8d8a80', w + 1.8, 0.35, d + 1.8, 0, 0, 0); g.caja('#a8764a', w + 1.6, 0.12, d + 1.6, 0, 0.35, 0); g.caja('#f6f0df', w, 2.5, d, 0, 0.45, 0);
      for (let i = 0; i < 7; i++) g.caja(k, 0.16, 2.5, 0.12, -w / 2 + i * w / 6, 0.45, d / 2 + 0.02); g.caja(k, w, 0.14, 0.14, 0, 1.6, d / 2 + 0.02); g.caja(k, w, 0.16, 0.14, 0, 2.85, d / 2 + 0.02);
      g.techo(t, w + 3, 1.2, d + 3, 0, 2.95, 0, 0, 0.62); g.caja('#f6f0df', w * 0.55, 0.7, d * 0.5, 0, 3.7, 0); g.techo(t, w * 0.55 + 1.8, 1.4, d * 0.5 + 1.8, 0, 4.3, 0, 0, 0.55); [-1, 1].forEach(x => g.cono(t, 0.16, 0.6, x * (w / 2 + 1.4), 2.95, d / 2 + 1.4, 4, 0.5, 0, -x * 0.5));
      g.caja('#c9402f', 1.5, 2.1, 0.1, 0, 0.45, d / 2 + 0.06); g.caja('#ffe9a8', 0.6, 1.4, 0.12, -0.35, 0.9, d / 2 + 0.07); g.caja('#ffe9a8', 0.6, 1.4, 0.12, 0.35, 0.9, d / 2 + 0.07); g.caja('#8d8a80', 2, 0.2, 0.7, 0, 0, d / 2 + 1.15);
      [-1.7, 1.7].forEach(x => { g.cil('#e8402f', 0.2, 0.2, 0.42, x, 2.1, d / 2 + 0.8, 8); g.cil('#2c3036', 0.13, 0.13, 0.06, x, 2.52, d / 2 + 0.8, 8); });
      return { w: w + 1.8, d: d + 1.8, h: 5.6, px: 0, oz: 0 };
    },
    function (g, r) {
      const w = 8.6, d = 5.2, m = '#9a6a3f', t = '#b99a52';
      [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]].forEach(p => g.cil('#7a5233', 0.18, 0.2, 1, p[0] * w * 0.45, 0, p[1] * d * 0.42, 7)); g.caja('#a87848', w + 1.4, 0.2, d + 2.2, 0, 0.9, 0.5);
      for (let i = 0; i < 6; i++) g.caja(i % 2 ? m : '#a87547', w, 0.45, d, 0, 1.1 + i * 0.45, 0); g.techo(t, w + 2.2, 2.6, d + 3.2, 0, 3.7, 0.3, 0, 0.75); g.techo('#c9ab62', w + 1.2, 2.2, d + 2.1, 0, 4.3, 0.3, 0, 0.7);
      g.en(0, 0.9, 0, 0, 1, () => { puerta(g, 0, d / 2 + 0.05, '#2f8f6a', 2.1); ventana(g, -2.6, 1.0, d / 2 + 0.05, 1.3, 1.1, '#e8d9b0', '#ff7a2f'); ventana(g, 2.6, 1.0, d / 2 + 0.05, 1.3, 1.1, '#e8d9b0', '#ff7a2f'); });
      for (let i = 0; i < 3; i++) g.caja('#a87848', 2, 0.14, 0.45, 0, 0.18 + i * 0.27, d / 2 + 2.35 - i * 0.38); for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) g.cil('#7a5233', 0.05, 0.05, 0.8, -4.4 + i * 1.76, 1.1, d / 2 + 1.5, 6); [-2.9, 2.9].forEach(x => g.caja('#7a5233', 3.2, 0.08, 0.08, x, 1.85, d / 2 + 1.5));
      return { w: w + 1.4, d: d + 3.6, h: 6.4, px: 0, oz: 0.6 };
    },
    function (g, r) {
      const w = 14, d = 6, p = '#f4ead4', t = '#4a6f9a', o = '#e0b43c';
      g.caja('#cfc5b0', w + 0.6, 0.4, d + 0.6, 0, 0, 0); g.caja(p, w, 4.6, d, 0, 0.3, 0); g.caja('#ffffff', w + 0.4, 0.3, d + 0.4, 0, 4.8, 0); g.techo(t, w, 1.8, d, 0, 5.1, 0, 0, 0.75);
      [-1, 1].forEach(x => { g.caja(p, 3, 5.6, 3, x * (w / 2 - 0.6), 0.3, d / 2 - 0.6); g.caja('#ffffff', 3.3, 0.25, 3.3, x * (w / 2 - 0.6), 5.9, d / 2 - 0.6); g.cono(t, 2.2, 3, x * (w / 2 - 0.6), 6.1, d / 2 - 0.6, 4, 0, PI / 4); g.bola(o, 0.2, x * (w / 2 - 0.6), 9.15, d / 2 - 0.6); ventana(g, x * (w / 2 - 0.6), 3.6, d / 2 + 0.92, 1.1, 1.4, '#ffffff'); ventana(g, x * (w / 2 - 0.6), 1.2, d / 2 + 0.92, 1.1, 1.4, '#ffffff', '#ff5a7a'); });
      for (let i = 0; i < 4; i++) g.cil('#ffffff', 0.2, 0.24, 3.8, -2.4 + i * 1.6, 0.4, d / 2 + 1.1, 9); g.caja('#ffffff', 5.8, 0.4, 1.8, 0, 4.2, d / 2 + 0.6); g.techo(p, 2, 1.1, 5.8, 0, 4.6, d / 2 + 0.6, PI / 2); g.bola(o, 0.28, 0, 5.05, d / 2 + 1.55, 1, 1, 0.3);
      puerta(g, 0, d / 2 + 0.05, '#7a3b2a', 2.8); [-3.6, 3.6].forEach(x => { ventana(g, x, 1.3, d / 2 + 0.05, 1, 1.5, '#ffffff', '#ff5a7a'); ventana(g, x, 3.4, d / 2 + 0.05, 1, 1.1, '#ffffff'); });
      return { w: w + 2, d: d + 2.6, h: 8, px: 0, oz: 1 };
    }
  ];

  // -------------------------------------------------- detalles de cada zona
  M.fuente = g => { g.cil('#d9d0bf', 1.5, 1.6, 0.5, 0, 0, 0, 14); g.cil('#5fc3e6', 1.3, 1.3, 0.04, 0, 0.5, 0, 14); g.cil('#d9d0bf', 0.2, 0.3, 1.3, 0, 0.3, 0, 9); g.cil('#d9d0bf', 0.75, 0.3, 0.25, 0, 1.4, 0, 12); g.cil('#7ed4f0', 0.65, 0.65, 0.04, 0, 1.64, 0, 12); g.cil('#d9d0bf', 0.1, 0.12, 0.5, 0, 1.6, 0, 8); g.bola('#c9f0fb', 0.18, 0, 2.2, 0); };
  M.farol = g => { g.cil('#9a978c', 0.32, 0.4, 0.2, 0, 0, 0, 6); g.cil('#a8a59a', 0.13, 0.16, 0.8, 0, 0.2, 0, 6); g.cil('#9a978c', 0.36, 0.26, 0.14, 0, 1, 0, 6); g.caja('#ffe9a8', 0.32, 0.32, 0.32, 0, 1.12, 0); g.cono('#8d8a80', 0.55, 0.4, 0, 1.42, 0, 6); };
  M.antorcha = g => { g.cil('#7a5233', 0.05, 0.07, 1.6, 0, 0, 0, 6); g.cil('#5b3a22', 0.16, 0.1, 0.25, 0, 1.55, 0, 7); g.cono('#ff9d1f', 0.13, 0.4, 0, 1.75, 0, 6); g.cono('#ffe15a', 0.07, 0.25, 0, 1.8, 0, 5); };
  M.estatua = g => { g.caja('#e8e3d6', 0.9, 0.7, 0.9, 0, 0, 0); g.caja('#f4f0e6', 1.05, 0.12, 1.05, 0, 0.7, 0); g.cil('#f4f0e6', 0.22, 0.34, 1, 0, 0.82, 0, 8); g.bola('#f4f0e6', 0.22, 0, 2, 0); g.cil('#f4f0e6', 0.07, 0.08, 0.7, 0.28, 1.5, 0, 6, 0, 0, -0.9); g.bola('#e0b43c', 0.13, 0.62, 2.1, 0); };
  M.banca = g => { [-0.7, 0.7].forEach(x => g.caja('#3a4248', 0.1, 0.45, 0.5, x, 0, 0)); [0, 1, 2].forEach(i => g.caja('#b07a45', 1.8, 0.07, 0.15, 0, 0.45, -0.18 + i * 0.18)); [0, 1].forEach(i => g.caja('#b07a45', 1.8, 0.14, 0.06, 0, 0.7 + i * 0.2, -0.3)); };
  M.buzon = g => { g.caja('#8a5f3c', 0.12, 1, 0.12, 0, 0, 0); g.caja('#d8473a', 0.36, 0.36, 0.6, 0, 1, 0); g.caja('#ffd23f', 0.04, 0.26, 0.1, 0.2, 1.2, 0.1); };
  M.sombrilla = g => { g.cil('#ffffff', 0.04, 0.04, 2.3, 0, 0, 0, 6); g.cono('#ff7a4f', 1.3, 0.6, 0, 2, 0, 8); g.caja('#ffffff', 0.7, 0.12, 1.9, 1.1, 0.3, 0); g.caja('#ffffff', 0.7, 0.12, 0.8, 1.1, 0.55, -1.05, 0.7); };
  M.nube = r => hacer(g => { for (let i = 0; i < 5; i++) g.bola('#ffffff', 1.6 + r() * 1.4, (i - 2) * 2, r() * 0.8, r() * 1.5, 1.2, 0.6, 1); });

  M.poste = { // un tramo de cerca de 1 u de ancho por zona
    0: g => { g.cil('#ffffff', 0.09, 0.09, 0.95, -0.25, 0, 0, 4, 0, 0.785); g.cil('#ffffff', 0.09, 0.09, 0.95, 0.25, 0, 0, 4, 0, 0.785); g.cono('#ffffff', 0.1, 0.14, -0.25, 0.95, 0, 4, 0, 0.785); g.cono('#ffffff', 0.1, 0.14, 0.25, 0.95, 0, 4, 0, 0.785); g.caja('#f2f2f2', 1, 0.1, 0.05, 0, 0.3, 0); g.caja('#f2f2f2', 1, 0.1, 0.05, 0, 0.7, 0); },
    1: g => { g.caja('#e8a35a', 1.02, 0.95, 0.3, 0, 0, 0); g.caja('#c25b36', 1.02, 0.12, 0.44, 0, 0.95, 0); },
    2: g => { for (let i = 0; i < 4; i++) g.caja(i % 2 ? '#8f7a60' : '#a08a6d', 1.02, 0.2, 0.07, 0, 0.12 + i * 0.25, 0); g.caja('#3a4248', 0.09, 1.15, 0.12, 0.45, 0, 0); },
    3: g => { for (let i = 0; i < 5; i++) g.cil(i % 2 ? '#a9b84f' : '#b9c75f', 0.09, 0.09, 1.15, -0.4 + i * 0.2, 0, 0, 7); g.cil('#5a4a2a', 0.05, 0.05, 1.02, 0, 0.3, 0.09, 5, 0, 0, PI / 2); },
    4: g => { g.cil('#7a5233', 0.08, 0.1, 1.05, -0.4, 0, 0, 6); g.cil('#96703f', 0.06, 0.06, 1.05, 0, 0.1, 0, 6, 0, 0, PI / 2 - 0.12); g.cil('#96703f', 0.06, 0.06, 1.05, 0, 0.0 + 0.25, 0, 6, 0, 0, PI / 2 + 0.1); g.bola('#3f9f56', 0.28, 0.25, 0.25, 0.05, 1.2, 0.8, 0.8, 0); },
    5: g => { g.caja('#e8e3d6', 1.02, 0.35, 0.3, 0, 0, 0); for (let i = 0; i < 4; i++) { g.cil('#2f343c', 0.03, 0.03, 0.95, -0.38 + i * 0.25, 0.35, 0, 5); g.cono('#e0b43c', 0.06, 0.16, -0.38 + i * 0.25, 1.3, 0, 4); } g.caja('#2f343c', 1.02, 0.05, 0.05, 0, 1.05, 0); }
  };

  // ------------------------------------------------- miniaturas para la interfaz
  let mini = null; const fotos = {};
  M.foto = function (clave, crear, op) {
    if (fotos[clave]) return fotos[clave];
    try {
      if (!mini) {
        const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        r.setSize(176, 176); const sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.1, 200);
        sc.add(new T.HemisphereLight('#ffffff', '#a8c08a', 2.2)); const l = new T.DirectionalLight('#fff4d8', 2.4); l.position.set(3, 6, 5); sc.add(l); mini = { r, sc, cam };
      }
      const o = crear(); op = op || {}; const caja = new T.Box3().setFromObject(o), sp = caja.getBoundingSphere(new T.Sphere());
      const g = new T.Group(); o.position.sub(sp.center); g.add(o); g.rotation.set(op.rx === undefined ? 0.35 : op.rx, op.ry === undefined ? -0.7 : op.ry, 0, 'XYZ');
      mini.sc.add(g); mini.cam.position.set(0, 0, sp.radius / Math.sin(14 * PI / 180) * (op.lejos || 0.92)); mini.cam.lookAt(0, 0, 0); mini.r.render(mini.sc, mini.cam); mini.sc.remove(g);
      o.traverse && o.traverse(m => m.geometry && m.geometry.dispose());
      return (fotos[clave] = mini.r.domElement.toDataURL('image/png'));
    } catch (err) { return ''; }
  };
  M.liberar = o => o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); });
})();
