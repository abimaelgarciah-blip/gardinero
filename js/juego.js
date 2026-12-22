/* Mano Verde · motor: escena, cámara, controles, jugador, mascota y flujo de la partida. */
(function () {
  'use strict';
  const T = THREE, M = MV.M, PI = Math.PI, CLAVE = 'manoverde.partida.v1';
  const $ = s => document.querySelector(s), calmado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const j = MV.j = { x: 0, z: 0, y: 0, vy: 0, dir: 0, vel: 0, paso: 0, herr: 'podadora', sw: 0, enf: 0, obj: null };
  MV.mundo = null; MV.job = null; MV.p = null; MV.tactil = matchMedia('(pointer: coarse)').matches;
  let ren, esc, cam, sol, hemi, cielo, nubes, estrellas, lluvia, anillo, marcas, jug, cuerpo, mHerr, mMoch, pet, reloj, corriendo = false, pausado = false, orbita = null, rastreo = 0, ultG = 0;
  const camara = { yaw: 0, pitch: 0.62, d: 10.5, dA: 10.5 };

  // ------------------------------------------------------------ partida
  MV.guardar = function () {
    if (!MV.p) return; if (MV.job && MV.mundo && MV.mundo.esJardin && !MV.job.cobrado) MV.p.curso = Object.assign(MV.mundo.guardar(), { esp: MV.job.esp }); else MV.p.curso = null;
    try { localStorage.setItem(CLAVE, JSON.stringify(MV.p)); return true; } catch (e) { return false; }
  };
  MV.cargar = function () { try { return MV.migrar(JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { return null; } };
  MV.codigo = () => { MV.guardar(); return btoa(unescape(encodeURIComponent(JSON.stringify(MV.p)))); };
  MV.importar = function (c) { try { const d = MV.migrar(JSON.parse(decodeURIComponent(escape(atob(c.trim()))))); if (!d) return false; MV.p = d; MV.job = null; localStorage.setItem(CLAVE, JSON.stringify(d)); vestir(); MV.irVivero(); return true; } catch (e) { return false; } };
  MV.borrar = function () { MV.p = MV.nuevaPartida(); MV.job = null; asegurarMisiones(); vestir(); MV.irTrabajo(0, 0); };

  MV.cobrar = function (n) { MV.p.monedas += n; MV.p.total += n; MV.ui.hud(); };
  MV.gastar = function (n) { if (MV.p.monedas < n) { MV.audio.fx('no'); return false; } MV.p.monedas -= n; MV.ui.hud(); return true; };
  MV.contar = function (k, n) { const s = MV.p.stats; s[k] = (s[k] || 0) + n; MV.p.misiones.forEach(m => { if (m.k === k && m.v < m.n) { m.v = Math.min(m.n, m.v + n); if (m.v === m.n) { MV.ui.aviso('Misión cumplida: cobra tu premio en Misiones', '#2f9e58'); MV.audio.fx('listo'); } } }); };
  MV.zonaMax = () => { let z = 0; while (z < 5 && MV.zonaAbierta(z + 1, MV.p.hechos)) z++; return z; };
  function asegurarMisiones() { const p = MV.p; while (p.misiones.length < 3) { const l = MV.MISIONES.filter(m => !p.misiones.some(q => q.k === m.k)), m = l[Math.floor(Math.random() * l.length)], d = Math.floor(Math.random() * 3); p.misiones.push({ k: m.k, d, n: m.n[d], v: 0 }); } }
  MV.cobrarMision = function (i) { const m = MV.p.misiones[i]; if (!m || m.v < m.n) return; const v = MV.premioMision(m.d, MV.zonaMax()); MV.p.misiones.splice(i, 1); asegurarMisiones(); MV.cobrar(v); MV.audio.fx('moneda'); MV.ui.aviso('+$' + MV.dinero(v) + ' por tu misión', '#2f9e58'); MV.guardar(); };
  MV.sucursalSuerte = () => MV.p.sucursales * 0.5;
  MV.darXp = function (n) { const p = MV.p, s = []; p.xp += n; while (p.xp >= MV.xpPara(p.nivel)) { p.xp -= MV.xpPara(p.nivel); p.nivel++; const v = Math.round(60 * Math.pow(1.35, p.nivel)); p.monedas += v; p.total += v; s.push([p.nivel, v]); } return s; };

  MV.ganarSemilla = function (e, camino) {
    const p = MV.p, nueva = !p.album[e.id]; p.semillas[e.id] = (p.semillas[e.id] || 0) + 1; if (nueva) p.album[e.id] = { m: [] };
    MV.audio.fx('raro'); if (camino) { MV.contar('semilla', 1); MV.part.emite(j.x, 1.6, j.z, MV.RAREZA[e.r].c, 16, 3.4); }
    MV.ui.hallazgo(e, nueva); MV.guardar();
  };
  MV.hallarGnomo = function (m) { const v = Math.round(MV.BONO_GNOMO(m.z) * MV.multPago(MV.p) * (MV.p.gnomos[m.trab.id] ? 0.2 : 1)); MV.p.gnomos[m.trab.id] = 1; MV.job.gnomo = v; MV.cobrar(v); MV.audio.fx('raro'); MV.part.emite(m.gnomo.x, 1, m.gnomo.z, '#ffd23f', 18, 3.5); MV.ui.aviso('¡Encontraste el gnomo escondido! +$' + MV.dinero(v), '#c8452f'); };
  MV.capacidad = () => MV.EQUIPO.mochila.val[MV.p.equipo.mochila - 1];
  MV.desecho = function (n) { const J = MV.job, c = MV.capacidad(); if (!J) return; if (J.bolsa >= c) { if (!J.lleno) { J.lleno = true; MV.ui.aviso('Mochila llena. Descárgala en tu camioneta para ganar más.'); } return; } J.bolsa = Math.min(c, J.bolsa + n); };
  MV.descargar = function (callado) { const J = MV.job; if (!J || J.bolsa < 1) { if (!callado) MV.ui.aviso('Tu mochila está vacía'); return 0; } const n = Math.floor(J.bolsa), v = Math.round(n * MV.VALOR_DESECHO(J.trab.z) * MV.multPago(MV.p)), c = Math.max(1, Math.floor(n / 12)); J.bolsa = 0; J.lleno = false; J.ganado += v; MV.p.composta += c; MV.contar('desecho', n); MV.cobrar(v); if (!callado) { MV.audio.fx('moneda'); MV.ui.flotante('+$' + MV.dinero(v), j.x, 2.8, j.z); MV.ui.aviso('Descargaste ' + n + ' de desechos: +$' + MV.dinero(v) + ' y ' + c + ' de composta', '#2f9e58'); MV.guardar(); } return v; };
  MV.tareaLista = function (t) { MV.audio.fx('listo'); MV.ui.aviso(MV.TAREAS[t].n + ': listo', '#2f9e58'); const g = MV.mundo; if (g.avance() >= 0.999) { MV.ui.hud(); setTimeout(() => { if (MV.job && !MV.job.cobrado) { MV.audio.fx('final'); confeti(); MV.ui.aviso('¡Jardín terminado! Habla con ' + g.trab.cliente + ' o toca Cobrar', '#d97706'); } }, 500); return; }
    if (MV.TAREAS[t].h === j.herr) { const s = MV.HERR.find(h => g.tot[h.tarea] > g.hecho[h.tarea] && !(h.tarea === 'riego' && g.hecho.siembra < g.tot.siembra)); if (s) setTimeout(() => { if (MV.mundo === g && j.herr === MV.TAREAS[t].h) equipar(s.id); }, 700); } };

  // ------------------------------------------------------------ escena
  function iniciarEscena() {
    const cv = $('#lienzo'); ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; esc = new T.Scene(); esc.fog = new T.Fog('#c9ecf7', 45, 125);
    cam = new T.PerspectiveCamera(50, 1, 0.1, 400); hemi = new T.HemisphereLight(); sol = new T.DirectionalLight(); sol.castShadow = true;
    const s = sol.shadow; s.mapSize.set(MV.tactil ? 1024 : 2048, MV.tactil ? 1024 : 2048); s.camera.left = s.camera.bottom = -24; s.camera.right = s.camera.top = 24; s.camera.far = 90; s.bias = -0.0006; s.normalBias = 0.05; esc.add(hemi, sol, sol.target);
    const g = new T.SphereGeometry(200, 16, 12); cielo = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); esc.add(cielo);
    const r = MV.rng(3); nubes = new T.Group(); const mn = new T.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.92 }); for (let i = 0; i < 9; i++) { const n = M.nube(r); n.material = mn; n.castShadow = n.receiveShadow = false; const a = i / 9 * PI * 2; n.position.set(Math.cos(a) * (80 + r() * 40), 38 + r() * 18, Math.sin(a) * (80 + r() * 40)); n.rotation.y = -a + PI / 2; nubes.add(n); } esc.add(nubes); nubes.material = mn;
    const ep = []; for (let i = 0; i < 420; i++) { const a = r() * 6.28, b = 0.12 + r() * 1.3; ep.push(Math.cos(a) * Math.cos(b) * 180, Math.sin(b) * 180, Math.sin(a) * Math.cos(b) * 180); } const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(ep, 3)); estrellas = new T.Points(eg, new T.PointsMaterial({ color: '#fff7d6', size: 1.5, fog: false })); esc.add(estrellas);
    const lp = []; for (let i = 0; i < 500; i++) { const x = (r() - 0.5) * 40, y = r() * 18, z = (r() - 0.5) * 40; lp.push(x, y, z, x + 0.05, y - 0.55, z); } const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lluvia = new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#dff2fb', transparent: true, opacity: 0.55 })); lluvia.frustumCulled = false; esc.add(lluvia);
    anillo = new T.Mesh(new T.RingGeometry(0.82, 1, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false })); anillo.visible = false; esc.add(anillo);
    marcas = new T.InstancedMesh(new T.ConeGeometry(0.2, 0.42, 4).rotateX(PI), new T.MeshBasicMaterial({ color: '#ffd21f', depthTest: false, transparent: true, opacity: 0.95 }), 120); marcas.count = 0; marcas.frustumCulled = false; marcas.renderOrder = 5; esc.add(marcas);
    iniciarParticulas(); jug = new T.Group(); esc.add(jug); ajustar(); addEventListener('resize', ajustar);
    if (window.ResizeObserver) { const ro = new ResizeObserver(ajustar); ro.observe($('#lienzo').parentElement); }
  }
  let calidad = 1;
  function ajustar() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const q = MV.p ? MV.p.ajustes.calidad : 'auto', k = q === 'baja' ? 0.6 : q === 'alta' ? 1.25 : calidad; ren.setPixelRatio(Math.min(devicePixelRatio || 1, MV.tactil ? 1.6 : 1.8) * Math.min(1.1, k)); ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 50; cam.updateProjectionMatrix(); ren.shadowMap.enabled = q !== 'baja' && k > 0.6; sol.castShadow = ren.shadowMap.enabled; }
  MV.ajustarCalidad = () => { calidad = 1; ajustar(); };

  MV.ponerClima = function (c) {
    const A = MV.AMBIENTE[c], g = cielo.geometry, p = g.attributes.position, k = g.attributes.color, a = new T.Color(A.cielo[0]), b = new T.Color(A.cielo[1]), t = new T.Color();
    for (let i = 0; i < p.count; i++) { t.copy(b).lerp(a, MV.clamp((p.getY(i) / 200) * 1.7, 0, 1)); k.setXYZ(i, t.r, t.g, t.b); } k.needsUpdate = true;
    esc.fog.color.set(A.cielo[1]); sol.color.set(A.sol); sol.intensity = A.i; hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); hemi.intensity = A.hemi[2]; sol.userData = A.pos; estrellas.visible = c === 'noche'; lluvia.visible = c === 'lluvia'; nubes.material.color.set(c === 'noche' ? '#5a66a8' : c === 'tarde' ? '#ffe3c9' : c === 'lluvia' ? '#aebfc9' : '#ffffff'); MV.clima = c;
  };

  // ---- partículas: un solo InstancedMesh reciclado
  const NP = 420, par = []; let mPar, iP = 0;
  function iniciarParticulas() { mPar = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.05, 0.12), new T.MeshLambertMaterial(), NP); mPar.frustumCulled = false; const c = new T.Color('#ffffff'); for (let i = 0; i < NP; i++) { par.push({ v: 0 }); mPar.setColorAt(i, c); mPar.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); } esc.add(mPar); }
  const _co = new T.Color(), _ma = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  MV.part = { emite(x, y, z, c, n, f, dir) { for (let i = 0; i < n; i++) { iP = (iP + 1) % NP; const p = par[iP], a = Math.random() * 6.28, q = Math.random() * f; p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * q * 0.6 + (dir ? dir[0] : 0); p.vy = f * (dir ? 0.3 : 0.7 + Math.random() * 0.6); p.vz = Math.sin(a) * q * 0.6 + (dir ? dir[1] : 0); p.v = p.v0 = 0.55 + Math.random() * 0.5; p.g = Math.random() * 6; mPar.setColorAt(iP, _co.set(c)); } mPar.instanceColor.needsUpdate = true; } };
  function particulas(dt) { let vivo = false; for (let i = 0; i < NP; i++) { const p = par[i]; if (p.v <= 0) continue; vivo = true; p.v -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; p.g += dt * 6; const s = Math.max(0, Math.min(1, p.v / p.v0 * 1.6)); _ma.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.g, p.g * 0.7, 0)), _s.set(s, s, s)); mPar.setMatrixAt(i, _ma); } if (vivo) mPar.instanceMatrix.needsUpdate = true; }
  function confeti() { const C = ['#ff5a7a', '#ffd23f', '#3fb0e0', '#7ccf5b', '#c79bf0']; for (let k = 0; k < (calmado ? 1 : 5); k++) setTimeout(() => C.forEach(c => MV.part.emite(j.x + (Math.random() - 0.5) * 5, 3, j.z + (Math.random() - 0.5) * 5, c, 8, 5)), k * 220); }

  // ------------------------------------------------------------ jugador
  function vestir() { if (cuerpo) { jug.remove(cuerpo); M.liberar(cuerpo); } const p = MV.p; cuerpo = M.persona({ piel: 0, overol: MV.OVEROLES.find(o => o.id === p.overol).c, camisa: '#f6f1e4', gorro: p.gorro, pelo: '#5b3a22', guantes: '#e0b43c', botas: ['#e8e2d4', '#3f8f5a', '#7a5233', '#3a4248', '#b5563c', '#f5b521'][p.equipo.botas - 1] }); mMoch = M.mochila(p.equipo.mochila); mMoch.scale.setScalar(0.72); mMoch.position.set(0, 0.8, -0.4); mMoch.rotation.y = PI; cuerpo.add(mMoch); jug.add(cuerpo); ponerHerr(); ponerMascota(); }
  MV.vestir = vestir;
  function ponerHerr() {
    if (mHerr) { jug.remove(mHerr); M.liberar(mHerr); mHerr = null; } if (!MV.mundo || !MV.mundo.esJardin) { j.pose = null; mMoch && (mMoch.visible = true); return; }
    const n = MV.p.herr[j.herr]; j.pose = M.POSE[j.herr][n - 1]; mHerr = M.herramienta(j.herr, n); jug.add(mHerr); mMoch.visible = !(n > 4 && ['rastrillo', 'semillas', 'regadera'].includes(j.herr));
  }
  function equipar(id) { if (!MV.mundo || !MV.mundo.esJardin || !MV.herr[id] || !MV.mundo.tot[MV.herr[id].tarea]) return; j.herr = id; j.obj = null; ponerHerr(); MV.audio.fx('clic'); MV.ui.barra(); if (rastreo > 0) marcar(); }
  MV.equipar = equipar;
  function ponerMascota() { if (pet) { esc.remove(pet.m); M.liberar(pet.m); pet = null; } const id = MV.p.mascota; if (!id) return; const d = MV.MASCOTAS.find(m => m.id === id), m = M.mascota(id); m.scale.setScalar(1.15); pet = { m, d, x: j.x - 1.5, z: j.z + 1, t: 0, obj: null, dir: 0 }; m.position.set(pet.x, 0, pet.z); esc.add(m); }
  MV.ponerMascota = ponerMascota;

  function choque(o, R) { const m = MV.mundo; for (const q of m.rects) { const cx = MV.clamp(o.x, q[0], q[2]), cz = MV.clamp(o.z, q[1], q[3]), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d < R) { if (d > 0.0001) { o.x = cx + dx / d * R; o.z = cz + dz / d * R; } else { const l = [o.x - q[0], q[2] - o.x, o.z - q[1], q[3] - o.z], i = l.indexOf(Math.min(...l)); if (i === 0) o.x = q[0] - R; if (i === 1) o.x = q[2] + R; if (i === 2) o.z = q[1] - R; if (i === 3) o.z = q[3] + R; } } } for (const c of m.circ) { const dx = o.x - c[0], dz = o.z - c[1], d = Math.hypot(dx, dz), r = c[2] + R; if (d < r && d > 0.0001) { o.x = c[0] + dx / d * r; o.z = c[1] + dz / d * r; } } const L = m.lim; o.x = MV.clamp(o.x, L.x0, L.x1); o.z = MV.clamp(o.z, L.z0, L.z1); }

  // ------------------------------------------------------------ controles
  const tec = {}, pal = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, ded = {}; let usar = false, usarTac = false, pellizco = 0;
  MV.ent = { tec, pal };
  function controles() {
    const cv = $('#lienzo');
    addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape') { if (MV.ui.abierto) MV.ui.cerrar(); else if (corriendo) MV.ui.abrir('ajustes'); return; }
      if (MV.ui.abierto || !corriendo) return; const k = e.code; tec[k] = true; MV.audio.iniciar();
      if (/^Digit[1-8]$/.test(k)) { const l = MV.ui.enBarra(); if (l[+k[5] - 1]) equipar(l[+k[5] - 1]); }
      if (k === 'KeyE' && !e.repeat) MV.interactuar(); if (k === 'KeyQ' && !e.repeat) MV.rastrear(); if (k === 'KeyM' && !e.repeat) MV.ui.abrir('mapa'); if (k === 'KeyT' && !e.repeat) MV.ui.abrir('tienda');
      if (k === 'Space') { saltar(); } if (/^Arrow|Space/.test(k)) e.preventDefault();
    });
    addEventListener('keyup', e => tec[e.code] = false); addEventListener('blur', () => { for (const k in tec) tec[k] = false; usar = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      MV.audio.iniciar(); if (!corriendo) return; document.activeElement && document.activeElement.blur && document.activeElement.blur(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      if (e.pointerType === 'touch') { MV.ui.modoTactil(true); if (pal.id === null && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.3) { pal.id = e.pointerId; pal.x = e.clientX; pal.y = e.clientY; pal.dx = pal.dy = 0; MV.ui.palanca(pal.x, pal.y, 0, 0); return; } ded[e.pointerId] = [e.clientX, e.clientY]; return; }
      MV.ui.modoTactil(false); ded[e.pointerId] = [e.clientX, e.clientY]; if (e.button === 0) usar = true;
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId === pal.id) { let dx = (e.clientX - pal.x) / 52, dy = (e.clientY - pal.y) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } pal.dx = dx; pal.dy = dy; MV.ui.palanca(pal.x, pal.y, dx, dy); return; }
      const d = ded[e.pointerId]; if (!d) return; const ids = Object.keys(ded), s = MV.p.ajustes.sens;
      if (ids.length > 1) { d[0] = e.clientX; d[1] = e.clientY; const a = ded[ids[0]], b = ded[ids[1]], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pellizco) camara.d = MV.clamp(camara.d * pellizco / q, 5, 20); pellizco = q; return; }
      camara.yaw -= (e.clientX - d[0]) * 0.0055 * s; camara.pitch = MV.clamp(camara.pitch + (e.clientY - d[1]) * 0.004 * s, 0.16, 1.3); d[0] = e.clientX; d[1] = e.clientY;
    });
    const fin = e => { if (e.pointerId === pal.id) { pal.id = null; pal.dx = pal.dy = 0; MV.ui.palanca(null); } delete ded[e.pointerId]; pellizco = 0; if (e.pointerType !== 'touch') usar = false; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { e.preventDefault(); camara.d = MV.clamp(camara.d * (1 + Math.sign(e.deltaY) * 0.09), 5, 20); }, { passive: false });
    const bu = $('#b-usar'); bu.addEventListener('pointerdown', e => { e.preventDefault(); MV.audio.iniciar(); usarTac = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => bu.addEventListener(n, () => usarTac = false)); bu.addEventListener('contextmenu', e => e.preventDefault());
    $('#b-saltar').addEventListener('pointerdown', e => { e.preventDefault(); saltar(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { MV.guardar(); MV.audio.pausa(); } else { MV.audio.sigue(); reloj = performance.now(); } }); addEventListener('pagehide', MV.guardar);
  }
  function saltar() { if (j.y <= 0.001 && j.pose !== 'monta') { j.vy = 6.4; j.y = 0.01; MV.audio.fx('paso'); } }
  MV.rastrear = () => { rastreo = 5; marcar(); MV.audio.fx('clic'); };
  function marcar() { if (!MV.mundo || !MV.mundo.esJardin) { marcas.count = 0; return; } MV._mk = MV.mundo.faltantes(j.herr); }
  MV.interactuar = function () { const z = MV.zona; if (!z) return; MV.audio.fx('clic'); if (z.id === 'camion') MV.descargar(); else if (z.id === 'cliente') { const m = MV.mundo; if (MV.estrellas(m.avance()) > 0) MV.ui.abrir('entregar'); else MV.ui.habla(m.trab.cliente, m.trab.frase); } else if (z.id === 'comprar') { const c = MV.costoParcela(MV.p.nParcelas); if (MV.gastar(c)) { MV.p.nParcelas++; MV.mundo.refrescar(); MV.audio.fx('compra'); MV.guardar(); } else MV.ui.aviso('Te faltan $' + MV.dinero(c - MV.p.monedas)); } else if (z.id === 'parcela') MV.ui.abrir('parcela', z.i); else MV.ui.abrir(z.id); };

  // ------------------------------------------------------------ cambio de mundo
  function ponerMundo(m) {
    if (MV.mundo) { esc.remove(MV.mundo.group); MV.mundo.destruir(); } MV.mundo = m; esc.add(m.group); j.x = m.inicio[0]; j.z = m.inicio[1]; j.y = 0; j.dir = PI; camara.yaw = 0; camara.pitch = 0.6; MV.zona = null; orbita = null; rastreo = 0; marcas.count = 0; MV._mk = null; MV.ponerClima(m.clima); if (pet) { pet.x = j.x - 1.4; pet.z = j.z + 0.6; pet.obj = null; } usar = usarTac = false; for (const k in tec) tec[k] = false;
  }
  MV.irVivero = function () { MV.job = null; MV.p.curso = null; ponerMundo(new MV.Vivero()); ponerHerr(); vestir(); MV.ui.mundo(); MV.guardar(); };
  MV.irTrabajo = function (z, jn, curso, especial) {
    const t = MV.trabajo(z, jn), reps = MV.p.stats['v' + t.id] || 0, sem = curso ? curso.sem : z * 1000 + jn * 37 + 11 + reps * 7919;
    if (!curso) MV.p.stats['v' + t.id] = reps + 1;
    MV.job = { trab: t, bolsa: 0, ganado: 0, rep: !!MV.p.hechos[t.id] };
    j.herr = 'podadora'; const g = new MV.Jardin(t, sem); ponerMundo(g); jug.visible = false; if (pet) pet.m.visible = false; g.actualizar(0.001); MV.job.antes = foto(g); jug.visible = true; if (pet) pet.m.visible = true;
    if (curso) { g.restaurar(curso); if (curso.extra) { MV.job.bolsa = curso.extra.bolsa || 0; MV.job.ganado = curso.extra.ganado || 0; } }
    vestir(); MV.ui.mundo(); MV.guardar(); if (!curso) MV.ui.habla(t.cliente, t.frase);
  };
  function foto(g) { // toma la misma vista antes y después del trabajo
    const c = new T.PerspectiveCamera(46, cam.aspect, 0.1, 400), k = Math.max(1, 1.5 / cam.aspect); c.position.set(g.W * 0.12, 5 + g.H * 0.6 * k, g.H / 2 + 5 + g.H * 0.32 * k); c.lookAt(0, 0, -g.H * 0.06); sombra(0, 0, 26);
    marcas.count = 0; anillo.visible = false; ren.render(esc, c); const cv = document.createElement('canvas'); cv.width = 800; cv.height = 500; const s = ren.domElement, w = Math.min(s.width, s.height * 1.6), h = w / 1.6; try { cv.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, 800, 500); return cv.toDataURL('image/jpeg', 0.82); } catch (e) { return ''; }
  }
  MV.terminar = function () {
    const J = MV.job, g = MV.mundo, p = MV.p; if (!J || J.cobrado) return; const av = g.avance(), e = MV.estrellas(av); if (!e) return;
    g.drops.splice(0).forEach(d => { g.group.remove(d.m); MV.ganarSemilla(d.e, true); }); MV.descargar(true); J.cobrado = true; const m = MV.multPago(p), base = Math.round(J.trab.pago * (J.rep ? MV.PAGO_REPETIR : 1)), cal = [0, 0.65, 0.85, 1][e], bruto = Math.round(base * cal), extra = Math.round(bruto * (m - 1)), propina = av >= 0.999 ? Math.round(bruto * 0.1) : 0;
    const antesZ = MV.zonaMax(); MV.cobrar(bruto + extra + propina); p.hechos[J.trab.id] = Math.max(p.hechos[J.trab.id] || 0, e); if (J.rep) p.repes++; if (e === 3) MV.contar('perfecto', 1); const xp = Math.round(J.trab.xp * (0.5 + e / 6) * (J.rep ? 0.6 : 1)), sub = MV.darXp(xp);
    jug.visible = false; if (pet) pet.m.visible = false; const desp = foto(g); jug.visible = true; if (pet) pet.m.visible = true; p.curso = null; MV.guardar(); MV.audio.fx('final'); confeti(); orbita = { a: 0.4 }; const zn = MV.zonaMax();
    MV.ui.resultado({ e, av, bruto, extra, propina, desechos: J.ganado, gnomo: J.gnomo || 0, xp, sub, antes: J.antes, desp, trab: J.trab, rep: J.rep, zona: zn > antesZ ? zn : -1 });
  };
  MV.abrirSucursal = function () { const p = MV.p, n = MV.nuevaPartida(); ['herr', 'hechos', 'monedas'].forEach(k => p[k] = n[k]); p.equipo = n.equipo; p.sucursales++; MV.irVivero(); MV.audio.fx('final'); confeti(); };
  MV.puedeSucursal = () => [0, 1, 2, 3].every(i => MV.p.hechos['5-' + i]);

  // ------------------------------------------------------------ bucle
  function sombra(x, z, R) { const p = sol.userData; sol.target.position.set(x, 0, z); sol.position.set(x + p[0], p[1], z + p[2]); const c = sol.shadow.camera; R = R || 20; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); } }
  function moverJugador(dt) {
    let ix = 0, iz = 0; if (tec.KeyW || tec.ArrowUp) iz -= 1; if (tec.KeyS || tec.ArrowDown) iz += 1; if (tec.KeyA || tec.ArrowLeft) ix -= 1; if (tec.KeyD || tec.ArrowRight) ix += 1; if (pal.id !== null) { ix += pal.dx; iz += pal.dy; }
    let l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; l = 1; } if (l < 0.12) l = 0; const n = MV.p.herr[j.herr], poda = MV.mundo.esJardin && j.herr === 'podadora', cs = Math.cos(camara.yaw), sn = Math.sin(camara.yaw), wx = ix * cs + iz * sn, wz = -ix * sn + iz * cs;
    const vMax = MV.EQUIPO.botas.val[MV.p.equipo.botas - 1] * (poda ? MV.VEL_PODA[n - 1] : 1) * l; j.vel += (vMax - j.vel) * Math.min(1, dt * 11);
    if (l) { const d = Math.atan2(wx, wz); let q = d - j.dir; q = Math.atan2(Math.sin(q), Math.cos(q)); j.dir += q * Math.min(1, dt * (j.pose === 'monta' ? 7 : 13)); j.mx = wx / l; j.mz = wz / l; }
    if (j.vel > 0.05) { j.x += (j.mx || 0) * j.vel * dt; j.z += (j.mz || 0) * j.vel * dt; } choque(j, 0.45);
    if (j.y > 0 || j.vy > 0) { j.vy -= 18 * dt; j.y = Math.max(0, j.y + j.vy * dt); if (j.y === 0) j.vy = 0; }
    j.paso += j.vel * dt * 1.75; const pp = Math.floor(j.paso / PI); if (pp !== j._pp && j.vel > 1) { j._pp = pp; if (j.pose !== 'monta') MV.audio.fx('paso'); }
  }
  function trabajar(dt) {
    const g = MV.mundo; if (!g.esJardin || MV.job.cobrado) { MV.audio.motor(0, 0); anillo.visible = false; return; }
    const h = MV.herr[j.herr], n = MV.p.herr[j.herr], fx = Math.sin(j.dir), fz = Math.cos(j.dir), act = usar || usarTac; j.enf -= dt; let trab = 0;
    if (h.modo === 'suelo') {
      const R = MV.RADIO[n - 1], ad = h.id === 'podadora' ? (j.pose === 'monta' ? (n === 6 ? 1.1 : 0.6) : 1.1) : h.id === 'regadera' || h.id === 'rastrillo' && n > 3 ? 1.2 + R * 0.55 : 0.9 + R * 0.35, x = j.x + fx * ad, z = j.z + fz * ad, c = g.suelo(h.id, x, z, R, fx, fz);
      if (h.id === 'podadora' && j.pose !== 'monta' && c === 0) g.suelo(h.id, j.x, j.z, 0.5, fx, fz); if (c) { MV.audio.fx({ podadora: 'corte', rastrillo: 'hojas', semillas: 'hojas', regadera: 'agua' }[h.id]); trab = 1; }
      j.lata = (j.lata || 0) - dt; if (j.lata < 0 && (h.id === 'regadera' || h.id === 'rastrillo' && n > 3) && (j.vel > 0.5 || act || c)) { j.lata = 0.045; const y = 1.1; MV.part.emite(j.x + fx * 1.4, y, j.z + fz * 1.4, h.id === 'regadera' ? '#7ed4f5' : '#f3f6f0', 1 + (n > 3 ? 1 : 0), 1.2, [fx * (2 + n * 0.7), fz * (2 + n * 0.7)]); if (h.id === 'regadera') MV.audio.fx('agua'); }
      anillo.visible = true; anillo.position.set(x, 0.33, z); anillo.scale.setScalar(R); anillo.material.opacity = 0.34;
    } else {
      const o = g.objetivo(h.id, j.x + fx * 0.4, j.z + fz * 0.4, 1.25 + n * 0.08); j.obj = o; anillo.visible = !!o; if (o) { anillo.position.set(o.x, (o.y || 0) + 0.06, o.z); anillo.scale.setScalar(o.r + 0.35 + Math.sin(MV.uni.t.value * 6) * 0.05); anillo.material.opacity = 0.9; }
      if ((act || MV.p.ajustes.auto && o) && j.enf <= 0) { j.enf = MV.CADENCIA[n - 1]; j.sw = 1; if (o) { const d = Math.atan2(o.x - j.x, o.z - j.z), q = d - j.dir; if (j.vel < 1) j.dir += Math.atan2(Math.sin(q), Math.cos(q)); g.golpe(o, MV.potencia(n)); } } trab = act || j.sw > 0 ? 1 : 0;
    }
    const mot = h.id === 'podadora' && n > 1 ? 62 + n * 7 : n > 3 && h.id !== 'regadera' && h.id !== 'semillas' && !(h.id === 'azadon' && n < 5) ? 95 + n * 9 : 0; MV.audio.motor(mot && (h.id === 'podadora' ? j.vel > 0.6 : trab || h.id === 'rastrillo' && j.vel > 0.6) ? mot : 0, trab ? 1 : 0.2);
  }
  function animar(dt) {
    const P = cuerpo.userData, s = Math.sin(j.paso), k = Math.min(1, j.vel / 4), t = MV.uni.t.value; jug.position.set(j.x, j.y, j.z); jug.rotation.y = j.dir; j.sw = Math.max(0, j.sw - dt * (MV.p.herr[j.herr] > 3 ? 7 : 3.4)); const monta = j.pose === 'monta';
    P.piernaI.rotation.x = monta ? -1.35 : s * 0.85 * k; P.piernaD.rotation.x = monta ? -1.35 : -s * 0.85 * k; cuerpo.position.set(0, monta ? 0.12 : Math.abs(Math.cos(j.paso)) * 0.07 * k, monta ? -0.28 : 0); P.torso.rotation.x = 0.06 * k; P.cabeza.rotation.y = Math.sin(t * 0.8) * 0.1 * (1 - k);
    let bi = -s * 0.8 * k, bd = s * 0.8 * k; P.brazoI.rotation.z = -0.05; P.brazoD.rotation.z = 0.05;
    if (mHerr) { const w = j.sw, g = Math.sin(w * PI);
      if (j.pose === 'arriba') { mHerr.position.set(0.58, 1.0, 0.5); mHerr.rotation.set(w > 0 ? MV.lerp(0.25, w > 0.5 ? -0.8 : 1.55, g) : 0.25, 0, 0); bd = bi = -1.0 + (w > 0.5 ? -1.2 : 0.35) * g; }
      if (j.pose === 'abajo') { mHerr.position.set(0.5, 1.18 - g * 0.22, 0.42); mHerr.rotation.set(-0.42 + Math.sin(j.paso * 1.3) * 0.16 * k * (j.herr === 'rastrillo' ? 1 : 0.2), 0, 0); bd = -0.95; bi = -1.05; }
      if (j.pose === 'frente') { mHerr.position.set(0.52, 1.02 + g * 0.08, 0.62 + g * 0.14); mHerr.rotation.set(j.herr === 'regadera' ? 0.12 : 0.05, j.herr === 'rastrillo' || j.herr === 'regadera' ? Math.sin(t * 3) * 0.12 : g * 0.12, 0); bd = -1.15; bi = -1.2; }
      if (j.pose === 'empuja') { mHerr.position.set(0, Math.random() * 0.012 * (j.vel > 0.5 ? 1 : 0), 1.38); mHerr.rotation.set(0, 0, 0); bd = bi = -1.05; }
      if (monta) { mHerr.position.set(0, Math.random() * 0.014 * (j.vel > 0.5 ? 1 : 0), 0); mHerr.rotation.set(0, 0, 0); bd = bi = -1.0; } if (j.pose !== 'empuja' && !monta) P.brazoI.rotation.z = 0.5; }
    P.brazoI.rotation.x = bi; P.brazoD.rotation.x = bd;
  }
  function moverMascota(dt) {
    if (!pet) return; const g = MV.mundo, d = pet.d; pet.t -= dt; let tx = j.x - Math.sin(j.dir) * 1.8 + 0.7, tz = j.z - Math.cos(j.dir) * 1.8, cerca = 0.5;
    if (g.esJardin && d.tarea && !MV.job.cobrado && g.tot[d.tarea] > g.hecho[d.tarea]) {
      if (!pet.obj && pet.t <= 0) { pet.t = 0.5; pet.obj = buscar(g, d.tarea); }
      if (pet.obj) { const o = pet.obj; tx = o.x; tz = o.z; cerca = o.o ? 0.7 : 0.35; if (o.o ? !(d.tarea === 'riego' ? o.o.est === 1 : o.o.hp > 0) : !vigente(g, d.tarea, o.k)) pet.obj = null; else if (Math.hypot(tx - pet.x, tz - pet.z) < cerca + 0.25 && pet.t <= 0) { const n = MV.p.herr[MV.TAREAS[d.tarea].h]; pet.t = 0.55; pet.pica = 1; if (d.tarea === 'maleza') g.golpe(o.o, MV.potencia(n) * 0.8); else { g.suelo(MV.TAREAS[d.tarea].h, pet.x, pet.z, 1.05, 0, 1); pet.obj = null; } } }
    }
    const dx = tx - pet.x, dz = tz - pet.z, q = Math.hypot(dx, dz); if (q > 14) { pet.x = j.x - 1; pet.z = j.z; } const v = q > cerca ? Math.min(pet.obj ? 5 : 8, q * 3) : 0; if (v) { pet.x += dx / q * v * dt; pet.z += dz / q * v * dt; const a = Math.atan2(dx, dz), w = a - pet.dir; pet.dir += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9); }
    const b = { x: pet.x, z: pet.z }; choque(b, 0.3); pet.x = b.x; pet.z = b.z; pet.pica = Math.max(0, (pet.pica || 0) - dt * 3); const t = MV.uni.t.value; pet.m.position.set(pet.x, Math.abs(Math.sin(t * 9)) * 0.08 * Math.min(1, v / 3), pet.z); pet.m.rotation.set(Math.sin(pet.pica * PI) * 0.45, pet.dir, 0); pet.m.userData.patas.forEach((p, i) => p.rotation.x = Math.sin(t * 13 + (i % 3 ? PI : 0)) * 0.7 * Math.min(1, v / 3));
  }
  function vigente(g, t, k) { const y = g.tipo[k]; return t === 'pasto' ? y === 1 : t === 'hojas' ? !!g.hoja[k] : t === 'riego' ? y === 4 : false; }
  function buscar(g, t) { let m = null, d = 1e9; if (t === 'maleza' || t === 'riego') g.objs.forEach(o => { if (t === 'maleza' ? o.k === 'maleza' && o.hp > 0 : o.k === 'flor' && o.est === 1) { const q = Math.hypot(o.x - pet.x, o.z - pet.z); if (q < d) { d = q; m = { x: o.x, z: o.z, o: t === 'riego' ? null : o, k: -1 }; if (t === 'riego') m = { x: o.x, z: o.z, o }; } } }); if (t !== 'maleza') for (let k = 0; k < g.N; k++) if (vigente(g, t, k)) { const x = g.cx(k), z = g.cz(k), q = Math.hypot(x - pet.x, z - pet.z) + Math.random() * 0.5; if (q < d) { d = q; m = { x, z, k }; } } return m; }

  const _o = new T.Vector3(), _d = new T.Vector3();
  function moverCamara(dt) {
    const m = MV.mundo; if (orbita) { orbita.a += dt * (calmado ? 0 : 0.14); const R = Math.max(m.W, m.H) * 0.62 + 9; cam.position.set(Math.sin(orbita.a) * R, m.H * 0.5, Math.cos(orbita.a) * R); cam.lookAt(0, 0, 0); return; }
    let d = camara.d * (j.pose === 'monta' ? 1.18 : 1) * (cam.aspect < 0.8 ? 1.12 : 1); _o.set(j.x, j.y * 0.4 + 1.7, j.z); _d.set(Math.sin(camara.yaw) * Math.cos(camara.pitch), Math.sin(camara.pitch), Math.cos(camara.yaw) * Math.cos(camara.pitch));
    const b = m.casaBox; if (b) { let t0 = 0, t1 = d; const lo = [b[0] - 0.3, 0, b[1] - 0.3], hi = [b[2] + 0.3, b[4], b[3] + 0.3], O = [_o.x, _o.y, _o.z], D = [_d.x, _d.y, _d.z]; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-5) { if (O[i] < lo[i] || O[i] > hi[i]) t1 = -1; continue; } const a = (lo[i] - O[i]) / D[i], c = (hi[i] - O[i]) / D[i]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t0 < t1 && t0 > 0.1) d = Math.max(2.2, t0 - 0.2); }
    if (m.copas) m.copas.forEach(t => { // un árbol entre la cámara y tú se vuelve translúcido
      const ax = cam.position.x, az = cam.position.z, bx = j.x - ax, bz = j.z - az, L2 = bx * bx + bz * bz || 1, u = ((t.position.x - ax) * bx + (t.position.z - az) * bz) / L2;
      const tapa = u > -0.15 && u < 0.97 && Math.hypot(ax + bx * u - t.position.x, az + bz * u - t.position.z) < 1.9, q = t.material; q.opacity += ((tapa ? 0.22 : 1) - q.opacity) * Math.min(1, dt * 9); const tr = q.opacity < 0.98; if (tr !== q.transparent) { q.transparent = tr; q.depthWrite = !tr; q.needsUpdate = true; } });
    camara.dA += (d - camara.dA) * Math.min(1, dt * (d < camara.dA ? 14 : 4)); cam.position.copy(_o).addScaledVector(_d, camara.dA); if (cam.position.y < 0.5) cam.position.y = 0.5; cam.lookAt(_o);
  }
  let lentos = 0, cuadros = 0, hudT = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro); if (document.hidden) return; const real = (ahora - reloj) / 1000; reloj = ahora; const dt = Math.min(0.05, Math.max(0.001, real)); MV.paso(dt); ren.render(esc, cam);
    if (corriendo && MV.p.ajustes.calidad === 'auto' && real < 0.5) { cuadros++; if (real > 0.03) lentos++; if (cuadros > 150) { if (lentos > 90 && calidad > 0.5) { calidad -= 0.2; ajustar(); } cuadros = lentos = 0; } }
  }
  MV.paso = function (dt) {
    const U = MV.uni; U.t.value += dt; U.jug.value.set(j.x, 0, j.z); const m = MV.mundo; if (!m) return; pausado = !!MV.ui.abierto;
    if (corriendo && !pausado && !orbita) { moverJugador(dt); trabajar(dt); } else { j.vel *= 0.8; MV.audio.motor(0, 0); }
    animar(dt); if (corriendo) moverMascota(dt); m.actualizar(dt); particulas(dt); moverCamara(dt); sombra(orbita ? 0 : j.x, orbita ? 0 : j.z, orbita ? 26 : 20); MV.audio.tic(MV.clima === 'noche'); cielo.position.set(cam.position.x, 0, cam.position.z); estrellas.position.copy(cielo.position); nubes.rotation.y += dt * 0.006;
    if (lluvia.visible) { lluvia.position.set(j.x, -(U.t.value * 14 % 9), j.z); } if (m.esVivero) { m.gn = 0; }
    if (corriendo) {
      let z = null, md = 1e9; if (!MV.ui.abierto && !orbita) for (const q of m.zonas) { const d = Math.hypot(q.x - j.x, q.z - j.z); if (d < q.r && d < md) { md = d; z = q; } } MV.zona = z;
      if (rastreo > 0) { rastreo -= dt; if (Math.floor(rastreo * 3) !== MV._rk) { MV._rk = Math.floor(rastreo * 3); marcar(); } const l = MV._mk || []; marcas.count = rastreo > 0 ? l.length : 0; for (let i = 0; i < marcas.count; i++) { _ma.compose(_p.set(l[i][0], l[i][1] + Math.sin(U.t.value * 5 + i) * 0.13, l[i][2]), _q.setFromEuler(_e.set(0, U.t.value * 2, 0)), _s.set(1, 1, 1)); marcas.setMatrixAt(i, _ma); } marcas.instanceMatrix.needsUpdate = true; } else marcas.count = 0;
      hudT -= dt; if (hudT < 0) { hudT = 0.12; MV.ui.vivo(); } ultG += dt; if (ultG > 12) { ultG = 0; MV.guardar(); }
    }
  };
  MV.proyecta = function (x, y, z) { _p.set(x, y, z).project(cam); return _p.z > 1 ? null : [(_p.x + 1) / 2 * innerWidth, (1 - _p.y) / 2 * innerHeight]; };
  MV.info = () => ren.info.render; MV.camara = camara; MV.orbitar = a => orbita = a ? { a: 0.5 } : null;

  // ------------------------------------------------------------ arranque
  MV.empezar = function (nueva) { MV.audio.iniciar(); corriendo = true; orbita = null; document.body.classList.add('jugando'); if (nueva) { MV.p = MV.nuevaPartida(); asegurarMisiones(); MV.irTrabajo(0, 0); } else if (MV._curso && MV.trabajo && /^[0-5]-[0-3]$/.test(MV._curso.id)) { const q = MV._curso.id.split('-'); MV.irTrabajo(+q[0], +q[1], MV._curso); } else { MV.irVivero(); } MV._curso = null; };
  MV.iniciar = function () {
    const g = MV.cargar(); MV.hayPartida = !!g; MV.p = g || MV.nuevaPartida(); MV._curso = MV.p.curso; asegurarMisiones();
    try { iniciarEscena(); } catch (e) { $('#cargando').textContent = 'Tu navegador no pudo iniciar los gráficos 3D (WebGL). Actívalos o prueba con otro navegador.'; return; }
    MV.ui.iniciar(); controles(); // portada: un jardín a medio hacer de la última zona abierta
    const z = MV.zonaMax(), t = MV.trabajo(z, z ? 1 : 3); const jd = new MV.Jardin(t, 4 + z); jd.gnomo.visto = true; MV.mundo = jd; esc.add(jd.group); MV.ponerClima('sol'); jd.clima = 'sol'; j.x = jd.gx; j.z = 3; j.dir = 0.4; vestir(); jug.visible = true; orbita = { a: 0.5 };
    const c = MV.contar, l = MV.tareaLista, d = MV.desecho, s = jd.soltar, fx = MV.audio.fx; MV.contar = MV.tareaLista = MV.desecho = MV.audio.fx = () => {}; jd.soltar = () => {}; for (let x = -jd.W / 2; x < 0; x += 0.6) for (let q = -jd.H / 2; q < jd.H / 2; q += 0.6) jd.suelo('podadora', x, q, 0.6, 0, Math.floor((x + 40) / 1.8) % 2 ? 1 : -1); jd.objs.forEach(o => { if (o.x < 0 && o.k === 'arbusto') jd.golpe(o, 1e9); if (o.x < 0 && o.k === 'maleza') { o.hp = 0; o.m.visible = false; } }); MV.contar = c; MV.tareaLista = l; MV.desecho = d; MV.audio.fx = fx; jd.soltar = s; for (const p of par) p.v = 0;
    $('#cargando').hidden = true; MV.ui.portada(); reloj = performance.now(); requestAnimationFrame(cuadro);
  };
})();
