/* Mano Verde · juego: cámara, controles, jugador, ayudante y flujo de la partida. */
(function () {
  'use strict';
  const T = THREE, M = MV.M, G = MV.G, PI = Math.PI, CLAVE = 'manoverde.partida.v1';
  const $ = s => document.querySelector(s), calmado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const j = MV.j = { x: 0, z: 0, y: 0, vy: 0, dir: 0, vel: 0, paso: 0, herr: 'podadora', sw: 0, enf: 0, obj: null };
  MV.mundo = null; MV.job = null; MV.p = null; MV.tactil = matchMedia('(pointer: coarse)').matches;
  let esc, cam, lluvia, anillo, marcas, jug, per, mHerr, mMoch, pet, reloj, corriendo = false, pausado = false, orbita = null, rastreo = 0, ultG = 0;
  const camara = { yaw: 0, pitch: 0.36, d: 6.4, dA: 6.4, k: 0 };

  // ------------------------------------------------------------ partida
  MV.guardar = function () {
    if (!MV.p) return; if (MV.job && MV.mundo && MV.mundo.esJardin && !MV.job.cobrado) MV.p.curso = Object.assign(MV.mundo.guardar(), { esp: MV.job.esp }); else MV.p.curso = null;
    try { localStorage.setItem(CLAVE, JSON.stringify(MV.p)); return true; } catch (e) { return false; }
  };
  MV.cargar = function () { try { return MV.migrar(JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { return null; } };
  MV.codigo = () => { MV.guardar(); return btoa(unescape(encodeURIComponent(JSON.stringify(MV.p)))); };
  MV.importar = function (c) { try { const d = MV.migrar(JSON.parse(decodeURIComponent(escape(atob(c.trim()))))); if (!d) return false; MV.p = d; MV.job = null; localStorage.setItem(CLAVE, JSON.stringify(d)); vestir(); MV.irVivero(); return true; } catch (e) { return false; } };
  MV.borrar = function () { MV.p = MV.nuevaPartida(); MV.job = null; preparar(); vestir(); MV.irTrabajo('0-0'); };

  MV.cobrar = function (n) { MV.p.monedas += n; MV.p.total += n; MV.ui.hud(); };
  MV.gastar = function (n) { if (MV.p.monedas < n) { MV.audio.fx('no'); return false; } MV.p.monedas -= n; MV.ui.hud(); return true; };
  MV.contar = function (k, n) { const s = MV.p.stats; s[k] = (s[k] || 0) + n; MV.p.misiones.forEach(m => { if (m.k === k && m.v < m.n) { m.v = Math.min(m.n, m.v + n); if (m.v === m.n) { MV.ui.aviso('Misión cumplida: cobra tu premio en Misiones', '#2f9e58'); MV.audio.fx('listo'); } } }); };
  MV.zonaMax = () => { let z = 0; while (z < 5 && MV.mundoAbierto(z + 1, MV.p)) z++; return z; };
  // Siempre hay tres encargos rápidos en el mundo más reciente.
  function asegurarEncargos() { const p = MV.p, z = MV.zonaMax(); p.encargos = p.encargos.filter(e => e.z === z); while (p.encargos.length < 3) p.encargos.push({ z, s: ++p.nEnc }); }
  function preparar() { asegurarMisiones(); asegurarEncargos(); }
  MV.viajar = function (z) { const p = MV.p; if (!MV.puedeViajar(z, p) || !MV.gastar(MV.licencia(z))) return false; p.licencias[z] = 1; asegurarEncargos(); MV.audio.fx('final'); MV.guardar(); return true; };
  function asegurarMisiones() { const p = MV.p; while (p.misiones.length < 3) { const l = MV.MISIONES.filter(m => !p.misiones.some(q => q.k === m.k)), m = l[Math.floor(Math.random() * l.length)], d = Math.floor(Math.random() * 3); p.misiones.push({ k: m.k, d, n: m.n[d], v: 0 }); } }
  MV.cobrarMision = function (i) { const m = MV.p.misiones[i]; if (!m || m.v < m.n) return; const v = MV.premioMision(m.d, MV.zonaMax()); MV.p.misiones.splice(i, 1); asegurarMisiones(); MV.cobrar(v); MV.audio.fx('moneda'); MV.ui.aviso('+$' + MV.dinero(v) + ' por tu misión', '#2f9e58'); MV.guardar(); };
  MV.sucursalSuerte = () => MV.p.sucursales * 0.5;
  MV.darXp = function (n) { const p = MV.p, s = []; p.xp += n; while (p.xp >= MV.xpPara(p.nivel)) { p.xp -= MV.xpPara(p.nivel); p.nivel++; const v = Math.round(60 * Math.pow(1.35, p.nivel)); p.monedas += v; p.total += v; s.push([p.nivel, v]); } return s; };

  MV.ganarSemilla = function (e, camino) {
    const p = MV.p, nueva = !p.album[e.id]; p.semillas[e.id] = (p.semillas[e.id] || 0) + 1; if (nueva) p.album[e.id] = { m: [] };
    MV.audio.fx('raro'); if (camino) { MV.contar('semilla', 1); MV.part.emite(j.x, 1.6, j.z, MV.RAREZA[e.r].c, 16, 3.4); }
    MV.ui.hallazgo(e, nueva); MV.guardar();
  };
  MV.hallarGnomo = function (m) { const v = Math.round(MV.BONO_GNOMO(m.z) * MV.multPago(MV.p) * (MV.p.gnomos[m.trab.id] ? 0.2 : 1)); MV.p.gnomos[m.trab.id] = 1; MV.job.gnomo = v; MV.cobrar(v); MV.audio.fx('raro'); MV.part.emite(m.gnomo.x, 0.6, m.gnomo.z, '#e8c25a', 14, 2.2); MV.ui.aviso('¡Encontraste el gnomo escondido! +$' + MV.dinero(v), '#c8452f'); };
  MV.capacidad = () => MV.EQUIPO.mochila.val[MV.p.equipo.mochila - 1];
  MV.desecho = function (n) { const J = MV.job, c = MV.capacidad(); if (!J) return; if (J.bolsa >= c) { if (!J.lleno) { J.lleno = true; MV.ui.aviso('Mochila llena. Descárgala en tu camioneta para ganar más.'); } return; } J.bolsa = Math.min(c, J.bolsa + n); };
  MV.descargar = function (callado) { const J = MV.job; if (!J || J.bolsa < 1) { if (!callado) MV.ui.aviso('Tu mochila está vacía'); return 0; } const n = Math.floor(J.bolsa), v = Math.round(n * MV.VALOR_DESECHO(J.trab.z) * MV.multPago(MV.p)), c = Math.max(1, Math.floor(n / 12)); J.bolsa = 0; J.lleno = false; J.ganado += v; MV.p.composta += c; MV.contar('desecho', n); MV.cobrar(v); if (!callado) { MV.audio.fx('moneda'); MV.ui.flotante('+$' + MV.dinero(v), j.x, 2.8, j.z); MV.ui.aviso('Descargaste ' + n + ' de desechos: +$' + MV.dinero(v) + ' y ' + c + ' de composta', '#2f9e58'); MV.guardar(); } return v; };
  MV.tareaLista = function (t) { MV.audio.fx('listo'); MV.ui.aviso(MV.TAREAS[t].n + ': listo', '#7fa65a'); const g = MV.mundo; if (g.avance() >= 0.999) { MV.ui.hud(); setTimeout(() => { if (MV.job && !MV.job.cobrado) { MV.audio.fx('final'); petalos(); MV.ui.aviso('¡Jardín terminado! Habla con ' + g.trab.cliente + ' o toca Cobrar', '#d97706'); } }, 500); return; }
    if (MV.TAREAS[t].h === j.herr) { const s = MV.HERR.find(h => g.tot[h.tarea] > g.hecho[h.tarea] && g.abierta(h.tarea) && !(h.tarea === 'riego' && g.hecho.siembra < g.tot.siembra)); if (s) setTimeout(() => { if (MV.mundo === g && j.herr === MV.TAREAS[t].h) equipar(s.id); }, 700); } };
  MV.faseLista = function (f, sig) { const J = MV.job; if (!J || J.cobrado) return; const v = Math.round(J.trab.pago * MV.BONO_FASE * (J.rep ? MV.PAGO_REPETIR : 1) * MV.multPago(MV.p)); J.fases = (J.fases || 0) + v; MV.cobrar(v); MV.ui.fase(f, sig, v); MV.guardar(); };

  // ------------------------------------------------------------ escena
  function iniciarEscena() {
    G.iniciar($('#lienzo')); esc = G.esc; cam = G.cam; const r = MV.rng(3), lp = [], lg = new T.BufferGeometry(); for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * 26, y = r() * 14, z = (r() - 0.5) * 26; lp.push(x, y, z, x + 0.03, y - 0.5, z); } lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lluvia = new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#cfdde4', transparent: true, opacity: 0.32 })); lluvia.frustumCulled = false; esc.add(lluvia);
    anillo = new T.Mesh(new T.RingGeometry(0.95, 1, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#fff3d0', transparent: true, opacity: 0.5, depthWrite: false, depthTest: false })); anillo.visible = false; anillo.renderOrder = 4; esc.add(anillo);
    marcas = new T.InstancedMesh(new T.ConeGeometry(0.075, 0.24, 16).rotateX(PI), new T.MeshBasicMaterial({ color: '#ffd27a', depthTest: false, transparent: true, opacity: 0.92 }), 120); marcas.count = 0; marcas.frustumCulled = false; marcas.renderOrder = 5; esc.add(marcas);
    iniciarParticulas(); jug = new T.Group(); esc.add(jug); ajustar(); addEventListener('resize', ajustar); if (window.ResizeObserver) new ResizeObserver(ajustar).observe($('#lienzo').parentElement);
  }
  // Pasos de calidad: [nivel gráfico, densidad de pixeles]. La automática baja uno si va lenta.
  const PASOS = () => MV.tactil ? [[1, 1.35], [1, 1], [0, 1], [0, 0.75]] : [[2, 1.5], [2, 1.1], [1, 1.1], [1, 0.85], [0, 0.8]]; let paso = 0;
  function ajustar() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const q = MV.p ? MV.p.ajustes.calidad : 'auto', d = devicePixelRatio || 1, l = PASOS(), c = MV.fijo || (q === 'alta' ? [2, 2] : q === 'media' ? [1, 1.1] : q === 'baja' ? [0, 0.9] : l[Math.min(paso, l.length - 1)]); cam.fov = w < h ? 60 : 47; G.calidad(c[0], w, h, Math.min(d, c[1])); if (MV.mundo) MV.mundo.group.traverse(m => { if (m.userData.fino) m.castShadow = c[0] === 2; }); }
  MV.ajustarCalidad = () => { paso = 0; ajustar(); };
  MV.ponerClima = function (c) { G.clima(c); lluvia.visible = c === 'lluvia'; MV.clima = c; };

  // ---- partículas: un solo InstancedMesh reciclado
  const NP = 520, par = []; let mPar, mGota, iP = 0;
  function iniciarParticulas() {
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0, 0.12, -0.24, 0.5, 0, 0, 0, 0.12, 0.24], 3)); h.setIndex([0, 1, 2, 0, 2, 3]); h.computeVertexNormals(); mPar = new T.InstancedMesh(h, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.9 }), NP); mGota = new T.InstancedMesh(new T.SphereGeometry(0.5, 6, 5), new T.MeshStandardMaterial({ color: '#dceef5', roughness: 0.05, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 1.6 }), NP);
    const c = new T.Color('#ffffff'), z = new T.Matrix4().makeScale(0, 0, 0); [mPar, mGota].forEach(m => { m.frustumCulled = false; for (let i = 0; i < NP; i++) { m.setMatrixAt(i, z); if (m === mPar) m.setColorAt(i, c); } esc.add(m); }); for (let i = 0; i < NP; i++) par.push({ v: 0 });
  }
  const _co = new T.Color(), _ma = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _z = new T.Vector3(0, 0, 1), _v = new T.Vector3();
  // tipo 0: terrón o viruta · 1: hoja o pétalo que planea · 2: gota de agua
  MV.part = { emite(x, y, z, c, n, f, dir, tipo) { if (G.nivel === 0) n = Math.ceil(n * 0.6); for (let i = 0; i < n; i++) { iP = (iP + 1) % NP; const p = par[iP], a = Math.random() * 6.28, q = Math.random() * f; p.k = tipo || 0; p.x = x; p.y = y; p.z = z; if (p.k === 2) { p.vx = dir[0] + (Math.random() - 0.5) * f; p.vy = (dir[2] || 0) + (Math.random() - 0.5) * f * 0.7; p.vz = dir[1] + (Math.random() - 0.5) * f; p.v = p.v0 = 0.75; p.t = 0.012 + Math.random() * 0.014; } else { p.vx = Math.cos(a) * q * 0.6 + (dir ? dir[0] : 0); p.vy = f * (dir ? 0.3 : 0.7 + Math.random() * 0.6); p.vz = Math.sin(a) * q * 0.6 + (dir ? dir[1] : 0); p.v = p.v0 = p.k ? 1 + Math.random() * 0.8 : 0.5 + Math.random() * 0.4; p.t = p.k ? 0.055 + Math.random() * 0.045 : 0.025 + Math.random() * 0.045; mPar.setColorAt(iP, _co.set(c).multiplyScalar(0.8 + Math.random() * 0.35)); } p.g = Math.random() * 6; } mPar.instanceColor.needsUpdate = true; } };
  function particulas(dt) {
    let vivo = false; for (let i = 0; i < NP; i++) { const p = par[i]; if (p.v <= 0) { if (p.sucio) { p.sucio = 0; _ma.makeScale(0, 0, 0); mPar.setMatrixAt(i, _ma); mGota.setMatrixAt(i, _ma); vivo = true; } continue; } vivo = true; p.sucio = 1; p.v -= dt; p.vy -= (p.k === 1 ? 3.2 : 9) * dt; if (p.k === 1) { const a = Math.exp(-dt * 2.2); p.vx *= a; p.vy = Math.max(-0.9, p.vy); p.vz *= a; } p.x += p.vx * dt; p.y = p.y + p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03) { p.y = 0.03; p.vx *= 0.8; p.vz *= 0.8; if (p.k === 2) p.v = 0; } else p.g += dt * 7;
      if (p.k === 2) { _v.set(p.vx, p.vy, p.vz); const l = _v.length(); _ma.compose(_p.set(p.x, p.y, p.z), _q.setFromUnitVectors(_z, _v.divideScalar(l || 1)), _s.set(p.t, p.t, p.t * (1 + l * 0.9))); mGota.setMatrixAt(i, _ma); _ma.makeScale(0, 0, 0); mPar.setMatrixAt(i, _ma); } else { const s = p.t * Math.max(0, Math.min(1, p.v / p.v0 * 2.5)); _ma.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.g, p.g * 0.7, p.g * 0.3)), _s.set(s, s, s)); mPar.setMatrixAt(i, _ma); _ma.makeScale(0, 0, 0); mGota.setMatrixAt(i, _ma); } }
    if (vivo) { mPar.instanceMatrix.needsUpdate = true; mGota.instanceMatrix.needsUpdate = true; }
  }
  function petalos() { const C = ['#e9b8c4', '#f4efe6', '#e8c25a', '#d98a94']; for (let k = 0; k < (calmado ? 1 : 6); k++) setTimeout(() => C.forEach(c => MV.part.emite(j.x + (Math.random() - 0.5) * 5, 3.2, j.z + (Math.random() - 0.5) * 5, c, 5, 2, null, 1)), k * 220); }

  // ------------------------------------------------------------ jugador
  function vestir() {
    if (per) { jug.remove(per.g); per.liberar(); } const p = MV.p, o = MV.OVEROLES.find(o => o.id === p.overol); per = new MV.Gente.Persona(p.persona, { ropa: o.c, gorro: M.gorro(p.gorro) }); per.pasoP = j.ciclo || 0; mMoch = M.mochila(p.equipo.mochila); per.cuelga(2, mMoch); jug.add(per.g); ponerHerr(); ponerMascota();
  }
  MV.vestir = vestir;
  function ponerHerr() {
    if (mHerr) { const d = mHerr.userData.dorso; if (d && d.parent) d.parent.remove(d); jug.remove(mHerr); M.liberar(mHerr); if (d) M.liberar(d); mHerr = null; } j.pose = null; mMoch.visible = true; if (!MV.mundo || !MV.mundo.esJardin) return;
    mHerr = M.herramienta(j.herr, MV.p.herr[j.herr]); const h = mHerr.userData.h; j.pose = h.pose; jug.add(mHerr); if (mHerr.userData.dorso) { per.cuelga(2, mHerr.userData.dorso); mMoch.visible = false; }
  }
  function equipar(id) { if (!MV.mundo || !MV.mundo.esJardin || !MV.herr[id] || !MV.mundo.tot[MV.herr[id].tarea]) return; j.herr = id; j.obj = null; ponerHerr(); MV.audio.fx('clic'); MV.ui.barra(); if (rastreo > 0) marcar(); }
  MV.equipar = equipar;
  function ponerMascota() { if (pet) { esc.remove(pet.m); M.liberar(pet.m); pet = null; } const id = MV.p.mascota; if (!id) return; const d = MV.MASCOTAS.find(m => m.id === id), m = M.mascota(id); pet = { m, d, x: j.x - 1.5, z: j.z + 1, t: 0, obj: null, dir: 0 }; m.position.set(pet.x, 0, pet.z); esc.add(m); }
  MV.ponerMascota = ponerMascota;

  function choque(o, R) { const m = MV.mundo; for (const q of m.rects) { const cx = MV.clamp(o.x, q[0], q[2]), cz = MV.clamp(o.z, q[1], q[3]), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d < R) { if (d > 0.0001) { o.x = cx + dx / d * R; o.z = cz + dz / d * R; } else { const l = [o.x - q[0], q[2] - o.x, o.z - q[1], q[3] - o.z], i = l.indexOf(Math.min(...l)); if (i === 0) o.x = q[0] - R; if (i === 1) o.x = q[2] + R; if (i === 2) o.z = q[1] - R; if (i === 3) o.z = q[3] + R; } } } for (const c of m.circ) { const dx = o.x - c[0], dz = o.z - c[1], d = Math.hypot(dx, dz), r = c[2] + R; if (d < r && d > 0.0001) { o.x = c[0] + dx / d * r; o.z = c[1] + dz / d * r; } } const L = m.lim; o.x = MV.clamp(o.x, L.x0, L.x1); o.z = MV.clamp(o.z, L.z0, L.z1); }

  // ------------------------------------------------------------ controles
  const tec = {}, pal = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, ded = {}; let usar = false, usarTac = false, pellizco = 0;
  MV.ent = { tec, pal };
  let toque = false; // un toque muy breve cuenta aunque empiece y termine entre dos cuadros
  function controles() {
    const cv = $('#lienzo');
    addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape') { if (MV.Poda.activa) MV.Poda.salir(); else if (MV.ui.abierto) MV.ui.cerrar(); else if (corriendo) MV.ui.abrir('ajustes'); return; }
      if (MV.ui.abierto || !corriendo) return; const k = e.code; tec[k] = true; MV.audio.iniciar(); if (MV.Poda.activa) { if (/^Arrow|Space/.test(k)) e.preventDefault(); return; }
      if (/^Digit[1-8]$/.test(k)) { const l = MV.ui.enBarra(); if (l[+k[5] - 1]) equipar(l[+k[5] - 1]); }
      if (k === 'KeyE' && !e.repeat) MV.interactuar(); if (k === 'KeyQ' && !e.repeat) MV.rastrear(); if (k === 'KeyM' && !e.repeat) MV.ui.abrir('mapa'); if (k === 'KeyT' && !e.repeat) MV.ui.abrir('tienda');
      if (k === 'KeyC' && !e.repeat) MV.ritmo(); if (k === 'Space') { saltar(); } if (/^Arrow|Space/.test(k)) e.preventDefault();
    });
    addEventListener('keyup', e => tec[e.code] = false); addEventListener('blur', () => { for (const k in tec) tec[k] = false; usar = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      MV.audio.iniciar(); if (!corriendo) return; document.activeElement && document.activeElement.blur && document.activeElement.blur(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (MV.Poda.activa) { if (e.pointerType === 'touch') MV.ui.modoTactil(true); MV.Poda.baja(e); return; }
      if (e.pointerType === 'touch') { MV.ui.modoTactil(true); if (pal.id === null && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.3) { pal.id = e.pointerId; pal.x = e.clientX; pal.y = e.clientY; pal.dx = pal.dy = 0; MV.ui.palanca(pal.x, pal.y, 0, 0); return; } ded[e.pointerId] = [e.clientX, e.clientY]; return; }
      MV.ui.modoTactil(false); ded[e.pointerId] = [e.clientX, e.clientY]; if (e.button === 0) usar = toque = true;
    });
    cv.addEventListener('pointermove', e => {
      if (MV.Poda.activa) { MV.Poda.mueve(e); return; }
      if (e.pointerId === pal.id) { let dx = (e.clientX - pal.x) / 52, dy = (e.clientY - pal.y) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } pal.dx = dx; pal.dy = dy; MV.ui.palanca(pal.x, pal.y, dx, dy); return; }
      const d = ded[e.pointerId]; if (!d) return; const ids = Object.keys(ded), s = MV.p.ajustes.sens;
      if (ids.length > 1) { d[0] = e.clientX; d[1] = e.clientY; const a = ded[ids[0]], b = ded[ids[1]], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pellizco) camara.d = MV.clamp(camara.d * pellizco / q, 3, 16); pellizco = q; return; }
      camara.yaw -= (e.clientX - d[0]) * 0.0055 * s; camara.pitch = MV.clamp(camara.pitch + (e.clientY - d[1]) * 0.004 * s, 0.05, 1.3); d[0] = e.clientX; d[1] = e.clientY;
    });
    const fin = e => { MV.Poda.sube(e); if (e.pointerId === pal.id) { pal.id = null; pal.dx = pal.dy = 0; MV.ui.palanca(null); } delete ded[e.pointerId]; pellizco = 0; if (e.pointerType !== 'touch') usar = false; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (MV.Poda.activa) { MV.Poda.girar(Math.sign(e.deltaY) * 0.25); return; } camara.d = MV.clamp(camara.d * (1 + Math.sign(e.deltaY) * 0.09), 3, 16); }, { passive: false });
    const bu = $('#b-usar'); bu.addEventListener('pointerdown', e => { e.preventDefault(); MV.audio.iniciar(); usarTac = toque = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => bu.addEventListener(n, () => usarTac = false)); bu.addEventListener('contextmenu', e => e.preventDefault());
    $('#b-ritmo').addEventListener('click', () => { MV.audio.fx('clic'); MV.ritmo(); });
    $('#b-saltar').addEventListener('pointerdown', e => { e.preventDefault(); saltar(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { MV.guardar(); MV.audio.pausa(); } else { MV.audio.sigue(); reloj = performance.now(); } }); addEventListener('pagehide', MV.guardar);
  }
  function saltar() { if (j.y <= 0.001 && j.pose !== 'monta') { j.vy = 3.9; j.y = 0.01; MV.audio.fx('paso'); } }
  MV.rastrear = () => { rastreo = 5; marcar(); MV.audio.fx('clic'); };
  function marcar() { if (!MV.mundo || !MV.mundo.esJardin) { marcas.count = 0; return; } MV._mk = MV.mundo.faltantes(j.herr); }
  MV.interactuar = function () { const z = MV.zona; if (!z) return; if (z.id === 'poda') { darForma(z.o); return; } MV.audio.fx('clic'); if (z.id === 'camion') MV.descargar(); else if (z.id === 'cliente') { const m = MV.mundo; if (MV.estrellas(m.avance()) > 0) MV.ui.abrir('entregar'); else MV.ui.habla(m.trab.cliente, m.trab.frase); } else if (z.id === 'comprar') { const c = MV.costoParcela(MV.p.nParcelas); if (MV.gastar(c)) { MV.p.nParcelas++; MV.mundo.refrescar(); MV.audio.fx('compra'); MV.guardar(); } else MV.ui.aviso('Te faltan $' + MV.dinero(c - MV.p.monedas)); } else if (z.id === 'parcela') MV.ui.abrir('parcela', z.i); else MV.ui.abrir(z.id); };

  // acerca la cámara al arbusto para darle forma a mano
  function darForma(o) { usar = usarTac = toque = false; for (const k in ded) delete ded[k]; pal.id = null; pal.dx = pal.dy = 0; for (const k in tec) tec[k] = false; MV.ritmo(false); j.vel = j.vg = 0; j.usa = j.sw = 0; if (!MV.Poda.abrir(o)) return; anillo.visible = false; marcas.count = 0; rastreo = 0; }

  // ------------------------------------------------------------ cambio de mundo
  function ponerMundo(m) {
    MV.Poda.cancelar(); if (MV.mundo) { esc.remove(MV.mundo.group); MV.mundo.destruir(); par.forEach(p => p.v = Math.min(p.v, 0.001)); } MV.mundo = m; esc.add(m.group); j.x = m.inicio[0]; j.z = m.inicio[1]; j.y = 0; j.dir = PI; j.vel = j.vg = j.real = 0; MV.ritmo(false); MV.Carril.suelta(); camara.yaw = camara.k = 0; camara.pitch = 0.36; MV.zona = null; orbita = null; rastreo = 0; marcas.count = 0; MV._mk = null; MV.ponerClima(m.clima); if (pet) { pet.x = j.x - 1.4; pet.z = j.z + 0.6; pet.obj = null; } usar = usarTac = false; for (const k in tec) tec[k] = false;
  }
  MV.irVivero = function () { MV.job = null; MV.p.curso = null; ponerMundo(new MV.Vivero()); ponerHerr(); vestir(); MV.ui.mundo(); MV.guardar(); };
  MV.irTrabajo = function (id, curso) {
    const t = MV.trabajoDe(id), reps = MV.p.stats['v' + t.id] || 0, sem = curso ? curso.sem : t.rapido ? 90000 + t.s * 613 + t.z * 7 : t.sitio * 7919 + t.et * 131 + 11 + reps * 104729; if (!curso && !t.rapido) MV.p.stats['v' + t.id] = reps + 1;
    MV.job = { trab: t, bolsa: 0, ganado: 0, fases: 0, rep: !!MV.p.hechos[t.id] }; const g = new MV.Jardin(t, sem); j.herr = (MV.HERR.find(h => g.tot[h.tarea] && g.abierta(h.tarea)) || MV.HERR[0]).id; ponerMundo(g); G.sombra(0, 0, 26); g.actualizar(0.001); MV.job.antes = foto(g);
    if (curso) { g.restaurar(curso); if (curso.extra) ['bolsa', 'ganado', 'fases'].forEach(k => MV.job[k] = curso.extra[k] || 0); const s = MV.HERR.find(h => g.tot[h.tarea] > g.hecho[h.tarea] && g.abierta(h.tarea)); if (s) j.herr = s.id; } vestir(); MV.ui.mundo(); MV.guardar(); if (!curso) MV.ui.inicio(t);
  };
  function foto(g) { // toma la misma vista antes y después del trabajo
    if (MV.sinFoto) return ''; const c = new T.PerspectiveCamera(42, cam.aspect, 0.1, 900), k = Math.max(1, 1.5 / cam.aspect), v = [jug, pet && pet.m].filter(Boolean); v.forEach(m => m.visible = false); c.position.set(g.gx + 2.6, 3.4 + 2.4 * k, g.H / 2 + 3 + 3.5 * k); c.lookAt(g.gx * 0.4, 0.3, -g.H * 0.06); c.updateMatrixWorld(); G.sombra(0, 0, 26); g.ces.sube1(); g.ces.pasto.ver(c);
    marcas.count = 0; anillo.visible = false; const cv = document.createElement('canvas'); cv.width = 800; cv.height = 500; let d = ''; try { G.pintar(c); const s = G.ren.domElement, w = Math.min(s.width, s.height * 1.6), h = w / 1.6; cv.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, 800, 500); d = cv.toDataURL('image/jpeg', 0.85); } catch (e) {} v.forEach(m => m.visible = true); return d;
  }
  MV.terminar = function () {
    const J = MV.job, g = MV.mundo, p = MV.p; if (!J || J.cobrado) return; const av = g.avance(), e = MV.estrellas(av); if (!e) return;
    g.drops.splice(0).forEach(d => { g.group.remove(d.m); MV.ganarSemilla(d.e, true); }); MV.descargar(true); J.cobrado = true; const m = MV.multPago(p), base = Math.round(J.trab.pago * (J.rep ? MV.PAGO_REPETIR : 1)), cal = [0, 0.65, 0.85, 1][e], bruto = Math.round(base * cal), extra = Math.round(bruto * (m - 1)), propina = av >= 0.999 ? Math.round(bruto * 0.1) : 0;
    MV.cobrar(bruto + extra + propina); if (J.trab.rapido) { p.encargos = p.encargos.filter(q => q.s !== J.trab.s); asegurarEncargos(); p.stats.rapidos = (p.stats.rapidos || 0) + 1; MV.contar('rapido', 1); } else { p.hechos[J.trab.id] = Math.max(p.hechos[J.trab.id] || 0, e); if (J.rep) p.repes++; } if (e === 3) MV.contar('perfecto', 1); const xp = Math.round(J.trab.xp * (0.5 + e / 6) * (J.rep ? 0.6 : 1)), sub = MV.darXp(xp);
    const desp = foto(g); p.curso = null; MV.guardar(); MV.audio.fx('final'); petalos(); orbita = { a: 0 };
    MV.ui.resultado({ e, av, bruto, extra, propina, fases: J.fases || 0, desechos: J.ganado, gnomo: J.gnomo || 0, xp, sub, antes: J.antes, desp, trab: J.trab, rep: J.rep });
  };
  MV.abrirSucursal = function () { const p = MV.p, n = MV.nuevaPartida(); ['herr', 'hechos', 'licencias', 'monedas'].forEach(k => p[k] = n[k]); p.equipo = n.equipo; p.sucursales++; p.encargos = []; asegurarEncargos(); MV.irVivero(); MV.audio.fx('final'); petalos(); };
  MV.puedeSucursal = () => !!MV.p.hechos['5-8'];

  // ------------------------------------------------------------ bucle
  function moverJugador(dt) {
    let ix = 0, iz = 0; if (tec.KeyW || tec.ArrowUp) iz -= 1; if (tec.KeyS || tec.ArrowDown) iz += 1; if (tec.KeyA || tec.ArrowLeft) ix -= 1; if (tec.KeyD || tec.ArrowRight) ix += 1; if (pal.id !== null) { ix += pal.dx; iz += pal.dy; }
    let l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; l = 1; } if (l < 0.12) l = ix = iz = 0; const n = MV.p.herr[j.herr], poda = MV.mundo.esJardin && j.herr === 'podadora' && !!mHerr, monta = j.pose === 'monta', x0 = j.x, z0 = j.z; let vr;
    if (poda) vr = MV.Carril.paso(dt, j, { ix, iz, l, dedo: pal.id !== null, vel: MV.paso1(MV.p.equipo.botas, 'podadora', n), ancho: MV.PLATO[n - 1][0], ad: alPlato(), monta, choque });
    else {
      MV.Carril.suelta(); j.atras = false; const cs = Math.cos(camara.yaw), sn = Math.sin(camara.yaw), wx = ix * cs + iz * sn, wz = -ix * sn + iz * cs; if (l) j.rumbo = Math.atan2(wx, wz); if (j.ritmo) { if (!l) l = 1; if (j.rumbo === undefined) j.rumbo = j.dir; } // paso continuo: sigue solo en el último rumbo
      // Se avanza hacia donde mira el cuerpo, frenando un poco en las vueltas cerradas.
      let q = 0; if (l) { q = j.rumbo - j.dir; q = Math.atan2(Math.sin(q), Math.cos(q)); } const vg = MV.clamp(q * 9, -6.5, 6.5); j.vg = (j.vg || 0) + (vg - (j.vg || 0)) * Math.min(1, dt * 14);
      const fr = !l ? 1 : MV.clamp(0.4 + 0.65 * Math.cos(q), 0.25, 1), vMax = MV.paso1(MV.p.equipo.botas, '', n) * l * fr; j.vel += (vMax - j.vel) * Math.min(1, dt * 7); if (j.vel < 0.02) j.vel = 0;
      j.dir += j.vg * dt; j.x += Math.sin(j.dir) * j.vel * dt; j.z += Math.cos(j.dir) * j.vel * dt; choque(j, 0.4); vr = Math.hypot(j.x - x0, j.z - z0) / dt;
    }
    const av = vr; vr = Math.min(j.vel + 0.8, Math.hypot(j.x - x0, j.z - z0) / dt); j.real = (j.real || 0) + (vr - (j.real || 0)) * Math.min(1, dt * 10); if (j.ritmo && j.vel > 0.5 && av < 0.12) { j.topa = (j.topa || 0) + dt; if (j.topa > 0.8) MV.ritmo(false); } else j.topa = 0;
    if (j.y > 0 || j.vy > 0) { j.vy -= 11.5 * dt; j.y = Math.max(0, j.y + j.vy * dt); if (j.y === 0) j.vy = 0; }
    if (j.y === 0) j.ciclo = per.ciclo(j.real * dt * (j.atras ? -1 : 1), j.real); const pp = Math.floor(j.ciclo * 2); if (pp !== j._pp && j.real > 0.6) { j._pp = pp; if (!monta) MV.audio.fx('paso'); }
  }
  MV.ritmo = function (v) { j.ritmo = v === undefined ? !j.ritmo : v; if (j.ritmo) j.rumbo = j.dir; const b = $('#b-ritmo'); if (b) b.setAttribute('aria-pressed', !!j.ritmo); };
  const AD = 1.62, alPlato = () => j.pose === 'monta' ? mHerr.userData.h.ad : AD; // distancia del jugador al plato de corte
  MV.herramientaAd = alPlato;
  function trabajar(dt) {
    const g = MV.mundo; if (!g.esJardin || MV.job.cobrado) { MV.audio.motor(0, 0); anillo.visible = false; return; }
    const h = MV.herr[j.herr], n = MV.p.herr[j.herr], fx = Math.sin(j.dir), fz = Math.cos(j.dir), act = usar || usarTac || toque, D = mHerr && mHerr.userData.h, chorro = h.id === 'regadera' || h.id === 'semillas' && n === 5 || h.id === 'semillas' && n === 6; j.enf -= dt; toque = false; let trab = 0; if (!D) return;
    if (h.modo === 'suelo') {
      const pl = h.id === 'podadora' ? MV.PLATO[n - 1] : null, R = MV.alcance(h.id, n), ad = pl ? alPlato() : h.id === 'regadera' || h.id === 'rastrillo' && n > 3 ? 1.2 + R * 0.55 : 0.9 + R * 0.35, x = j.x + fx * ad, z = j.z + fz * ad, c = pl ? g.podar(x, z, fx, fz, pl[0], pl[1]) : g.suelo(h.id, x, z, R, fx, fz);
      if (c >= 1) { MV.audio.fx({ podadora: 'corte', rastrillo: 'hojas', semillas: 'hojas', regadera: 'agua' }[h.id]); trab = 1; }
      j.lata = (j.lata || 0) - dt; j.riega = Math.max(0, (j.riega || 0) - dt); if (c >= 1 || act || h.id === 'regadera' && j.vel > 0.5 && g.abierta('riego')) j.riega = 0.35;
      if (j.lata < 0 && j.riega > 0 && (chorro && D.chorro || D.sopla)) { j.lata = 0.03; _p.set(...(D.chorro || [0, -0.02, 0.8])); jug.updateMatrixWorld(true); mHerr.localToWorld(_p); const v = 2.2 + n * 0.45; if (h.id === 'regadera') { MV.part.emite(_p.x, _p.y, _p.z, '', n < 3 ? 5 : 6 + n, 0.5 + n * 0.12, [fx * v * (n < 3 ? 0.45 : 1), fz * v * (n < 3 ? 0.45 : 1), n < 3 ? 0.3 : 0.7], 2); MV.audio.agua(1); } else if (h.id === 'semillas') MV.part.emite(_p.x, _p.y, _p.z, '#8fae5c', 3, 0.7, [fx * v, fz * v]); else if (Math.random() < 0.4) MV.part.emite(_p.x, 0.12, _p.z, '#a89a6a', 1, 0.6, [fx * v * 1.6, fz * v * 1.6], 1); }
      anillo.visible = true; anillo.position.set(x, 0.05, z); anillo.scale.setScalar(R); anillo.material.opacity = 0.16; if (c > 0) trab = 1; if (pl || !g.abierta(h.tarea)) anillo.visible = false;
    } else {
      const o = g.objetivo(h.id, j.x + fx * 0.4, j.z + fz * 0.4, 1.25 + n * 0.08); j.obj = o; anillo.visible = !!o; if (o) { anillo.position.set(o.x, (o.y || 0) + 0.06, o.z); anillo.scale.setScalar(o.r + 0.35 + Math.sin(MV.uni.t.value * 6) * 0.05); anillo.material.opacity = 0.55; }
      if (j.pend && j.sw < 0.46) { if (j.pend[0].hp > 0 && g.objs.includes(j.pend[0])) g.golpe(...j.pend); j.pend = null; }
      if (h.id === 'tijeras' && MV.p.ajustes.detalle) { if (act && o && g.abierta(h.tarea)) { darForma(o); return; } if (act && !g.abierta(h.tarea)) MV.ui.cerrada(h.tarea); MV.audio.motor(0, 0); return; }
      if ((act || MV.p.ajustes.auto && o) && j.enf <= 0) { j.enf = MV.CADENCIA[n - 1]; j.sw = 1; if (o) { const d = Math.atan2(o.x - j.x, o.z - j.z), q = d - j.dir; if (j.vel < 1) j.dir += Math.atan2(Math.sin(q), Math.cos(q)); if (n > 3) g.golpe(o, MV.potencia(n)); else j.pend = [o, MV.potencia(n)]; } } trab = act || j.sw > 0 ? 1 : 0; if (act && !g.abierta(h.tarea)) MV.ui.cerrada(h.tarea);
    }
    j.usa = Math.max(0, (j.usa || 0) - dt); if (trab) j.usa = 0.3; const mot = h.id === 'podadora' && n > 1 ? 62 + n * 7 : n > 3 && h.id !== 'regadera' && h.id !== 'semillas' && !(h.id === 'azadon' && n < 5) ? 95 + n * 9 : 0; MV.audio.motor(mot && (h.id === 'podadora' ? j.vel > 0.6 : trab || h.id === 'rastrillo' && j.vel > 0.6) ? mot : 0, trab ? 1 : 0.2);
  }
  function animar(dt) {
    const n = MV.p.herr[j.herr], D = mHerr && mHerr.userData.h; jug.position.set(j.x, j.y, j.z); jug.rotation.y = j.dir; j.sw = Math.max(0, j.sw - dt * (n > 3 && j.herr !== 'azadon' ? 5 : 1 / Math.max(0.3, MV.CADENCIA[n - 1] * 0.92)));
    // lista: la herramienta sube a posición de trabajo cuando hay algo que hacer y baja al costado de camino
    j.lista = j.usa > 0 || j.sw > 0 || j.obj && j.vel < 2 ? 0.8 : Math.max(0, (j.lista || 0) - dt); j.lleva = MV.clamp((j.lleva || 0) + (j.lista > 0 ? -dt * 5 : dt * 2.6), 0, 1); j.ag = (j.ag || 0) + ((D && D.aG && j.lista > 0.4 && j.vel < 1 ? 1 : 0) - (j.ag || 0)) * Math.min(1, dt * 8);
    MV.Gente.usar(per, mHerr, { vel: j.real || 0, t: MV.uni.t.value, paso: j.ciclo || 0, w: j.sw, usa: j.usa > 0, riega: j.riega > 0, lleva: j.lleva, agacha: j.ag, mira: j.obj && j.vel < 1 ? [0.3, 0] : undefined });
  }
  function moverMascota(dt) {
    if (!pet) return; const g = MV.mundo, d = pet.d; pet.t -= dt; let tx = j.x - Math.sin(j.dir) * 1.8 + 0.7, tz = j.z - Math.cos(j.dir) * 1.8, cerca = 0.5;
    if (g.esJardin && d.tarea && !MV.job.cobrado && g.abierta(d.tarea) && g.tot[d.tarea] > g.hecho[d.tarea]) {
      if (!pet.obj && pet.t <= 0) { pet.t = 0.5; pet.obj = buscar(g, d.tarea); }
      if (pet.obj) { const o = pet.obj; tx = o.x; tz = o.z; cerca = o.o ? 0.7 : 0.35; if (o.o ? !(d.tarea === 'riego' ? o.o.est === 1 : o.o.hp > 0) : !vigente(g, d.tarea, o.k)) pet.obj = null; else if (Math.hypot(tx - pet.x, tz - pet.z) < cerca + 0.25 && pet.t <= 0) { const n = MV.p.herr[MV.TAREAS[d.tarea].h]; pet.t = 0.55; pet.pica = 1; if (d.tarea === 'maleza') g.golpe(o.o, MV.potencia(n) * 0.8); else { d.tarea === 'pasto' ? g.podar(o.x, o.z, 0, 1, 0.72, 0.72) : g.suelo(MV.TAREAS[d.tarea].h, pet.x, pet.z, 1.05, 0, 1); pet.obj = null; } } }
    }
    const dx = tx - pet.x, dz = tz - pet.z, q = Math.hypot(dx, dz); if (q > 14) { pet.x = j.x - 1; pet.z = j.z; } const v = q > cerca ? Math.min(pet.obj ? 5 : 8, q * 3) : 0; if (v) { pet.x += dx / q * v * dt; pet.z += dz / q * v * dt; const a = Math.atan2(dx, dz), w = a - pet.dir; pet.dir += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9); }
    const b = { x: pet.x, z: pet.z }; choque(b, 0.3); pet.x = b.x; pet.z = b.z; pet.pica = Math.max(0, (pet.pica || 0) - dt * 3); const t = MV.uni.t.value, he = pet.m.userData.helices; if (he) { pet.m.position.set(pet.x, 2.1 + Math.sin(t * 1.7) * 0.08, pet.z); pet.m.rotation.set(Math.min(0.3, v * 0.04), pet.dir, Math.sin(t * 1.3) * 0.03); he.forEach((h, i) => h.rotation.y += dt * (i % 2 ? 45 : -45)); } else { pet.m.position.set(pet.x, Math.random() * 0.003 * Math.min(1, v), pet.z); pet.m.rotation.set(Math.sin(pet.pica * PI) * 0.05, pet.dir, 0); }
  }
  function vigente(g, t, k) { const y = g.tipo[k]; return t === 'pasto' ? y === 1 : t === 'hojas' ? !!g.hoja[k] : t === 'riego' ? y === 4 : false; }
  function buscar(g, t) { let m = null, d = 1e9; if (t === 'maleza' || t === 'riego') g.objs.forEach(o => { if (t === 'maleza' ? o.k === 'maleza' && o.hp > 0 : o.k === 'flor' && o.est === 1) { const q = Math.hypot(o.x - pet.x, o.z - pet.z); if (q < d) { d = q; m = { x: o.x, z: o.z, o: t === 'riego' ? null : o, k: -1 }; if (t === 'riego') m = { x: o.x, z: o.z, o }; } } }); if (t !== 'maleza') for (let k = 0; k < g.N; k++) if (vigente(g, t, k)) { const x = g.cx(k), z = g.cz(k), q = Math.hypot(x - pet.x, z - pet.z) + Math.random() * 0.5; if (q < d) { d = q; m = { x, z, k }; } } return m; }

  const _o = new T.Vector3(), _d = new T.Vector3();
  function moverCamara(dt) {
    const m = MV.mundo; if (orbita) { orbita.a += dt * (calmado ? 0 : 0.11); const a = Math.sin(orbita.a) * 0.42, R = m.H / 2 + (cam.aspect < 0.8 ? 10 : 6.5); cam.position.set(m.gx * 0.5 + Math.sin(a) * R, cam.aspect < 0.8 ? 5.2 : 3.6, Math.cos(a) * R); cam.lookAt(m.gx * 0.5, 1.1, -m.H * 0.08); cam.updateMatrixWorld(); if (m.copas) m.copas.forEach(t => t.userData.hojas.material.userData.fade.value = 0); return; }
    let d = camara.d * (j.pose === 'monta' ? 1.18 : 1) * (cam.aspect < 0.8 ? 1.12 : 1), pit = camara.pitch; const poda = corriendo && m.esJardin && j.herr === 'podadora' && !!mHerr; camara.k += ((poda ? 1 : 0) - camara.k) * Math.min(1, dt * 3.5); _o.set(j.x, j.y * 0.4 + 1.3, j.z);
    if (poda) { const y = MV.Carril.cuarto(camara.yaw); if (!Object.keys(ded).length) camara.yaw += (y - camara.yaw) * Math.min(1, dt * 5); } // podando, la cámara queda quieta, derecha y un poco más alta
    if (camara.k > 0.002) { const k = camara.k, a = poda ? camara.a = alPlato() : camara.a || 0; _o.x += Math.sin(j.dir) * a * k; _o.z += Math.cos(j.dir) * a * k; _o.y -= 0.35 * k; pit = MV.lerp(pit, Math.max(pit, 0.66), k); d *= 1 + 0.24 * k; }
    _d.set(Math.sin(camara.yaw) * Math.cos(pit), Math.sin(pit), Math.cos(camara.yaw) * Math.cos(pit));
    const b = m.casaBox; if (b) { let t0 = 0, t1 = d; const lo = [b[0] - 0.3, 0, b[1] - 0.3], hi = [b[2] + 0.3, b[4], b[3] + 0.3], O = [_o.x, _o.y, _o.z], D = [_d.x, _d.y, _d.z]; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-5) { if (O[i] < lo[i] || O[i] > hi[i]) t1 = -1; continue; } const a = (lo[i] - O[i]) / D[i], c = (hi[i] - O[i]) / D[i]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t0 < t1 && t0 > 0.1) d = Math.max(1.6, t0 - 0.2); }
    camara.dA += (d - camara.dA) * Math.min(1, dt * (d < camara.dA ? 14 : 4)); cam.position.copy(_o).addScaledVector(_d, camara.dA); if (cam.position.y < 0.35) cam.position.y = 0.35; cam.lookAt(_o); cam.updateMatrixWorld();
    if (m.copas) m.copas.forEach(t => { // la copa entre la cámara y tú se desvanece
      const c = cam.position, f = t.userData.hojas.material.userData.fade, tapa = [0, camara.k > 0.3 ? camara.a : 0].some((a, i) => { if (i && !a) return false; const bx = j.x + Math.sin(j.dir) * a - c.x, bz = j.z + Math.cos(j.dir) * a - c.z, L = bx * bx + bz * bz || 1, u = MV.clamp(((t.position.x - c.x) * bx + (t.position.z - c.z) * bz) / L, 0, 0.92), q = Math.hypot(c.x + bx * u - t.position.x, c.z + bz * u - t.position.z), y = c.y + (1.3 - c.y) * u; return q < t.userData.R * 0.95 && y > t.userData.alto * 0.16; }); f.value += ((tapa ? 0.86 : 0) - f.value) * Math.min(1, dt * 8); if (f.value < 0.01) f.value = 0; });
  }
  let lentos = 0, cuadros = 0, hudT = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro); if (document.hidden) return; const real = (ahora - reloj) / 1000; reloj = ahora; const dt = Math.min(0.05, Math.max(0.001, real)); MV.paso(dt); G.pintar();
    if (corriendo && MV.p.ajustes.calidad === 'auto' && real < 0.5) { cuadros++; if (real > 0.029) lentos++; if (cuadros > 90) { if (lentos > 55 && paso < PASOS().length - 1) { paso++; ajustar(); } cuadros = lentos = 0; } }
  }
  MV.paso = function (dt) {
    const U = MV.uni; U.t.value += dt; U.jug.value.set(j.x, 0, j.z); const m = MV.mundo; if (!m) return; pausado = !!MV.ui.abierto;
    const PO = MV.Poda; if (PO.activa) { if (!pausado) PO.paso(dt, tec); j.vel = 0; j.real = 0; } else if (corriendo && !pausado && !orbita && PO.f < 0.3) { moverJugador(dt); trabajar(dt); } else { j.vel *= 0.8; MV.audio.motor(0, 0); }
    animar(dt); if (corriendo) moverMascota(dt); moverCamara(dt); PO.camara(dt); if (corriendo) { jug.visible = PO.f < 0.35; if (pet) pet.m.visible = PO.f < 0.35; } m.actualizar(dt); particulas(dt); G.sombra(orbita ? 0 : j.x, orbita ? 0 : j.z, orbita ? 26 : PO.activa ? 9 : 19); MV.audio.tic(MV.clima);
    if (lluvia.visible) { lluvia.position.set(cam.position.x, -(U.t.value * 13 % 7), cam.position.z); }
    if (corriendo) {
      let z = null, md = 1e9; if (!MV.ui.abierto && !orbita && !PO.activa) { for (const q of m.zonas) { const d = Math.hypot(q.x - j.x, q.z - j.z); if (d < q.r && d < md) { md = d; z = q; } } if (!z && m.esJardin && j.herr === 'tijeras' && j.obj && j.obj.hp > 0 && MV.p.ajustes.detalle && m.abierta('arbustos')) z = { id: 'poda', t: 'Dar forma', o: j.obj }; } MV.zona = z;
      if (rastreo > 0) { rastreo -= dt; if (Math.floor(rastreo * 3) !== MV._rk) { MV._rk = Math.floor(rastreo * 3); marcar(); } const l = MV._mk || []; marcas.count = rastreo > 0 ? l.length : 0; for (let i = 0; i < marcas.count; i++) { _ma.compose(_p.set(l[i][0], l[i][1] + Math.sin(U.t.value * 4 + i) * 0.07, l[i][2]), _q.setFromEuler(_e.set(0, U.t.value * 2, 0)), _s.set(1, 1, 1)); marcas.setMatrixAt(i, _ma); } marcas.instanceMatrix.needsUpdate = true; } else marcas.count = 0;
      hudT -= dt; if (hudT < 0) { hudT = 0.12; MV.ui.vivo(); } ultG += dt; if (ultG > 12) { ultG = 0; MV.guardar(); }
    }
  };
  MV.proyecta = function (x, y, z) { _p.set(x, y, z).project(cam); return _p.z > 1 ? null : [(_p.x + 1) / 2 * innerWidth, (1 - _p.y) / 2 * innerHeight]; };
  MV.ocultarJugador = () => { jug.visible = false; if (pet) pet.m.visible = false; anillo.visible = false; marcas.count = 0; };
  MV.info = () => G.ren.info.render; MV.camara = camara; MV.orbitar = a => orbita = a ? { a: 0 } : null;

  // ------------------------------------------------------------ arranque
  MV.empezar = function (nueva) { MV.audio.iniciar(); corriendo = true; orbita = null; document.body.classList.add('jugando'); if (nueva) { MV.p = MV.nuevaPartida(); preparar(); MV.irTrabajo('0-0'); } else if (MV._curso && MV.trabajoDe(MV._curso.id)) MV.irTrabajo(MV._curso.id, MV._curso); else MV.irVivero(); MV._curso = null; };
  // Prepara la portada: un jardín a medio hacer del mundo más reciente.
  function portada() {
    const z = MV.zonaMax(), jd = new MV.Jardin(MV.trabajo(z, z ? 1 : 3), 4 + z); jd.gnomo.visto = true; MV.mundo = jd; esc.add(jd.group); jd.clima = z === 1 || z === 4 ? 'tarde' : 'sol'; MV.ponerClima(jd.clima); j.x = jd.gx + 1.2; j.z = jd.H * 0.2; j.dir = 0.5; j.herr = 'podadora';
    const q = ['contar', 'tareaLista', 'faseLista', 'desecho'], v = q.map(k => MV[k]), fx = MV.audio.fx, em = MV.part.emite; q.forEach(k => MV[k] = () => {}); MV.audio.fx = MV.part.emite = () => {}; jd.soltar = () => {}; jd.abierta = () => true;
    for (let x = -jd.W / 2; x < j.x + 0.4; x += 0.5) for (let q = -jd.H / 2; q < jd.H / 2; q += 0.4) jd.podar(x, q, 0, Math.floor((x + 40) / 1.3) % 2 ? 1 : -1, 0.6, 0.6); jd.objs.forEach(o => { if (o.x < j.x && o.k === 'arbusto') jd.golpe(o, 1e9); if (o.x < j.x && o.k === 'maleza') { o.hp = 0; o.m.visible = false; } }); q.forEach((k, i) => MV[k] = v[i]); MV.audio.fx = fx; MV.part.emite = em; vestir(); orbita = { a: 0.6 };
  }
  MV.iniciar = async function () {
    const g = MV.cargar(), av = f => { $('#carga').style.width = Math.round(f * 100) + '%'; }; MV.hayPartida = !!g; MV.p = g || MV.nuevaPartida(); MV._curso = MV.p.curso; preparar();
    try { await G.cargar(f => av(f * 0.85)); iniciarEscena(); } catch (e) { $('#carga-t').textContent = /cargar/.test(e.message) ? 'No se pudieron descargar los gráficos. Revisa tu conexión y vuelve a abrir el juego.' : 'Tu navegador no pudo iniciar los gráficos 3D (WebGL). Actívalos o prueba con otro navegador.'; console.error(e); return; }
    await Promise.all(MV.PERSONAJES.map(q => MV.Gente.cargar(q.id))); av(0.95); await new Promise(r => setTimeout(r, 30)); MV.ui.iniciar(); controles(); if (MV.sinFoto) vestir(); else portada(); av(1);
    $('#cargando').hidden = true; MV.ui.portada(); reloj = performance.now(); requestAnimationFrame(cuadro);
  };
})();
