/* Mano Verde · poda por carriles: la podadora avanza en línea recta, dobla a 90° sobre su propio plato
   y se alinea sola con la franja de pasto alto que sigue. La persona rodea a la máquina o la jala si no tiene lugar. */
(function () {
  'use strict';
  const PI = Math.PI, Q = PI / 2, C = MV.Carril = {}, uno = a => Math.atan2(Math.sin(a), Math.cos(a)), E = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  let cu = 0, eje = null, mezcla = false, q = null, meta = 0, vuelta = false, giro = 1, espera = 0, lado = 1, dentro = false, trabado = 0, vx = 0, vz = 0, desvio = 0, espD = 0, tope = false, refX = 0, refZ = 0, refT = 0;
  C.suelta = () => { q = null; eje = null; mezcla = false; vuelta = false; trabado = 0; };
  C.rumbo = () => q;

  // La cámara descansa en cuartos de vuelta: así «arriba» siempre es derecho hacia el fondo del jardín.
  C.cuarto = yaw => { if (Math.abs(yaw - cu * Q) > 0.85) cu = Math.round(yaw / Q); return cu * Q; };

  // ¿Qué estorba en este punto? 0 nada, -1 un muro o mueble, o el radio de algo redondo (árbol, arbusto, fuente)
  function toca(x, z, R) { const m = MV.mundo; for (const r of m.rects) { const dx = x - MV.clamp(x, r[0], r[2]), dz = z - MV.clamp(z, r[1], r[3]); if (dx * dx + dz * dz < R * R) return -1; } for (const c of m.circ) if (Math.hypot(x - c[0], z - c[1]) < c[2] + R) return c[2]; return 0; }
  const cabe = (x, z, R) => { const L = MV.mundo.lim; return x > L.x0 - 0.02 && x < L.x1 + 0.02 && z > L.z0 - 0.02 && z < L.z1 + 0.02 && !toca(x, z, R); };

  // Carriles repartidos de orilla a orilla, con un pequeño traslape
  function franjas(e, w) { const g = MV.mundo, lo = E[e][0] ? g.z0 : g.x0, L = -2 * lo, n = Math.max(2, Math.ceil((L - w) / (w * 0.92)) + 1); return { a: lo + w / 2, s: (L - w) / (n - 1), n }; }
  // Pasto alto que queda en la franja de centro u, desde x,z hacia el rumbo e
  function alto(e, u, x, z, w) {
    const g = MV.mundo, [ax, az] = E[e], c = g.ces; let n = 0;
    for (let f = -0.2; f < 60; f += 0.35) { const X = ax ? x + ax * f : u, Z = ax ? u : z + az * f; if (Math.abs(X) > g.W / 2 || Math.abs(Z) > g.H / 2) { if (f > 1) break; continue; } if (f > 0.6 && toca(X, Z, 0) < 0) break;
      for (let i = -1; i < 2; i++) { const xx = ax ? X : X + i * w * 0.34, zz = ax ? Z + i * w * 0.34 : Z, k = g.ix(xx, zz), p = c.px(xx, zz); if (k >= 0 && p >= 0 && g.tipo[k] === 1 && !g.hoja[k] && c.d[p * 4] > 20) n++; } }
    return n;
  }
  // La mejor franja al alcance: la de aquí o la de al lado, según dónde quede más pasto alto por delante
  function elige(e, x, z, w) {
    const F = franjas(e, w), u = E[e][0] ? z : x, i0 = MV.clamp(Math.round((u - F.a) / F.s), 0, F.n - 1); let m = F.a + i0 * F.s, mp = 2.5, mn = 0;
    for (let i = Math.max(0, i0 - 2); i <= Math.min(F.n - 1, i0 + 2); i++) { const c = F.a + i * F.s, d = Math.abs(c - u) / F.s; if (d > 1.3) continue; const n = alto(e, c, x, z, w), p = n * (1 - 0.22 * d) * (d > 0.3 && Math.sign(c - u) === lado ? 1.12 : 1); if (p > mp) { mp = p; m = c; mn = n; } }
    return { u: m, n: mn };
  }
  C.mira = (e, x, z, w) => elige(e, x, z, w).n; C.falta = (x, z, w) => q === null ? 0 : alto(q, meta, x, z, w);

  // Rumbo pedido: uno de los cuatro lados del lote, o null
  function pedido(ix, iz, dedo) {
    const a = Math.abs(ix), b = Math.abs(iz); if (a + b < 0.01) { eje = null; mezcla = false; return null; }
    if (!dedo && a > 0.1 && b > 0.1) { if (!mezcla) { mezcla = true; eje = eje === 'x' ? 'z' : eje === 'z' ? 'x' : 'z'; } } // dos teclas: manda la última
    else { mezcla = false; if (!eje || (eje === 'x' ? b > a * 1.3 : a > b * 1.3)) eje = a > b ? 'x' : 'z'; }
    const dx = eje === 'x' ? Math.sign(ix) : 0, dz = eje === 'z' ? Math.sign(iz) : 0, cs = Math.cos(cu * Q), sn = Math.sin(cu * Q); return ((Math.round(Math.atan2(dx * cs + dz * sn, -dx * sn + dz * cs) / Q) % 4) + 4) % 4;
  }

  const _k = { x: 0, z: 0 }, _p = { x: 0, z: 0 };
  // j: jugador; o: { ix, iz, l, dedo, vel, ancho, ad (del jugador al plato), monta, choque }
  C.paso = function (dt, j, o) {
    const g = MV.mundo, w = o.ancho, ad = o.ad; let l = o.l, x = j.x + Math.sin(j.dir) * ad, z = j.z + Math.cos(j.dir) * ad; const de = Math.abs(z) < g.H / 2 && Math.abs(x) < g.W / 2; if (q === null) dentro = de;
    let e = pedido(o.ix, o.iz, o.dedo); if (l) l = Math.max(l, 0.6); else if (j.ritmo) { l = 1; e = q === null ? ((Math.round(j.dir / Q) % 4) + 4) % 4 : q; } else e = null;
    if (e !== null && (e !== q || de !== dentro)) {
      const u = E[e][0] ? z : x; if (e !== q) { q = e; desvio = 0; tope = false; refT = 0; const d = Math.abs(uno(q * Q - j.dir)); vuelta = d > 0.12; espera = 0; giro = 0; } dentro = de; trabado = 0; meta = de ? elige(q, x, z, w).u : u; if (Math.abs(meta - u) > 0.2) lado = Math.sign(meta - u);
    }
    let [ax, az] = q === null ? [Math.sin(j.dir), Math.cos(j.dir)] : E[q]; const enX = q !== null && ax !== 0, u = enX ? z : x, nar = o.monta ? 0.2 : 0, R = o.monta ? 0.3 : 0.22; let fr = 1, dl = 0;
    if (l && q !== null) {
      // rodea lo que estorba: el desvío más corto que libra el obstáculo, sin cambiar de lado a medio camino
      const libre = (v, hasta) => { for (let f = 0.1; f <= (hasta || 0.5) + 0.01; f += 0.2) { const t = enX ? toca(x + ax * (f + nar), v, R) : toca(v, z + az * (f + nar), R); if (t) return t; } return 0; }; let ob = meta; const t = libre(meta), Li = g.lim, a0 = enX ? Li.z0 : Li.x0, a1 = enX ? de ? g.H / 2 - R : Li.z1 : Li.x1;
      if (t) { const max = t > 0 ? 2 * (t + R) + 0.1 : de ? 0.55 : 2.4; const fin = t > 0 ? 0.5 + t + R : 0.5; let mc = 1e9; ob = u; if (!desvio || !(espD > 0)) desvio = 0; espD = 0.6; for (let d = 0.08; d <= max; d += 0.08) for (const s of [-1, 1]) { const v = meta + s * d, c = d + 0.4 * Math.abs(v - u) + (desvio === -s ? 3 : 0); if (c < mc && v > a0 && v < a1 && !libre(v, fin)) { mc = c; ob = v; } } if (mc < 1e9) { desvio = Math.sign(ob - meta); let m = ob - Math.sign(ob - meta) * 0.08; for (let i = 0; i < 4; i++) { const v = (ob + m) / 2; if (libre(v, fin)) m = v; else ob = v; } } } // afina la orilla para que el rodeo sea suave
      espD -= dt; const er = ob - u; dl = MV.clamp(er * 10, -2.8, 2.8) * dt; if (Math.abs(dl) > Math.abs(er)) dl = er; if (trabado < 0.25) fr = MV.clamp(1.35 - Math.abs(er) * 4, t && de && !(enX ? toca(x + ax * nar, z + Math.sign(er) * 0.1, R + 0.03) : toca(x + Math.sign(er) * 0.1, z + az * nar, R + 0.03)) ? 0.35 : 0, 1);
    }
    // si en medio segundo no se avanzó nada, el paso está cerrado: se detiene en vez de temblar
    if (!l || vuelta) { refT = 0; tope = false; refX = x; refZ = z; } else if (Math.hypot(x - refX, z - refZ) > 0.15) { refT = 0; refX = x; refZ = z; tope = false; } else if ((refT += dt) > 0.5) tope = true; if (tope) { fr = 0; dl = 0; j.vel = 0; }
    if (vuelta) fr = Math.min(fr, o.monta ? 0.45 : 0.55);
    j.vel += (o.vel * l * fr - j.vel) * Math.min(1, dt * 7); if (j.vel < 0.02) j.vel = 0;
    const x0 = x, z0 = z; x += ax * j.vel * dt + (enX ? 0 : dl); z += az * j.vel * dt + (enX ? dl : 0);
    // giro: rápido y sobre el plato; si detrás no hay lugar, primero se jala la máquina
    const th = q === null ? j.dir : q * Q; let d = uno(th - j.dir); const a0 = j.dir;
    if (vuelta) {
      const lugar = cabe(x - ax * ad, z - az * ad, 0.16); if (!giro && (lugar || espera > 1.8)) { giro = Math.sign(d) || 1; if (Math.abs(d) > 2.6) { const m = s => cabe(x - Math.sin(j.dir + s * Q) * ad, z - Math.cos(j.dir + s * Q) * ad, 0.16); if (!m(giro) && m(-giro)) giro = -giro; } } espera += dt;
      if (giro) { if (Math.abs(d) > 2.4 && Math.sign(d) !== giro) d += giro * 2 * PI; const v = o.monta ? 4.4 : 5.4; j.dir += MV.clamp(d * 11, -v, v) * dt; if (Math.abs(uno(th - j.dir)) < 0.06) vuelta = false; }
    } else if (l) j.dir += d * Math.min(1, dt * 7);
    // la máquina no atraviesa nada
    _k.x = x + Math.sin(j.dir) * nar; _k.z = z + Math.cos(j.dir) * nar; const kx = _k.x, kz = _k.z; o.choque(_k, R); x += _k.x - kx; z += _k.z - kz;
    if (Math.abs(dl) > 0.002) { const h = enX ? z - z0 : x - x0; trabado = Math.abs(h) < Math.abs(dl) * 0.3 ? trabado + dt : 0; } else if (!l) trabado = 0;
    // la persona va detrás y se abre un poco para librar troncos y arbustos
    j.x = x - Math.sin(j.dir) * ad; j.z = z - Math.cos(j.dir) * ad;
    if (!vuelta) { _p.x = j.x; _p.z = j.z; o.choque(_p, 0.24); if (Math.hypot(_p.x - j.x, _p.z - j.z) > 0.004) { const n = Math.atan2(x - _p.x, z - _p.z), dv = uno(n - th), D = Math.hypot(x - _p.x, z - _p.z); if (Math.abs(dv) < 1.25 && D > ad * 0.45) { j.dir += uno(n - j.dir) * Math.min(1, dt * 14); j.x = x - Math.sin(j.dir) * ad; j.z = z - Math.cos(j.dir) * ad; } else { const f = Math.min(1, dt * 8); j.x += (_p.x - j.x) * f; j.z += (_p.z - j.z) * f; } } }
    j.vg = MV.clamp(uno(j.dir - a0) / dt, -2, 2); j.rumbo = th; j.atras = ax * Math.sin(j.dir) + az * Math.cos(j.dir) < -0.3; const b = Math.min(1, dt * 6); vx += ((x - x0) / dt - vx) * b; vz += ((z - z0) / dt - vz) * b; return C.real = Math.hypot(vx, vz); // velocidad promedio del plato
  };
})();
