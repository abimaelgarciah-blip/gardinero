/* Bot que juega un mundo completo (9 jardines y un encargo rápido) con las herramientas mínimas que pide.
   Camina con el teclado, así que la podadora gira y corta como en una partida real. Uno de cada tres jardines usa la poda detallada
   con el puntero; los demás, la poda de un clic. A media partida guarda y vuelve a cargar cada jardín.
   Uso: node tests/navegador.js <mundo 0-5> [desde] [hasta]   (requiere Playwright con Chromium) */
const { chromium } = require('playwright'), path = require('path');
const zona = +(process.argv[2] || 0), desde = +(process.argv[3] || 0), hasta = +(process.argv[4] || 9);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } }), err = [];
  p.on('pageerror', e => err.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.evaluate(() => { MV.sinFoto = true; });
  await p.waitForFunction(() => document.querySelector('#cargando').hidden, null, { polling: 200, timeout: 120000 });
  await p.evaluate(() => { MV.fijo = [0, 0.2]; MV.empezar(true); });
  let mal = 0;
  for (let n = desde; n <= hasta; n++) {
    const r = await p.evaluate(([z, n]) => {
      const rapido = n === 9; for (let i = 0; i < 6; i++) if (i < z) { MV.p.licencias[i + 1] = 1; for (let k = 0; k < 9; k++) MV.p.hechos[i + '-' + k] = MV.p.hechos[i + '-' + k] || 1; }
      if (rapido) { MV.p.nEnc = 40 + z; MV.p.encargos = [{ z, s: 40 + z }]; } const t = rapido ? MV.encargo(z, 40 + z) : MV.trabajo(z, n);
      Object.keys(MV.p.herr).forEach(h => MV.p.herr[h] = t.req[h] || Math.max(1, z)); MV.p.equipo.botas = MV.p.equipo.mochila = Math.max(1, z); MV.p.ajustes.auto = true; MV.p.ajustes.detalle = n % 3 === 1; const cv = document.querySelector('#lienzo'), tecla = (c, v) => dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { code: c })), pun = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'mouse', clientX: x, clientY: y, button: 0, bubbles: true })); let tP = 0, nP = 0;
      MV.irTrabajo(t.id); let g = MV.mundo; const J = MV.j, dt = 1 / 30, m00 = MV.p.monedas; let tPasto = 0, s = 0, saltos = 0, cerradas = 0, carga = true, cod = 0; const orden = g.fases.flatMap(f => f.t).map(k => MV.herr[MV.TAREAS[k].h]), nf = g.fases.length;
      for (let q = 0; q < orden.length; q++) {
        const h = orden[q]; if (!g.abierta(h.tarea)) cerradas++; if (q === Math.floor(orden.length / 2)) { const c = JSON.parse(JSON.stringify(g.guardar())), a = JSON.stringify(g.hecho); cod = JSON.stringify(c).length; MV.irTrabajo(t.id, c); g = MV.mundo; carga = JSON.stringify(g.hecho) === a; }
        MV.equipar(h.id); let quieto = 0, obj = null, anda = false, terco = 0; const lim = s + 900, nv = MV.p.herr[h.id], poda = h.id === 'podadora', monta = poda && nv > 4, s0 = s;
        while (g.hecho[h.tarea] < g.tot[h.tarea] && s < lim) {
          const R = h.modo === 'suelo' && !poda ? MV.alcance(h.id, nv) : 0, ad = poda ? monta ? 0.9 : 1.62 : R ? h.id === 'regadera' || h.id === 'rastrillo' && nv > 3 ? 1.2 + R * 0.55 : 0.9 + R * 0.35 : 0, mx = J.x + Math.sin(J.dir) * ad, mz = J.z + Math.cos(J.dir) * ad;
          if (!obj || Math.random() < 0.05) { const l = g.faltantes(h.id); if (!l.length) { MV.paso(dt); s += dt; continue; } const c = a => { let q = Math.atan2(a[0] - mx, a[2] - mz) - J.dir; q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); return Math.hypot(a[0] - mx, a[2] - mz) + (poda ? q * 0.5 : 0); }; obj = l.reduce((a, b) => c(b) < c(a) ? b : a); }
          const dx = obj[0] - mx, dz = obj[2] - mz, d = Math.hypot(dx, dz), x0 = J.x, z0 = J.z, ir = d > (h.modo === 'golpe' ? 1.0 : 0.15); MV.camara.yaw = Math.atan2(dx, dz) - Math.PI; if (ir !== anda) { tecla('KeyW', ir); anda = ir; } if (!ir && !R) J.dir = Math.atan2(dx, dz);
          const a = g.hecho[h.tarea], hp = J.obj && J.obj.hp; MV.paso(dt); s += dt;
          if (h.id === 'tijeras' && MV.p.ajustes.detalle && J.obj && g.hecho[h.tarea] === a) { // poda detallada: persigue lo que sobresale y gira cuando ya no hay
            J.vel = 0; tecla('KeyW', false); anda = false; for (let k = 0; k < 6; k++) MV.paso(dt); MV.interactuar(); if (!MV.Poda.activa) throw new Error('no abre la poda detallada'); const t0 = s; let vx = innerWidth / 2, vy = innerHeight / 2, ba = false; for (let k = 0; k < 40; k++) MV.paso(dt); nP++;
            while (MV.Poda.activa && s < t0 + 120) { const f = MV.Poda.estado().fase !== 'fin' && MV.Poda.falta(vx, vy); if (!f) { if (ba) { pun('pointerup', vx, vy); ba = false; } MV.Poda.girar(0.9); for (let k = 0; k < 12 && MV.Poda.activa; k++) { MV.paso(dt); s += dt; } continue; } if (!ba) { vx = f[0]; vy = f[1]; pun('pointerdown', vx, vy); ba = true; } else { const l = Math.hypot(f[0] - vx, f[1] - vy), v = Math.min(1, 10 / (l || 1)); vx += (f[0] - vx) * v; vy += (f[1] - vy) * v; pun('pointermove', vx, vy); } MV.paso(dt); s += dt; }
            if (ba) pun('pointerup', vx, vy); if (MV.Poda.activa) throw new Error('la poda detallada no termina'); tP += s - t0; for (let k = 0; k < 30; k++) MV.paso(dt); obj = null; continue;
          }
          if (g.hecho[h.tarea] !== a || J.obj && J.obj.hp !== hp) terco = 0; else terco += dt; if (terco > 7) { terco = 0; quieto = 2; } // rodea lo que estorba
          if (g.hecho[h.tarea] !== a) { obj = null; quieto = 0; } else if (quieto > 1.5 || Math.hypot(J.x - x0, J.z - z0) < 0.006 && !(J.obj && J.obj.hp !== hp) && !(h.modo === 'golpe' && J.obj)) { quieto += dt; if (quieto > 1) { quieto = 0; saltos++; const q = Math.random() * 6.28; J.dir = q + Math.PI; J.x = obj[0] + Math.sin(q) * (ad + 0.6); J.z = obj[2] + Math.cos(q) * (ad + 0.6); } } else quieto = Math.max(0, quieto - dt * 0.3);
        }
        tecla('KeyW', false); if (poda) tPasto = +((s - s0) / 60).toFixed(1);
      }
      const av = g.avance(), falta = Object.keys(g.tot).filter(k => g.hecho[k] !== g.tot[k]).map(k => k + ' ' + g.hecho[k] + '/' + g.tot[k]), usos = Object.keys(g.tot).filter(k => g.tot[k]).length, fases = MV.job.fases, bonos = Math.round(fases / (t.pago * MV.BONO_FASE * MV.multPago(MV.p)) * 10) / 10; MV.terminar();
      return { id: t.id, av, min: +(s / 60).toFixed(1), pasto: tPasto, arbusto: nP ? Math.round(tP / nP) : undefined, saltos, falta, nf, bonos, cerradas, carga, usos, pedidas: t.tareas.length, pago: t.pago, gan: MV.p.monedas - m00, clima: g.clima, cod, hecho: rapido ? !MV.p.encargos.some(e => e.s === t.s) && MV.p.encargos.length === 3 : MV.p.hechos[t.id] === 3 };
    }, [zona, n]);
    const ok = r.av >= 0.999 && r.usos === r.pedidas && r.carga && !r.cerradas && Math.abs(r.bonos - r.nf) < 0.35 && r.hecho; if (!ok) mal++;
    console.log((ok ? 'ok   ' : 'FALLA') + ' ' + JSON.stringify(r));
  }
  if (err.length) { mal++; console.log('ERRORES', [...new Set(err)].slice(0, 5)); }
  await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.log(e.message); process.exit(1); });
