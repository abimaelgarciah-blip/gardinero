/* Mano Verde · personas: mallas con esqueleto, caminata y manos que alcanzan la herramienta. */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, G = MV.G, N = MV.Gente = {}, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), Q = () => new T.Quaternion();
  const PADRE = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 13, 0, 15, 16, 17], X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const DAT = {}, PROM = {};

  // ------------------------------------------------------------ carga
  N.listo = id => !!DAT[id];
  N.cargar = id => PROM[id] || (PROM[id] = (async () => {
    if (!G.rec.persona[id]) await G.guion('js/recursos/personas/' + id + '.js');
    const d = G.rec.persona[id], bin = Uint8Array.from(atob(d.geo), c => c.charCodeAt(0)), buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); G.rec.persona[id] = 1;
    const tex = {}; await Promise.all(Object.keys(d.tex).map(async k => { const i = await G.imagen(d.tex[k]), t = new T.Texture(i); if (!/N$/.test(k)) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; tex[k] = t; }));
    const partes = d.partes.map(p => {
      const g = new T.BufferGeometry(), P = new Float32Array(p.n * 3), M = new Float32Array(p.n * 3), U = new Float32Array(p.n * 2), J = new Uint16Array(p.n * 4), W = new Float32Array(p.n * 4), ps = new Int16Array(buf, p.p, p.n * 3), ns = new Int8Array(buf, p.nn, p.n * 3), us = new Uint16Array(buf, p.u, p.n * 2), js = new Uint8Array(buf, p.j, p.n * 4), ws = new Uint8Array(buf, p.w, p.n * 4);
      for (let i = 0; i < p.n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = ps[k * p.n + i] / 32767 * p.s + p.c[k]; M[i * 3 + k] = ns[k * p.n + i] / 127; } U[i * 2] = us[i] / 65535; U[i * 2 + 1] = us[p.n + i] / 65535; let s = 0; for (let k = 0; k < 4; k++) { J[i * 4 + k] = js[k * p.n + i]; s += W[i * 4 + k] = ws[k * p.n + i]; } for (let k = 0; k < 4; k++) W[i * 4 + k] /= s || 1; }
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(M, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W, 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf, p.i, p.t).slice(), 1)); g.userData.fija = true;
      const al = /pelo|cejas|pesta/.test(p.k), m = new T.MeshStandardMaterial({ map: tex[p.k], normalMap: tex[p.k + 'N'] || null, roughness: { piel: 0.58, ojos: 0.12, zapatos: 0.6 }[p.k] || 0.85, side: al || p.k === 'sombrero' ? T.DoubleSide : T.FrontSide, alphaTest: al ? 0.35 : 0, envMapIntensity: 0.8 });
      return { k: p.k, g, m };
    });
    // centro del puño: por ahí pasa el mango
    const H = d.huesos.map(h => V(...h)), pu = [0, 1].map(l => { const hb = l ? 10 : 7, g = partes.find(p => p.k === 'piel').g, a = g.attributes, m = H[hb], n = V(...d.nudillos[l]), e = n.clone().sub(m), L = e.lengthSq(), c = V(), q = V(); let s = 0; for (let i = 0; i < a.position.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (a.skinIndex.array[i * 4 + k] === hb) w += a.skinWeight.array[i * 4 + k]; if (w < 0.6) continue; q.fromBufferAttribute(a.position, i); const t = q.clone().sub(m).dot(e) / L; if (t < 0.7) continue; c.add(q); s++; } c.multiplyScalar(1 / Math.max(1, s)); const ej = V(...d.indice[l]).sub(V(...d.menique[l])).normalize(), ad = e.clone().addScaledVector(ej, -e.dot(ej)).normalize(); return { off: c.sub(m), B0: base(ej, ad) }; });
    // guantes de trabajo: se pintan los vértices de cada mano, hasta la muñeca
    if (/^jardiner/.test(id)) { const q = partes.find(p => p.k === 'piel'), a = q.g.attributes, n = a.position.count, c = new Float32Array(n * 3).fill(1), G3 = [0.3, 0.31, 0.27], v = V(); for (let i = 0; i < n; i++) { let w = 0, l = 0; for (let k = 0; k < 4; k++) { const b = a.skinIndex.array[i * 4 + k]; if (b === 7 || b === 10) { w += a.skinWeight.array[i * 4 + k]; l = b === 10 ? 1 : 0; } } v.fromBufferAttribute(a.position, i).sub(H[l ? 10 : 7]); const eje = H[l ? 10 : 7].clone().sub(H[l ? 9 : 6]).normalize(); if (w > 0.45 || w > 0.02 && v.dot(eje) > -0.035) for (let k = 0; k < 3; k++) c[i * 3 + k] = G3[k]; } q.g.setAttribute('color', new T.BufferAttribute(c, 3)); q.m.vertexColors = true; q.m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'float gu=smoothstep(.75,.6,vColor.r); vec3 tela=vColor.rgb*(.55+dot(diffuseColor.rgb,vec3(.3,.6,.1))*1.1); diffuseColor.rgb=mix(diffuseColor.rgb,tela,gu);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.95,gu);'); }; }
    DAT[id] = { id, H, partes, tex, pu, alto: d.coronilla, ropas: {} };
  })());

  // Base ortonormal [a, b⊥a, a×b] como cuaternión
  const _m = new T.Matrix4(), _a = V(), _b = V(), _c = V();
  function base(a, b) { _a.copy(a).normalize(); _b.copy(b).addScaledVector(_a, -b.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(_a.y, _a.z, _a.x).cross(_a); _b.normalize(); _c.crossVectors(_a, _b); return Q().setFromRotationMatrix(_m.makeBasis(_a, _b, _c)); }

  // Pinta la mezclilla de otro color conservando arrugas y costuras
  function ropa(D, c) {
    if (!c) return null; if (D.ropas[c]) return D.ropas[c]; const i = D.tex.ropa.image, cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const x = cv.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data, k = new T.Color(c), h = k.getHex(T.SRGBColorSpace), R = h >> 16, Gr = (h >> 8) & 255, B = h & 255;
    for (let q = 0; q < a.length; q += 4) { const r = a[q], g = a[q + 1], b = a[q + 2], s = MV.clamp((b - r - 6) / 22, 0, 1); if (!s) { if (Math.min(r, g, b) > 150 && Math.max(r, g, b) - Math.min(r, g, b) < 26) { a[q] = r * 0.74; a[q + 1] = g * 0.75; a[q + 2] = b * 0.72; } continue; } const l = (r * 0.3 + g * 0.59 + b * 0.11) / 92; a[q] += (Math.min(255, R * l) - r) * s; a[q + 1] += (Math.min(255, Gr * l) - g) * s; a[q + 2] += (Math.min(255, B * l) - b) * s; }
    x.putImageData(d, 0, 0); const t = new T.Texture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return D.ropas[c] = t;
  }

  // Zancada (dos pasos, en metros) y fracción de apoyo según la velocidad
  const sua = x => { x = MV.clamp(x, 0, 1); return x * x * (3 - 2 * x); }, _i = Q();
  function zancada(v) { const run = sua((v - 2.5) / 1.3), w = 0.62 + 0.52 * Math.min(v, 2.6); return [MV.lerp(w, 0.85 + 0.42 * v, run), MV.lerp(0.62 - 0.03 * Math.min(v, 2.6), 0.37, run)]; }
  // ------------------------------------------------------------ persona
  class Persona {
    constructor(id, o) {
      o = o || {}; const D = this.D = DAT[id], H = D.H; this.g = new T.Group(); this.b = H.map((h, i) => { const b = new T.Bone(), p = PADRE[i]; b.position.copy(p < 0 ? h : h.clone().sub(H[p])); return b; }); this.b.forEach((b, i) => { if (PADRE[i] >= 0) this.b[PADRE[i]].add(b); }); this.g.add(this.b[0]); this.g.updateMatrixWorld(true);
      const sk = new T.Skeleton(this.b), t = ropa(D, o.ropa), I = new T.Matrix4(); D.partes.forEach(p => { if (p.k === 'sombrero' && o.sinSombrero) return; let m = p.m; if (p.k === 'ropa' && t) { m = m.clone(); m.map = t; this.mr = m; } const s = new T.SkinnedMesh(p.g, m); s.bind(sk, I); s.castShadow = p.k !== 'ojos' && p.k !== 'pestanas' && p.k !== 'cejas'; s.receiveShadow = true; s.frustumCulled = false; this.g.add(s); }); this.sk = sk;
      this.W = H.map(Q); this.P = H.map(h => h.clone()); this.L = [5, 8].map(i => [H[i + 1].distanceTo(H[i]), H[i + 2].distanceTo(H[i + 1])]); this.LP = [11, 15].map(i => [H[i + 1].distanceTo(H[i]), H[i + 2].distanceTo(H[i + 1])]);
      this.BB = [5, 8].map(i => { const u = H[i + 1].clone().sub(H[i]).normalize(), l = H[i + 2].clone().sub(H[i + 1]).normalize(), n = V().crossVectors(u, l).normalize(); return [base(u, n).invert(), base(l, n).invert()]; }); this.BP = [11, 15].map(i => [base(H[i + 1].clone().sub(H[i]), X).invert(), base(H[i + 2].clone().sub(H[i + 1]), X).invert()]); this.esc = 1; this.pasoP = 0;
      if (o.gorro) this.ponGorro(o.gorro); this.pose({ vel: 0, t: 0 });
    }
    ponGorro(g) {
      const D = this.D, ce = g.userData.ce; g.position.set(0, D.alto - D.H[4].y, ce ? 0.009 : -0.012); this.b[4].add(g); if (!ce) return;
      // una gorra ceñida aplasta el pelo que queda debajo
      if (!D.peloG) { const q = D.partes.find(p => p.k === 'pelo'); if (!q) return; const n = D.peloG = q.g.clone(), a = n.attributes.position, s = g.scale, cy = D.alto, cz = D.H[4].z + 0.009; n.userData.fija = true;
        for (let i = 0; i < a.count; i++) { let x = a.getX(i) / s.x, y = (a.getY(i) - cy) / s.y, z = (a.getZ(i) - cz) / s.z; if (y < -0.083) continue; y = Math.min(y, 0.018); let k = 1; while (k < ce.length - 1 && ce[k][0] < y) k++; const u = MV.clamp((y - ce[k - 1][0]) / (ce[k][0] - ce[k - 1][0]), 0, 1), R = MV.lerp(ce[k - 1][1], ce[k][1], u) - 0.006, r = Math.hypot(x, z); if (r > R) { x *= R / r; z *= R / r; } a.setXYZ(i, x * s.x, y * s.y + cy, z * s.z + cz); } }
      this.g.children.forEach(m => { if (m.isSkinnedMesh && m.geometry === D.partes.find(p => p.k === 'pelo').g) m.geometry = D.peloG; });
    }
    cuelga(i, o) { this.b[i].add(o); }
    // Cadena de dos huesos: raíz i, meta t, codo o rodilla hacia pole
    cad(i, L, B, t, pole, lat) {
      const S = this.P[i], d = V().subVectors(t, S), D = MV.clamp(d.length(), 0.05, (L[0] + L[1]) * 0.9995); d.normalize(); const ca = MV.clamp((L[0] * L[0] + D * D - L[1] * L[1]) / (2 * L[0] * D), -1, 1), sa = Math.sqrt(1 - ca * ca), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
      const e = this.P[i + 1].copy(S).addScaledVector(d, L[0] * ca).addScaledVector(p, L[0] * sa), f = this.P[i + 2].copy(S).addScaledVector(d, D), u = V().subVectors(e, S), l = V().subVectors(f, e), n = lat || V().crossVectors(u, l).normalize(); if (!lat && n.lengthSq() < 0.5) n.crossVectors(p, d).negate(); this.W[i].copy(base(u, n)).multiply(B[0]); this.W[i + 1].copy(base(l, n)).multiply(B[1]);
    }
    hijo(i) { const p = PADRE[i], H = this.D.H; this.P[i].copy(H[i]).sub(H[p]).applyQuaternion(this.W[p]).add(this.P[p]); }
    // e: vel, t, paso, manos [izq, der] {p, d, w}, agacha, inclina, giro, mira, sienta {p, pies}, saluda, empuja
    // Ciclo: en fase 0 apoya el talón izquierdo. Brazos y hombros van al revés de las piernas, como al caminar de verdad.
    pose(e) {
      const H = this.D.H, W = this.W, P = this.P, v = e.vel || 0, k = sua(v / 0.6), run = sua((v - 2.5) / 1.3), t = e.t || 0, ph = (e.paso || 0) % 1, a = ph * 2 * PI, co = Math.cos(a), si = Math.sin(a), ag = e.agacha || 0, inc = (e.inclina || 0) + 0.035 * k + 0.1 * run, giro = e.giro || 0, res = Math.sin(t * 1.5) * 0.01, eu = new T.Euler(), quieto = 1 - k;
      const am = e.empuja ? 0.45 : 1, bob = k * (MV.lerp(-0.017, 0.03, run) * Math.cos(2 * a - 0.5) - 0.022 - 0.03 * run), pel = -co * 0.085 * k * am, hom = co * 0.11 * k * am, peso = Math.sin(t * 0.45) * 0.02 * quieto * (e.sienta ? 0 : 1);
      P[0].copy(H[0]); if (e.sienta) P[0].copy(e.sienta.p); else { P[0].y += bob - ag * 0.42 - 0.006 * quieto; P[0].z -= ag * 0.16 + (e.inclina || 0) * 0.1; P[0].x += si * 0.024 * k * (1 - 0.6 * run) + peso; }
      W[0].setFromEuler(eu.set(inc * 0.25 + ag * 0.25, pel + giro * 0.3, si * 0.035 * k + peso * 0.8, 'YXZ')); this.hijo(1); W[1].setFromEuler(eu.set(inc * 0.6 + ag * 0.55 + res * 0.4, giro * 0.65 + hom * 0.35, -si * 0.012 * k - peso * 0.4, 'YXZ')); this.hijo(2); W[2].setFromEuler(eu.set(inc + ag * 0.75 + res, giro + hom, -si * 0.02 * k - peso * 0.7, 'YXZ')); this.hijo(3);
      const mi = e.mira || [0.1, 0]; W[3].setFromEuler(eu.set(inc * 0.45 + ag * 0.5, giro * 0.45 + hom * 0.4 + mi[1] * 0.4, 0, 'YXZ')); this.hijo(4); W[4].setFromEuler(eu.set(mi[0] + ag * 0.35 + Math.cos(2 * a) * 0.008 * k, mi[1] + giro * 0.2, Math.sin(t * 0.6) * 0.012, 'YXZ'));
      // piernas: el tobillo sigue talón, planta, punta y vuelo; en el apoyo retrocede justo lo que avanza el cuerpo
      const [zan, st] = zancada(v), s = zan * st;
      [11, 15].forEach((i, l) => {
        this.hijo(i); const an = H[i + 2], f = V(an.x * (1 - 0.3 * k), an.y, an.z + ag * (l ? -0.16 : 0.2)); let pit = 0; const q = (ph + l * 0.5) % 1;
        if (e.sienta) f.copy(e.sienta.pies[l]); else if (k > 0) {
          let z, y = 0; const PU = 0.62 + 0.18 * run; if (q < st) { const u = q / st; z = s * (0.5 - u); if (u < 0.16) { pit = -0.3 * (1 - u / 0.16) * (1 - run); y = -pit * 0.05; } else if (u > 0.55) { pit = PU * Math.pow((u - 0.55) / 0.45, 1.7); y = Math.sin(pit) * 0.135; z += (1 - Math.cos(pit)) * 0.135; } }
          else { const u = (q - st) / (1 - st), m = -s * (1 - st) / st, u2 = u * u, u3 = u2 * u, y0 = Math.sin(PU) * 0.135, z0 = -0.5 * s + (1 - Math.cos(PU)) * 0.135; z = (2 * u3 - 3 * u2 + 1) * z0 + (u3 - 2 * u2 + u) * m * 0.5 + (-2 * u3 + 3 * u2) * 0.5 * s + (u3 - u2) * m * 0.7; y = y0 * Math.pow(1 - u, 1.6) + MV.lerp(0.05, 0.2, run) * Math.pow(Math.sin(Math.pow(u, 0.75) * PI), 1.3) + 0.015 * u * (1 - run); pit = u < 0.62 ? MV.lerp(PU + 0.45 * Math.sin(u / 0.62 * PI) * (0.4 + run), 0, sua(u / 0.62)) : MV.lerp(0, -0.3 * (1 - run), sua((u - 0.62) / 0.38)); }
          f.z += z * k - 0.05 * run; f.y += y * k; pit *= k; }
        if (ag > 0.3 && l) { f.y += 0.05; pit = 0.6; } const pole = V(l ? -0.1 - ag * 0.2 : 0.1 + ag * 0.2, 0.1, 1); this.cad(i, this.LP[l], this.BP[l], f, pole, null); // el eje de la rodilla se rehace con la pierna ya doblada
        const u = V().subVectors(P[i + 1], P[i]), w = V().subVectors(P[i + 2], P[i + 1]), n = V().crossVectors(u, pole).negate(); n.addScaledVector(u, -n.dot(u) / u.lengthSq()).normalize(); if (n.x < 0) n.negate(); W[i].copy(base(u, n)).multiply(this.BP[l][0]); n.addScaledVector(w, -n.dot(w) / w.lengthSq()).normalize(); W[i + 1].copy(base(w, n)).multiply(this.BP[l][1]);
        W[i + 2].setFromEuler(eu.set(pit, 0, 0)); this.hijo(i + 3); W[i + 3].setFromEuler(eu.set(pit > 0.2 ? 0.2 + (pit - 0.2) * 0.25 : pit, 0, 0));
      });
      // brazos: lo libre se balancea desde el hombro; con herramienta la mano va al mango y la muñeca sigue al antebrazo
      this.falla = 0;
      [5, 8].forEach((i, l) => {
        this.hijo(i); const sg = l ? -1 : 1, m = e.manos && e.manos[l], pu = this.D.pu[l], L = this.L[l], al = L[0] + L[1], wm = m ? m.w === undefined ? 1 : m.w : 0;
        const li = V(); let pl = V(sg * 0.35, -0.15, -1); if (e.saluda && l) { li.set(P[i].x - 0.24, P[i].y + 0.33, P[i].z + 0.18).x += Math.sin(t * 8) * 0.09; pl = V(-1, -0.6, 0); }
        else { const sw = -co * sg * k * MV.lerp(0.42, 0.52, run), co2 = 0.16 + 0.12 * k + 0.95 * run + Math.max(0, sw) * 0.45, th = sw + 0.04 - 0.3 * run; li.set(sg * 0.055 - sg * 0.03 * run * Math.max(0, sw), -Math.cos(th) * L[0] - Math.cos(th + co2) * L[1], Math.sin(th) * L[0] + Math.sin(th + co2) * L[1]).applyEuler(eu.set(0, giro * 0.8, 0)).add(P[i]); }
        if (!wm) { this.cad(i, L, this.BB[l], li, pl, null); W[i + 2].copy(W[i + 1]); return; }
        const eje = m.d.clone().normalize().multiplyScalar(m.k && m.k.s || 1), po = m.polo || V(sg * 0.45, -0.75, -0.95), q = W[i + 2], tg = V(), dir = m.p.clone().sub(P[i]);
        const mano = () => { for (let it = 0; it < 3; it++) { q.copy(base(eje, dir)).multiply(_i.copy(pu.B0).invert()); tg.copy(pu.off).applyQuaternion(q).negate().add(m.p); if (wm < 1) tg.lerp(li, 1 - wm); this.falla = Math.max(this.falla, (tg.distanceTo(P[i]) - al) * wm); this.cad(i, L, this.BB[l], tg, po, null); dir.subVectors(m.p, P[i + 1]); } return Math.abs(q.dot(W[i + 1])); }; const c1 = mano(); if (m.k && !m.k.s) { m.k.s = 1; eje.negate(); if (mano() > c1 + 0.03) m.k.s = -1; else { eje.negate(); mano(); } } // el pulgar mira hacia donde la muñeca queda más derecha
        if (wm < 1) q.slerp(W[i + 1], 1 - wm);
      });
      const q = Q(); this.b.forEach((b, i) => { const p = PADRE[i]; if (p < 0) { b.position.copy(P[0]); b.quaternion.copy(W[0]); } else b.quaternion.copy(q.copy(W[p]).invert().multiply(W[i])); });
    }
    // Cada ciclo avanza lo que recorre la zancada: el pie no patina
    ciclo(d, v) { this.pasoP += d / zancada(v)[0]; return this.pasoP; }
    liberar() { if (this.mr) this.mr.dispose(); this.sk.dispose(); }
  }
  N.Persona = Persona;

  // Coloca la herramienta y las manos. o: {vel, t, paso, w golpe 1→0, usa, riega, lleva 0..1, agacha, mira}
  // lleva = 1: va colgada de la mano derecha, al costado; 0: lista para trabajar con las dos manos.
  const _t = V(), _r = Q(), _u = V(0, 1, 0), _h = V(), ME = [{ p: V(), d: V() }, { p: V(), d: V() }];
  N.usar = function (per, herr, o) {
    const d = herr && herr.userData.h, e = { vel: o.vel, t: o.t, paso: o.paso, manos: null, mira: o.mira, agacha: 0 }, w = o.w || 0, b = Math.sin(w * PI); if (!d) return per.pose(e);
    if (d.k) d.k(herr, w, o); if (d.vib && (o.usa || o.riega)) herr.position.y += Math.random() * 0.004; const ll = d.lleva ? sua(o.lleva || 0) : 0, monta = d.pose === 'monta', k = monta ? 0 : sua(o.vel / 1.2), a = (o.paso || 0) * 2 * PI;
    if (d.pose !== 'empuja' && !monta) { herr.position.y += 0.012 * k * Math.cos(2 * a - 0.5); herr.position.x += Math.sin(a) * 0.015 * k; }
    if (ll) { const q = d.lleva; _h.set(q.h[0], q.h[1] + 0.012 * k * Math.cos(2 * a - 0.5), q.h[2] + Math.cos(a) * 0.075 * k); _t.copy(q.p).applyQuaternion(q.q).negate().add(_h); herr.position.lerp(_t, ll); herr.quaternion.slerp(q.q, ll); if (d.sep) herr.userData.cierra(ll); }
    const G2 = d.gi.map((g, i) => { if (!g) return null; const m = ME[i]; m.p.copy(g.p); m.d.copy(g.d); m.w = i ? 1 : 1 - ll; m.k = null; if (!ll) { const sg = herr.userData.sg || (herr.userData.sg = [{}, {}]); m.k = sg[i]; } else if (herr.userData.sg && herr.userData.sg[i].s === -1) m.d.negate(); if (d.sep) { const an = (i ? -1 : 1) * (herr.userData.abre || 0); m.p.applyAxisAngle(_u, an); m.d.applyAxisAngle(_u, an); } if (ll && i) { m.p.lerp(d.lleva.p, ll); m.d.lerp(d.lleva.d, ll).normalize(); } return m; });
    // si un brazo no alcanza, la herramienta se acerca al cuerpo en vez de soltarse
    if (d.pose !== 'empuja' && !monta) for (let z = 0; z < 6; z++) { herr.updateMatrix(); G2.forEach((m, i) => { if (!m || m.w < 0.5) return; const S = per.P[i ? 8 : 5], L = per.L[i], al = (L[0] + L[1]) * 0.93; _t.copy(m.p).applyMatrix4(herr.matrix).sub(S); const l = _t.length(); if (l > al && !i && d.gi[0].p.x === 0 && d.gi[0].p.z === 0 && d.gi[1] && d.gi[1].p.x === 0 && m.p.distanceTo(G2[1].p) > 0.24) { m.p.lerp(G2[1].p, 0.2); return; } if (l > al) { herr.position.addScaledVector(_t, (al - l) / l); herr.updateMatrix(); } }); }
    herr.updateMatrix(); G2.forEach(m => { if (m) { m.p.applyMatrix4(herr.matrix); m.d.transformDirection(herr.matrix); } }); e.manos = G2; const f = 1 - ll;
    e.inclina = ((d.inc || 0) + (d.inG || 0) * b) * f; e.agacha = o.agacha || 0; e.empuja = d.pose === 'empuja'; if (d.gG && w > 0) e.giro = -d.gG * (w > 0.62 ? sua((1 - w) / 0.38) : w > 0.42 ? 1 - Math.pow((0.62 - w) / 0.2, 1.6) * 1.4 : -0.4 * sua(w / 0.42)); if (monta) { e.vel = 0; e.empuja = false; e.sienta = { p: V(...d.asiento), pies: d.pies.map(q => V(...q)) }; }
    per.pose(e);
  };
})();
