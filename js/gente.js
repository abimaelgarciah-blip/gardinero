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
    DAT[id] = { id, H, partes, tex, pu, alto: d.coronilla, ropas: {} };
  })());

  // Base ortonormal [a, b⊥a, a×b] como cuaternión
  const _m = new T.Matrix4(), _a = V(), _b = V(), _c = V();
  function base(a, b) { _a.copy(a).normalize(); _b.copy(b).addScaledVector(_a, -b.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(_a.y, _a.z, _a.x).cross(_a); _b.normalize(); _c.crossVectors(_a, _b); return Q().setFromRotationMatrix(_m.makeBasis(_a, _b, _c)); }

  // Pinta la mezclilla de otro color conservando arrugas y costuras
  function ropa(D, c) {
    if (!c) return null; if (D.ropas[c]) return D.ropas[c]; const i = D.tex.ropa.image, cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const x = cv.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data, k = new T.Color(c), h = k.getHex(T.SRGBColorSpace), R = h >> 16, Gr = (h >> 8) & 255, B = h & 255;
    for (let q = 0; q < a.length; q += 4) { const r = a[q], g = a[q + 1], b = a[q + 2], s = MV.clamp((b - r - 6) / 22, 0, 1); if (!s) continue; const l = (r * 0.3 + g * 0.59 + b * 0.11) / 92; a[q] += (Math.min(255, R * l) - r) * s; a[q + 1] += (Math.min(255, Gr * l) - g) * s; a[q + 2] += (Math.min(255, B * l) - b) * s; }
    x.putImageData(d, 0, 0); const t = new T.Texture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return D.ropas[c] = t;
  }

  // ------------------------------------------------------------ persona
  class Persona {
    constructor(id, o) {
      o = o || {}; const D = this.D = DAT[id], H = D.H; this.g = new T.Group(); this.b = H.map((h, i) => { const b = new T.Bone(), p = PADRE[i]; b.position.copy(p < 0 ? h : h.clone().sub(H[p])); return b; }); this.b.forEach((b, i) => { if (PADRE[i] >= 0) this.b[PADRE[i]].add(b); }); this.g.add(this.b[0]); this.g.updateMatrixWorld(true);
      const sk = new T.Skeleton(this.b), t = ropa(D, o.ropa), I = new T.Matrix4(); D.partes.forEach(p => { if (p.k === 'sombrero' && o.sinSombrero) return; let m = p.m; if (p.k === 'ropa' && t) { m = m.clone(); m.map = t; this.mr = m; } const s = new T.SkinnedMesh(p.g, m); s.bind(sk, I); s.castShadow = p.k !== 'ojos' && p.k !== 'pestanas' && p.k !== 'cejas'; s.receiveShadow = true; s.frustumCulled = false; this.g.add(s); }); this.sk = sk;
      this.W = H.map(Q); this.P = H.map(h => h.clone()); this.L = [5, 8].map(i => [H[i + 1].distanceTo(H[i]), H[i + 2].distanceTo(H[i + 1])]); this.LP = [11, 15].map(i => [H[i + 1].distanceTo(H[i]), H[i + 2].distanceTo(H[i + 1])]);
      this.BB = [5, 8].map(i => { const u = H[i + 1].clone().sub(H[i]).normalize(), l = H[i + 2].clone().sub(H[i + 1]).normalize(), n = V().crossVectors(u, l).normalize(); return [base(u, n).invert(), base(l, n).invert()]; }); this.BP = [11, 15].map(i => [base(H[i + 1].clone().sub(H[i]), X).invert(), base(H[i + 2].clone().sub(H[i + 1]), X).invert()]); this.esc = 1; this.pasoP = 0;
      if (o.gorro) this.ponGorro(o.gorro); this.pose({ vel: 0, t: 0 });
    }
    ponGorro(g) { const D = this.D; g.position.set(0, D.alto - D.H[4].y, -0.012); this.b[4].add(g); }
    cuelga(i, o) { this.b[i].add(o); }
    // Cadena de dos huesos: raíz i, meta t, codo o rodilla hacia pole
    cad(i, L, B, t, pole, lat) {
      const S = this.P[i], d = V().subVectors(t, S), D = MV.clamp(d.length(), 0.05, (L[0] + L[1]) * 0.9995); d.normalize(); const ca = MV.clamp((L[0] * L[0] + D * D - L[1] * L[1]) / (2 * L[0] * D), -1, 1), sa = Math.sqrt(1 - ca * ca), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
      const e = this.P[i + 1].copy(S).addScaledVector(d, L[0] * ca).addScaledVector(p, L[0] * sa), f = this.P[i + 2].copy(S).addScaledVector(d, D), u = V().subVectors(e, S), l = V().subVectors(f, e), n = lat || V().crossVectors(u, l).normalize(); if (!lat && n.lengthSq() < 0.5) n.crossVectors(p, d).negate(); this.W[i].copy(base(u, n)).multiply(B[0]); this.W[i + 1].copy(base(l, n)).multiply(B[1]);
    }
    hijo(i) { const p = PADRE[i], H = this.D.H; this.P[i].copy(H[i]).sub(H[p]).applyQuaternion(this.W[p]).add(this.P[p]); }
    // e: vel, t, paso, manos [izq, der] {p, d}, agacha, inclina, giro, mira, sienta {p, pies}, saluda
    pose(e) {
      const H = this.D.H, W = this.W, P = this.P, v = e.vel || 0, k = MV.clamp(v / 0.7, 0, 1), run = MV.clamp((v - 1.9) / 2.2, 0, 1), t = e.t || 0, ph = (e.paso || 0) % 1, ag = e.agacha || 0, inc = (e.inclina || 0) + 0.03 * k + 0.13 * run, giro = e.giro || 0, res = Math.sin(t * 1.6) * 0.012, eu = new T.Euler();
      const bob = k * (0.018 + 0.035 * run) * Math.cos(ph * 4 * PI + (run > 0.5 ? PI : 0)) - 0.02 * k - 0.045 * run, tw = Math.sin(ph * 2 * PI) * 0.1 * k * (1 + run * 0.6);
      P[0].copy(H[0]); if (e.sienta) P[0].copy(e.sienta.p); else { P[0].y += bob - ag * 0.42; P[0].z -= ag * 0.16 + (e.inclina || 0) * 0.12; P[0].x += Math.sin(ph * 2 * PI) * 0.018 * k * (1 - run); }
      W[0].setFromEuler(eu.set(inc * 0.25 + ag * 0.25, tw + giro * 0.3, Math.cos(ph * 2 * PI) * 0.03 * k, 'YXZ')); this.hijo(1); W[1].setFromEuler(eu.set(inc * 0.6 + ag * 0.55 + res * 0.4, giro * 0.65 - tw * 0.2, 0, 'YXZ')); this.hijo(2); W[2].setFromEuler(eu.set(inc + ag * 0.75 + res, giro - tw * 0.9, 0, 'YXZ')); this.hijo(3); const mi = e.mira || [0.12, 0]; W[3].setFromEuler(eu.set(inc * 0.5 + ag * 0.5, giro * 0.45 + mi[1] * 0.4, 0, 'YXZ')); this.hijo(4); W[4].setFromEuler(eu.set(mi[0] + ag * 0.35, mi[1] + giro * 0.2, Math.sin(t * 0.6) * 0.015, 'YXZ'));
      // piernas
      const zan = MV.lerp(MV.lerp(1.1, 1.45, MV.clamp(v / 1.9, 0, 1)), 2.6, run), st = MV.lerp(0.62, 0.36, run), s = zan * st;
      [11, 15].forEach((i, l) => {
        this.hijo(i); const an = H[i + 2], f = V(an.x * (1 - 0.25 * run * k), an.y, an.z + ag * (l ? -0.16 : 0.2)); let pit = 0, q = (ph + l * 0.5) % 1;
        if (e.sienta) f.copy(e.sienta.pies[l]); else if (k > 0) { let z, y = 0; if (q < st) { const u = q / st; z = s * (0.5 - u); pit = u < 0.2 ? -0.28 * (1 - u / 0.2) * (1 - run) : u > 0.62 ? (u - 0.62) * 1.9 : 0; y = u > 0.62 ? (u - 0.62) * 0.26 : 0; } else { const u = (q - st) / (1 - st), h = u * u * (3 - 2 * u); z = s * (-0.5 + h); y = Math.sin(u * PI) * MV.lerp(0.07, 0.24, run) + 0.1 * (1 - u); pit = MV.lerp(0.72, -0.28, h) + run * 0.7 * Math.sin(u * PI); } f.z += z * k - 0.06 * run; f.y += y * k; pit *= k; }
        if (ag > 0.3 && l) { f.y += 0.05; pit = 0.6; } const lat = X.clone().applyQuaternion(W[0]), pole = V(l ? -0.12 - ag * 0.2 : 0.12 + ag * 0.2, 0.1, 1); lat.addScaledVector(Y, 0); this.cad(i, this.LP[l], this.BP[l], f, pole, null); // el eje de la rodilla se rehace con la pierna ya doblada
        const u = V().subVectors(P[i + 1], P[i]), w = V().subVectors(P[i + 2], P[i + 1]), n = V().crossVectors(u, pole).negate(); n.addScaledVector(u, -n.dot(u) / u.lengthSq()).normalize(); if (n.x < 0) n.negate(); W[i].copy(base(u, n)).multiply(this.BP[l][0]); n.addScaledVector(w, -n.dot(w) / w.lengthSq()).normalize(); W[i + 1].copy(base(w, n)).multiply(this.BP[l][1]);
        W[i + 2].setFromEuler(eu.set(pit, 0, 0)); this.hijo(i + 3); W[i + 3].setFromEuler(eu.set(pit > 0.25 ? pit * 0.45 : pit, 0, 0));
      });
      // brazos
      [5, 8].forEach((i, l) => {
        this.hijo(i); const sg = l ? -1 : 1, m = e.manos && e.manos[l], tg = V(), pu = this.D.pu[l], L = this.L[l];
        if (m) { const q = W[i + 2], a = m.d.clone().normalize(), dir = m.p.clone().sub(P[i]); if (m.b) dir.copy(m.b); q.copy(base(a, dir)).multiply(pu.B0.clone().invert()); tg.copy(pu.off).applyQuaternion(q).negate().add(m.p); this.cad(i, L, this.BB[l], tg, m.polo || V(sg * 0.75, -0.8, -0.45), null); return; }
        const sw = -Math.sin(ph * 2 * PI) * sg * k, al = L[0] + L[1]; if (e.saluda && l) { tg.set(P[i].x - 0.24, P[i].y + 0.33, P[i].z + 0.18).x += Math.sin(t * 8) * 0.09; this.cad(i, L, this.BB[l], tg, V(-1, -0.6, 0), null); W[i + 2].copy(W[i + 1]); return; }
        tg.set(sg * (0.1 + 0.02 * k), -al * MV.lerp(0.975, 0.62, run) + 0.02, sw * MV.lerp(0.24, 0.3, run) + 0.05 + run * 0.17).applyEuler(eu.set(0, giro, 0)).add(P[i]); this.cad(i, L, this.BB[l], tg, V(sg * 0.25, -0.2, -1), null); W[i + 2].copy(W[i + 1]);
      });
      const q = Q(); this.b.forEach((b, i) => { const p = PADRE[i]; if (p < 0) { b.position.copy(P[0]); b.quaternion.copy(W[0]); } else b.quaternion.copy(q.copy(W[p]).invert().multiply(W[i])); });
    }
    // Mantiene el pie en el suelo: cada ciclo avanza lo que recorre la zancada
    ciclo(d, v) { const run = MV.clamp((v - 1.9) / 2.2, 0, 1); this.pasoP += d / MV.lerp(MV.lerp(1.1, 1.45, MV.clamp(v / 1.9, 0, 1)), 2.6, run); return this.pasoP; }
    liberar() { if (this.mr) this.mr.dispose(); this.sk.dispose(); }
  }
  N.Persona = Persona;
})();
