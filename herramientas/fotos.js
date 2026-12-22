/* Genera las 18 imágenes de episodio (img/m#e#.webp) con los gráficos del propio juego.
   Uso: node herramientas/fotos.js [mundos, p. ej. 0,1,2]   (requiere Playwright con Chromium) */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), raiz = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 600 } });
  p.on('pageerror', e => { console.log(e.message); process.exitCode = 1; }); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await p.goto('file://' + raiz + '/index.html'); await p.evaluate(() => { MV.sinFoto = true; }); await p.waitForFunction(() => document.querySelector('#cargando').hidden, null, { polling: 200, timeout: 120000 }); await p.evaluate(() => { MV.fijo = [2, 1]; MV.empezar(true); MV.ajustarCalidad(); });
  for (const z of (process.argv[2] || '0,1,2,3,4,5').split(',').map(Number)) for (let e = 0; e < 3; e++) {
    const d = await p.evaluate(([z, e]) => {
      const t = MV.trabajo(z, e * 3); MV.audio.fx = MV.part.emite = MV.faseLista = MV.tareaLista = () => {}; MV.irTrabajo(t.id); const g = MV.mundo, G = MV.G; g.abierta = () => true; g.soltar = () => {}; MV.j.x = 0; MV.j.z = 60;
      for (let x = -g.W / 2; x < g.W / 2; x += 0.5) for (let q = -g.H / 2; q < g.H / 2; q += 0.4) { ['rastrillo', 'semillas', 'regadera'].forEach(h => g.suelo(h, x, q, 0.5, 0, 1)); g.suelo('podadora', x, q, 0.5, 0, Math.floor((x + 40) / 1.3) % 2 ? 1 : -1); }
      g.objs.forEach(o => { if (o.k === 'flor') { if (o.est === 0) { o.est = 1; } if (o.est === 1) g.florece(o); } else g.golpe(o, 1e9); }); for (let i = 0; i < 160; i++) g.actualizar(0.05);
      const c = e === 1 ? 'tarde' : 'sol'; MV.ponerClima(c); const cam = new THREE.PerspectiveCamera(40, 1.6, 0.1, 900), s = [1, -1, 0.6][e], f = [0.62, 0.5, 0.75][e]; cam.position.set(g.gx + s * g.W * 0.34, [3.4, 2.3, 5][e], g.H / 2 * f + 3); cam.lookAt(g.gx - s * 1.2, 1.3, -g.H * 0.2); cam.updateMatrixWorld(); MV.ocultarJugador(); g.copas.forEach(t => { const c = cam.position, bx = g.gx * 0.6 - c.x, bz = -g.H * 0.25 - c.z, u = MV.clamp(((t.position.x - c.x) * bx + (t.position.z - c.z) * bz) / (bx * bx + bz * bz), 0, 1), q = Math.hypot(c.x + bx * u - t.position.x, c.z + bz * u - t.position.z); if (u < 0.85 && q < t.userData.R * 1.25 + 1.2) t.visible = false; }); G.sombra(0, 0, 24); g.ces.sube1(); g.ces.pasto.ver(cam); document.querySelector('#hud').hidden = true; G.pintar(cam);
      const v = document.createElement('canvas'); v.width = 640; v.height = 400; const x = v.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(G.ren.domElement, 0, 0, 640, 400); return v.toDataURL('image/webp', 0.82);
    }, [z, e]); fs.writeFileSync(raiz + '/img/m' + (z + 1) + 'e' + (e + 1) + '.webp', Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})().catch(e => { console.log(e.message); process.exit(1); });
