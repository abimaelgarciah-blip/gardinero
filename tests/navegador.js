/* Bot que juega los jardines de una zona con las herramientas mínimas que piden.
   Uso: node tests/navegador.js <zona 0-5>   (requiere Playwright con Chromium) */
const { chromium } = require('playwright'), path = require('path');
const zona = +(process.argv[2] || 0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } }), err = [];
  p.on('pageerror', e => err.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => window.MV && document.querySelector('#portada') && !document.querySelector('#portada').hidden);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; MV.empezar(true); });
  let mal = 0;
  for (let n = 0; n < 4; n++) {
    const r = await p.evaluate(([z, n]) => {
      const t = MV.trabajo(z, n); Object.keys(MV.p.herr).forEach(h => MV.p.herr[h] = t.req[h] || Math.max(1, z)); MV.p.equipo.botas = MV.p.equipo.mochila = Math.max(1, z); MV.p.ajustes.auto = true;
      MV.irTrabajo(z, n); const g = MV.mundo, J = MV.j, dt = 1 / 30; let s = 0, saltos = 0; const orden = MV.HERR.filter(h => g.tot[h.tarea]);
      for (const h of orden) {
        MV.equipar(h.id); let quieto = 0, obj = null; const lim = s + 600;
        while (g.hecho[h.tarea] < g.tot[h.tarea] && s < lim) {
          if (!obj || Math.random() < 0.05) { const l = g.faltantes(h.id); if (!l.length) { MV.paso(dt); s += dt; continue; } l.sort((a, b) => Math.hypot(a[0] - J.x, a[2] - J.z) - Math.hypot(b[0] - J.x, b[2] - J.z)); obj = l[0]; }
          const dx = obj[0] - J.x, dz = obj[2] - J.z, d = Math.hypot(dx, dz), x0 = J.x, z0 = J.z; J.dir = Math.atan2(dx, dz); const v = d > (h.modo === 'golpe' ? 1.0 : 0.2) ? Math.min(d, MV.EQUIPO.botas.val[MV.p.equipo.botas - 1] * (h.id === 'podadora' ? MV.VEL_PODA[MV.p.herr.podadora - 1] : 1) * dt) : 0;
          J.x += Math.sin(J.dir) * v; J.z += Math.cos(J.dir) * v; const a = g.hecho[h.tarea], hp = J.obj && J.obj.hp; MV.paso(dt); s += dt;
          if (g.hecho[h.tarea] !== a) { obj = null; quieto = 0; } else if (Math.hypot(J.x - x0, J.z - z0) < v * 0.3 + 0.001 && !(J.obj && J.obj.hp !== hp) && !(h.modo === 'golpe' && J.obj)) { quieto += dt; if (quieto > 0.7) { quieto = 0; saltos++; const q = Math.random() * 6.28; J.x = obj[0] + Math.cos(q) * 1.4; J.z = obj[2] + Math.sin(q) * 1.4; } } else quieto = 0;
        }
      }
      const av = g.avance(), falta = Object.keys(g.tot).filter(k => g.hecho[k] !== g.tot[k]).map(k => k + ' ' + g.hecho[k] + '/' + g.tot[k]), usos = Object.keys(g.tot).filter(k => g.tot[k]).length, m0 = MV.p.monedas, bolsa = MV.job.bolsa;
      const c = MV.p.curso; const cod = JSON.stringify(g.guardar()).length; MV.terminar(); const gan = MV.p.monedas - m0;
      return { id: t.id, av, min: +(s / 60).toFixed(1), saltos, falta, tot: g.tot, pedidas: t.tareas.length, usos, pago: t.pago, gan, clima: g.clima, cod, sem: Object.keys(MV.p.album).length };
    }, [zona, n]);
    const ok = r.av >= 0.999 && r.usos === r.pedidas; if (!ok) mal++;
    console.log((ok ? 'ok   ' : 'FALLA') + ' ' + JSON.stringify(r));
    await p.waitForTimeout(1500);
  }
  if (err.length) { mal++; console.log('ERRORES', [...new Set(err)].slice(0, 5)); }
  await b.close(); process.exit(mal ? 1 : 0);
})();
