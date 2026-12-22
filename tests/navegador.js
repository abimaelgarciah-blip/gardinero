/* Bot que juega un mundo completo (9 jardines y un encargo rápido) con las herramientas mínimas que pide.
   A media partida guarda y vuelve a cargar cada jardín.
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
      Object.keys(MV.p.herr).forEach(h => MV.p.herr[h] = t.req[h] || Math.max(1, z)); MV.p.equipo.botas = MV.p.equipo.mochila = Math.max(1, z); MV.p.ajustes.auto = true;
      MV.irTrabajo(t.id); let g = MV.mundo; const J = MV.j, dt = 1 / 30, m00 = MV.p.monedas; let s = 0, saltos = 0, cerradas = 0, carga = true, cod = 0; const orden = g.fases.flatMap(f => f.t).map(k => MV.herr[MV.TAREAS[k].h]), nf = g.fases.length;
      for (let q = 0; q < orden.length; q++) {
        const h = orden[q]; if (!g.abierta(h.tarea)) cerradas++; if (q === Math.floor(orden.length / 2)) { const c = JSON.parse(JSON.stringify(g.guardar())), a = JSON.stringify(g.hecho); cod = JSON.stringify(c).length; MV.irTrabajo(t.id, c); g = MV.mundo; carga = JSON.stringify(g.hecho) === a; }
        MV.equipar(h.id); let quieto = 0, obj = null; const lim = s + 600;
        while (g.hecho[h.tarea] < g.tot[h.tarea] && s < lim) {
          if (!obj || Math.random() < 0.05) { const l = g.faltantes(h.id); if (!l.length) { MV.paso(dt); s += dt; continue; } l.sort((a, b) => Math.hypot(a[0] - J.x, a[2] - J.z) - Math.hypot(b[0] - J.x, b[2] - J.z)); obj = l[0]; }
          const dx = obj[0] - J.x, dz = obj[2] - J.z, d = Math.hypot(dx, dz), x0 = J.x, z0 = J.z; J.dir = Math.atan2(dx, dz); const v = d > (h.modo === 'golpe' ? 1.0 : 0.2) ? Math.min(d, MV.EQUIPO.botas.val[MV.p.equipo.botas - 1] * (h.id === 'podadora' ? MV.VEL_PODA[MV.p.herr.podadora - 1] : 1) * dt) : 0;
          J.x += Math.sin(J.dir) * v; J.z += Math.cos(J.dir) * v; const a = g.hecho[h.tarea], hp = J.obj && J.obj.hp; MV.paso(dt); s += dt;
          if (g.hecho[h.tarea] !== a) { obj = null; quieto = 0; } else if (Math.hypot(J.x - x0, J.z - z0) < v * 0.3 + 0.001 && !(J.obj && J.obj.hp !== hp) && !(h.modo === 'golpe' && J.obj)) { quieto += dt; if (quieto > 0.7) { quieto = 0; saltos++; const q = Math.random() * 6.28; J.x = obj[0] + Math.cos(q) * 1.4; J.z = obj[2] + Math.sin(q) * 1.4; } } else quieto = 0;
        }
      }
      const av = g.avance(), falta = Object.keys(g.tot).filter(k => g.hecho[k] !== g.tot[k]).map(k => k + ' ' + g.hecho[k] + '/' + g.tot[k]), usos = Object.keys(g.tot).filter(k => g.tot[k]).length, fases = MV.job.fases, bonos = Math.round(fases / (t.pago * MV.BONO_FASE * MV.multPago(MV.p)) * 10) / 10; MV.terminar();
      return { id: t.id, av, min: +(s / 60).toFixed(1), saltos, falta, nf, bonos, cerradas, carga, usos, pedidas: t.tareas.length, pago: t.pago, gan: MV.p.monedas - m00, clima: g.clima, cod, hecho: rapido ? !MV.p.encargos.some(e => e.s === t.s) && MV.p.encargos.length === 3 : MV.p.hechos[t.id] === 3 };
    }, [zona, n]);
    const ok = r.av >= 0.999 && r.usos === r.pedidas && r.carga && !r.cerradas && Math.abs(r.bonos - r.nf) < 0.35 && r.hecho; if (!ok) mal++;
    console.log((ok ? 'ok   ' : 'FALLA') + ' ' + JSON.stringify(r));
  }
  if (err.length) { mal++; console.log('ERRORES', [...new Set(err)].slice(0, 5)); }
  await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.log(e.message); process.exit(1); });
