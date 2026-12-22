/* Mano Verde · tu vivero: el punto de partida entre trabajos.
   Las plantas raras crecen en tiempo real, también con el juego cerrado. */
(function () {
  'use strict';
  const T = THREE, M = MV.M, PI = Math.PI;

  class Vivero {
    constructor() {
      this.esVivero = true; this.z = 0; this.W = 28; this.H = 22; this.gx = 0; this.group = new T.Group(); this.rects = []; this.circ = []; this.anim = [];
      const W = this.W, H = this.H, r = MV.rng(77), g = new M.Geo();
      this.turno = MV.turno(); this.clima = MV.climaTurno(this.turno);
      g.caja('#7cc04a', W, 0.1, H, 0, -0.09, 0);
      for (let i = 0; i < 130; i++) g.cono(i % 2 ? '#8fd052' : '#69ad3d', 0.09, 0.22 + r() * 0.16, (r() - 0.5) * W, 0, (r() - 0.5) * H, 4);
      // senderos
      for (let i = 0; i < 12; i++) g.caja(i % 2 ? '#d9d3c5' : '#cbc4b4', 2.4, 0.06, 0.92, 0, 0, H / 2 - 0.4 - i * 0.98); for (let i = 0; i < 24; i++) if (Math.abs(i - 11.5) > 1) g.caja(i % 2 ? '#d9d3c5' : '#cbc4b4', 0.95, 0.06, 1.6, (i - 11.5) * 1.0, 0, -1.0);
      // invernadero al fondo
      const ig = [0, -H / 2 + 3.2]; g.en(ig[0], 0, ig[1], 0, 1, () => {
        g.caja('#b5563c', 9.4, 0.8, 4.4, 0, 0, 0); g.caja('#c9eef2', 9.2, 2, 4.2, 0, 0.8, 0); g.techo('#b5e4ea', 9.4, 1.7, 4.4, 0, 2.8, 0);
        for (let i = 0; i < 7; i++) { const x = -4.6 + i * 1.533; g.caja('#ffffff', 0.12, 2.1, 4.34, x, 0.8, 0); g.techo('#ffffff', 0.12, 1.78, 4.56, x, 2.82, 0); } g.caja('#ffffff', 9.5, 0.12, 4.5, 0, 2.78, 0); g.caja('#ffffff', 9.4, 0.14, 0.14, 0, 4.5, 0);
        g.caja('#2f8f5a', 1.7, 2.3, 0.14, 0, 0.1, 2.2); g.caja('#c9eef2', 1.3, 1.6, 0.16, 0, 0.6, 2.21);
        [-3.4, -1.9, 1.9, 3.4].forEach((x, i) => { g.cil('#c8643c', 0.32, 0.24, 0.42, x, 0, 2.8, 9); g.bola(['#ff7a9c', '#ffd23f', '#ffffff', '#c79bf0'][i], 0.34, x, 0.68, 2.8); });
      }); this.rects.push([-4.8, -H / 2 + 0.8, 4.8, -H / 2 + 5.6]); this.casaBox = [-4.8, -H / 2 + 0.8, 4.8, -H / 2 + 5.6, 4.5];
      for (let x = -W / 2 + 0.5; x < W / 2; x++) { g.en(x, 0, -H / 2, 0, 1, () => M.poste[0](g)); if (Math.abs(x) > 1.9) g.en(x, 0, H / 2, 0, 1, () => M.poste[0](g)); }
      for (let z = -H / 2 + 0.5; z < H / 2; z++) { g.en(-W / 2, 0, z, PI / 2, 1, () => M.poste[0](g)); g.en(W / 2, 0, z, PI / 2, 1, () => M.poste[0](g)); }
      this.rects.push([-W / 2, H / 2 - 0.15, -1.45, H / 2 + 0.15], [1.45, H / 2 - 0.15, W / 2, H / 2 + 0.15]);
      const puesto = (x, z, c, f) => { g.en(x, 0, z, 0, 1, () => { g.caja('#b07a45', 3.4, 1, 1.1, 0, 0, 0); g.caja('#c9915a', 3.6, 0.12, 1.3, 0, 1, 0); [-1.6, 1.6].forEach(q => g.caja('#8f6032', 0.14, 2.9, 0.14, q, 0, -0.45)); for (let i = 0; i < 8; i++) g.caja(i % 2 ? '#ffffff' : c, 0.47, 0.09, 1.9, -1.65 + i * 0.47, 2.75, 0.1, 0.24); for (let i = 0; i < 8; i++) g.cil(i % 2 ? '#ffffff' : c, 0.235, 0.235, 0.09, -1.65 + i * 0.47, 2.42, 1.0, 8, PI / 2); f(); }); this.rects.push([x - 1.8, z - 0.7, x + 1.8, z + 0.7]); };
      puesto(9.6, 3.4, '#e8483a', () => { g.cil('#b07a45', 0.04, 0.04, 1, -1.1, 1.1, 0, 6, 0, 0, 0.3); g.caja('#aeb9c2', 0.3, 0.36, 0.05, -1.25, 1.95, 0, 0, 0, 0.3); g.caja('#3fae5a', 0.5, 0.3, 0.6, 0.1, 1.12, 0); g.cil('#3fa8c9', 0.2, 0.22, 0.36, 1, 1.12, 0, 9); });
      puesto(9.6, -4.4, '#2f9e58', () => { for (let i = 0; i < 5; i++) { g.caja(['#e8402f', '#ffc21a', '#3f74e8', '#d9258a', '#8a3fd1'][i], 0.42, 0.56, 0.06, -1.2 + i * 0.6, 1.12, 0.1, -0.2); g.caja('#ffffff', 0.26, 0.2, 0.07, -1.2 + i * 0.6, 1.3, 0.1, -0.2); } });
      // tablero de misiones y composta
      g.en(4.4, 0, 6.9, 0, 1, () => { g.caja('#8f6032', 0.14, 2.2, 0.14, -1, 0, 0); g.caja('#8f6032', 0.14, 2.2, 0.14, 1, 0, 0); g.caja('#c9915a', 2.4, 1.3, 0.12, 0, 0.9, 0); g.techo('#2f9e58', 2.8, 0.4, 0.7, 0, 2.2, 0); [['#fff7d6', -0.65], ['#d8f0ff', 0.05], ['#ffe0ea', 0.72]].forEach((q, i) => g.caja(q[0], 0.55, 0.75, 0.03, q[1], 1.15 + i % 2 * 0.1, 0.08, 0, 0, (i - 1) * 0.06)); }); this.rects.push([3.2, 6.7, 5.6, 7.1]);
      g.en(-10.6, 0, 7, 0, 1, () => { for (let i = 0; i < 4; i++) { g.caja('#8f6032', 2, 0.24, 0.1, 0, 0.05 + i * 0.3, 0.8); g.caja('#8f6032', 2, 0.24, 0.1, 0, 0.05 + i * 0.3, -0.8); g.caja('#a87848', 0.1, 0.24, 1.6, -1, 0.05 + i * 0.3, 0); g.caja('#a87848', 0.1, 0.24, 1.6, 1, 0.05 + i * 0.3, 0); } g.bola('#5d4029', 0.95, 0, 0.85, 0, 1, 0.55, 0.8); g.bola('#7da33d', 0.25, 0.3, 1.3, 0.1, 1, 0.5, 1, 0); });
      this.rects.push([-11.7, 6, -9.5, 8]);
      [[-12, -8.4], [12, -8.6], [12.4, 8.6]].forEach(p => { g.en(p[0], 0, p[1], 0, 1, () => M.arbol.redondo(g, r)); this.circ.push([p[0], p[1], 0.35]); }); g.en(-5, 0, 8.6, PI, 1, () => M.banca(g)); this.rects.push([-6, 8.2, -4, 9]);
      MV.alrededores(g, 0, W, H, r);
      const m = g.malla(); this.group.add(m);
      this.camion = { x: 5.2, z: H / 2 + 5 }; const cm = M.camioneta(MV.p.equipo.camioneta).geometry, c = new T.Mesh(cm, M.mat); c.castShadow = true; c.position.set(5.2, 0, H / 2 + 5); c.rotation.y = PI / 2; this.group.add(c); this.mCam = c; this.rects.push([2.5, H / 2 + 4, 7.9, H / 2 + 6]);
      // 16 parcelas, ocho a cada lado del sendero
      this.par = []; for (let i = 0; i < MV.PARCELAS_MAX; i++) { const c = i % 4, f = Math.floor(i / 4); this.par.push({ x: -11.4 + c * 2.35, z: (f < 2 ? -7.2 + f * 2.3 : 1.2 + (f - 2) * 2.3) }); }
      this.par.sort((a, b) => Math.hypot(a.x + 3, a.z - 1.5) - Math.hypot(b.x + 3, b.z - 1.5));
      this.pg = new T.Group(); this.group.add(this.pg); this.refrescar();
      this.fijas = [
        { x: 5.2, z: H / 2 + 5, r: 3.8, id: 'mapa', t: 'Ver trabajos' }, { x: 9.6, z: 4.4, r: 2.3, id: 'tienda', t: 'Tienda de herramientas' },
        { x: 9.6, z: -3.4, r: 2.3, id: 'semillas', t: 'Puesto de semillas' }, { x: 4.4, z: 7.4, r: 2, id: 'misiones', t: 'Tablero de misiones' }, { x: 0, z: -4.8, r: 2, id: 'herbario', t: 'Abrir herbario' }];
      this.zonas = this.fijas; this.inicio = [0, 3.5]; this.lim = { x0: -W / 2 + 0.4, x1: W / 2 - 0.4, z0: -H / 2 + 0.4, z1: H / 2 + 4.8 };
    }
    refrescar() { // dibuja camas, letreros y plantas según la partida
      while (this.pg.children.length) { const c = this.pg.children[0]; this.pg.remove(c); M.liberar(c); }
      const g = new M.Geo(), n = MV.p.nParcelas; this.plantas = [];
      this.par.forEach((p, i) => {
        if (i < n) { g.caja('#c98a4b', 1.7, 0.3, 1.7, p.x, 0, p.z); g.caja('#6b4a30', 1.46, 0.08, 1.46, p.x, 0.26, p.z); }
        else { g.caja('#a8c988', 1.7, 0.05, 1.7, p.x, 0, p.z); if (i === n) { g.caja('#8f6032', 0.1, 0.8, 0.1, p.x, 0, p.z); g.caja('#ffd23f', 0.9, 0.5, 0.08, p.x, 0.7, p.z); g.caja('#3b2a12', 0.4, 0.08, 0.1, p.x, 0.91, p.z); g.caja('#3b2a12', 0.08, 0.4, 0.1, p.x, 0.75, p.z); } }
      });
      this.pg.add(g.malla());
      for (let i = 0; i < n; i++) this.ponPlanta(i);
    }
    ponPlanta(i) {
      const v = this.plantas[i]; if (v) { this.pg.remove(v); M.liberar(v); this.plantas[i] = null; }
      const q = MV.p.parcelas[i]; if (!q) return; const e = MV.especie[q.e], m = M.planta(e, q.m); m.position.set(this.par[i].x, 0.33, this.par[i].z); m.rotation.y = i * 1.3; this.pg.add(m); this.plantas[i] = m;
    }
    avance(i) { const q = MV.p.parcelas[i]; return q ? MV.clamp((Date.now() - q.t0) / (MV.especie[q.e].t * 1000), 0, 1) : 0; }
    plantar(i, id) { const p = MV.p; if (!(p.semillas[id] > 0)) return; p.semillas[id]--; p.parcelas[i] = { e: id, t0: Date.now(), m: MV.sortearMutacion(this.clima, Math.random) }; this.ponPlanta(i); MV.audio.fx('raiz'); MV.part.emite(this.par[i].x, 0.6, this.par[i].z, '#6b4a30', 8, 2.4); MV.guardar(); }
    arrancar(i) { const p = MV.p, q = p.parcelas[i]; if (!q) return; p.semillas[q.e] = (p.semillas[q.e] || 0) + 1; p.parcelas[i] = null; this.ponPlanta(i); MV.guardar(); }
    costoAbono(i) { return 4 * (MV.especie[MV.p.parcelas[i].e].r + 1); }
    abonar(i) { const p = MV.p, q = p.parcelas[i], c = this.costoAbono(i); if (p.composta < c) { MV.audio.fx('no'); MV.ui.aviso('Te falta composta. La consigues al descargar desechos en la camioneta.'); return; } p.composta -= c; const fin = q.t0 + MV.especie[q.e].t * 1000; q.t0 -= (fin - Date.now()) / 2; MV.audio.fx('listo'); MV.part.emite(this.par[i].x, 0.8, this.par[i].z, '#8fd052', 12, 2.6); MV.ui.hud(); MV.guardar(); }
    cosechar(i) {
      const p = MV.p, q = p.parcelas[i], e = MV.especie[q.e], x = q.m ? MV.MUTACIONES[q.m].x : 1, v = Math.round(e.valor * x * (1 + MV.bonoAlbum(p.album) / 100) * (1 + 0.5 * p.sucursales)), P = this.par[i];
      MV.cobrar(v); MV.ui.flotante('+$' + MV.dinero(v), P.x, 1.7, P.z, q.m ? MV.MUTACIONES[q.m].c : null); MV.audio.fx(q.m ? 'raro' : 'moneda'); MV.part.emite(P.x, 1, P.z, e.c1, 10, 3); MV.contar('cosecha', 1);
      if (q.m) { const a = p.album[q.e] || (p.album[q.e] = { m: [] }); if (!a.m.includes(q.m)) { a.m.push(q.m); MV.ui.aviso('Nueva variante: ' + e.n + ' ' + MV.MUTACIONES[q.m].n.toLowerCase() + ' (×' + x + ')', MV.MUTACIONES[q.m].c); } }
      q.t0 = Date.now(); q.m = MV.sortearMutacion(this.clima, Math.random); this.ponPlanta(i); MV.guardar();
    }
    actualizar(dt) {
      const J = MV.j, t = MV.uni.t.value, z = this.fijas.slice(); let mejor = null, md = 1.75;
      for (let i = 0; i < MV.p.nParcelas; i++) {
        const m = this.plantas[i], P = this.par[i], d = Math.hypot(P.x - J.x, P.z - J.z);
        if (m) { const a = this.avance(i), s = 0.22 + 0.98 * a; m.scale.setScalar(a >= 1 ? 1.2 + Math.sin(t * 4 + i) * 0.05 : s); if (a >= 1) m.rotation.y += dt * 0.6; if (a >= 1 && d < 1.7) { this.cosechar(i); continue; } if (a >= 1 && Math.random() < dt * 1.5) MV.part.emite(P.x + (Math.random() - 0.5), 0.8 + Math.random() * 0.6, P.z + (Math.random() - 0.5), '#ffe98a', 1, 0.7); if (m.material === M.matMut.arcoiris) m.material.color.setHSL((t * 0.25) % 1, 0.85, 0.62); }
        if (d < md) { md = d; mejor = i; }
      }
      const n = MV.p.nParcelas; if (n < MV.PARCELAS_MAX) { const P = this.par[n]; if (Math.hypot(P.x - J.x, P.z - J.z) < 1.5) { mejor = null; z.push({ x: P.x, z: P.z, r: 1.6, id: 'comprar', t: 'Comprar parcela · $' + MV.dinero(MV.costoParcela(n)) }); } }
      if (mejor !== null) { const q = MV.p.parcelas[mejor], P = this.par[mejor]; z.push({ x: P.x, z: P.z, r: 1.8, id: 'parcela', i: mejor, t: q ? MV.especie[q.e].n + ' · ' + MV.tiempo(MV.especie[q.e].t * (1 - this.avance(mejor))) : 'Plantar aquí' }); }
      this.zonas = z;
      const T1 = MV.turno(); if (T1 !== this.turno) { this.turno = T1; const c = MV.climaTurno(T1); if (c !== this.clima) { this.clima = c; MV.ponerClima(c); MV.ui.aviso('El clima cambió: ' + MV.CLIMAS[c].toLowerCase()); } MV.ui.refrescar('semillas'); }
      for (let i = this.anim.length - 1; i >= 0; i--) this.anim.splice(i, 1);
    }
    destruir() { M.liberar(this.group); }
  }
  MV.turno = () => Math.floor(Date.now() / 1000 / MV.TURNO);
  MV.Vivero = Vivero;
})();
