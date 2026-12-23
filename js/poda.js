/* Mano Verde · poda detallada: la cámara se acerca a un arbusto y se le da forma recortando rama por rama.
   No se puede fallar: se corta lo que sobresale hasta que aparece la figura elegida. */
(function () {
  'use strict';
  const T = THREE, G = MV.G, P = MV.Pl, V = (x, y, z) => new T.Vector3(x, y, z), $ = s => document.querySelector(s), sua = t => t * t * (3 - 2 * t);
  const A = MV.Poda = { activa: false, f: 0 }, FIN = 0.07, fino = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S = null; // sesión: o arbusto, opc formas, dist y rumbo de cámara, giro del arbusto, puntero, herramienta
  const FIG = { bola: '<circle cx="12" cy="12" r="8"/>', cubo: '<rect x="4.500" y="4.500" width="15" height="15"/>', cono: '<path d="M12 3l7.500 17.500h-15z"/>', domo: '<path d="M3.500 18a8.500 8.500 0 0117 0z"/>', nube: '<circle cx="8" cy="16" r="4"/><circle cx="16" cy="12.500" r="4"/><circle cx="10" cy="6.500" r="3.500"/>', pisos: '<ellipse cx="12" cy="17.500" rx="8" ry="3.500"/><ellipse cx="12" cy="11" rx="6" ry="3"/><ellipse cx="12" cy="5.500" rx="4" ry="2.500"/>', maceta: '<circle cx="12" cy="8.500" r="6"/><path d="M8 16h8l-1.200 5.500H9.200z"/>', pajaro: '<path d="M3 13c3 5 10 6 14 1l1-6 3-1-3-3c-3-1-4 1-4 4-3 2-7 2-11 5z"/>', hortensia: '<path d="M3 17c-1-6 4-11 9-11s10 5 9 11z"/>' };

  A.abrir = function (o) {
    const g = MV.mundo, u = o.m.userData; if (S || !u.ret || o.hp <= 0) return false; const n = MV.p.herr.tijeras, cam = G.cam, j = MV.j;
    S = { o, g, n, fase: u.ret.quedan === u.ret.n ? 'elige' : 'poda', giro: o.m.rotation.y, meta: o.m.rotation.y, pitch: 0.42, px: innerWidth / 2, py: innerHeight / 2, ax: null, abajo: false, gira: null, t: 0, sn: 0, w: 0, p: V(o.x, 1, o.z), quieto: 0, punt: null }; A.activa = true; A.f = Math.max(A.f, 0.001);
    S.opc = [...new Set([o.sug, 'bola', 'cubo', 'cono'])]; medir(); S.yaw = rumbo(Math.atan2(j.x - o.x, j.z - o.z)); S.h = MV.M.herramienta('tijeras', n); S.h.visible = false; G.esc.add(S.h); guia(); document.body.classList.add('podando'); interfaz(); MV.audio.fx('clic'); MV.ui.palanca(null); return true;
  };
  function medir() { const o = S.o, al = P.altoF[o.forma] || 1.2, t = Math.tan(G.cam.fov * Math.PI / 360), as = G.cam.aspect; S.al = al; S.dist = Math.max((al / 2 + 0.44) / t, (as < 0.8 ? 0.94 : 1.1) / (t * as)) + 0.3; }
  // busca un ángulo despejado, lo más cerca posible de donde ya estabas mirando
  function rumbo(a0) {
    const o = S.o, g = S.g, b = g.casaBox; let mejor = a0, mp = 1e9; for (let k = 0; k < 16; k++) { const s = (k % 2 ? 1 : -1) * Math.ceil(k / 2), a = a0 + s * Math.PI / 8, dx = Math.sin(a), dz = Math.cos(a), D = S.dist; let p = Math.abs(s);
      for (let i = 1; i <= 6; i++) { const x = o.x + dx * D * i / 6, z = o.z + dz * D * i / 6; if (b && x > b[0] - 0.4 && x < b[2] + 0.4 && z > b[1] - 0.4 && z < b[3] + 0.4) p += 20; for (const q of g.objs) if (q !== o && (q.k === 'arbusto' || q.k === 'arbol') && Math.hypot(q.x - x, q.z - z) < 0.85) p += 4; for (const q of g.circ) if (q[2] < 0.6 && Math.hypot(q[0] - x, q[1] - z) < 0.5) p += 4; } if (Math.abs(o.x + dx * D) > g.W / 2 || Math.abs(o.z + dz * D) > g.H / 2) p += 3.5; if (p < mp) { mp = p; mejor = a; } } return mejor;
  }
  function guia() { if (S.guia) { S.guia.parent && S.guia.parent.remove(S.guia); G.liberar(S.guia); } S.guia = P.guia(S.o.forma); S.o.m.add(S.guia); S.o.m.userData.ret.resalta(true); }
  A.forma = function (f) { if (!S || S.fase !== 'elige' || f === S.o.forma) return; S.guia.parent.remove(S.guia); S.g.rehacer(S.o, f); medir(); guia(); interfaz(); MV.audio.fx('clic'); };
  A.girar = d => { if (S) { S.meta += d; S.quieto = -1.5; } };

  // ---- interfaz
  function interfaz() {
    const e = $('#poda'), o = S.o; e.hidden = false; e.innerHTML = '<div id="poda-sup"><div><b>Dale forma al arbusto</b><span id="poda-t"></span><span class="barra"><span id="poda-v"></span></span></div><button class="bt claro" id="poda-x">Salir</button></div>' + (S.fase === 'elige' ? '<div id="poda-f" role="radiogroup" aria-label="Forma">' + S.opc.map(f => '<button role="radio" aria-checked="' + (f === o.forma) + '" data-f="' + f + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round">' + (FIG[f] || FIG.bola) + '</svg><span>' + P.FORMAS_N[f] + '</span>' + (f === o.sug ? '<em>Pedida</em>' : '') + '</button>').join('') + '</div>' : '') + '<button id="poda-i" aria-label="Girar a la izquierda"><svg viewBox="0 0 24 24"><path d="M9 5L4 9.500 9 14M4.500 9.500H14a5.500 5.500 0 010 11h-3" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button id="poda-d" aria-label="Girar a la derecha"><svg viewBox="0 0 24 24"><path d="M15 5l5 4.500-5 4.500M19.500 9.500H10a5.500 5.500 0 000 11h3" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    $('#poda-x').onclick = A.salir; $('#poda-i').onclick = () => A.girar(-0.9); $('#poda-d').onclick = () => A.girar(0.9); const f = $('#poda-f'); if (f) f.onclick = q => { const b = q.target.closest('button'); if (b) A.forma(b.dataset.f); }; avance();
  }
  function avance() { const r = S.o.m.userData.ret, a = S.fase === 'fin' ? 1 : Math.min(1, (1 - r.quedan / r.n) / (1 - FIN)); S.av = a; const v = $('#poda-v'); if (!v) return; v.style.width = a * 100 + '%'; $('#poda-t').textContent = S.fase === 'fin' ? 'Quedó ' + (S.o.forma === S.o.sug ? 'como lo pidieron' : 'a tu manera') : S.fase === 'elige' ? 'Elige una forma y pasa las tijeras sobre lo que sobresale' : a > 0.02 && a < 0.3 ? 'Arrastra fuera del arbusto para girarlo' : Math.floor(a * 100) + ' %'; }

  // ---- entrada: dentro del arbusto se corta, fuera se gira
  A.baja = function (e) { if (!S || S.punt !== null) return; S.punt = e.pointerId; S.px = e.clientX; S.py = e.clientY; if (e.button === 2 || S.fase === 'fin' || !sobre(S.px, S.py, e.pointerType === 'touch' ? 34 : 12)) S.gira = [e.clientX, e.clientY]; else { S.abajo = true; S.ax = null; S.sn = 0; } };
  A.mueve = function (e) { if (!S) return; if (S.punt === null) { if (e.pointerType !== 'touch') { S.px = e.clientX; S.py = e.clientY; } return; } if (e.pointerId !== S.punt) return; S.px = e.clientX; S.py = e.clientY; if (S.gira) { S.meta += (e.clientX - S.gira[0]) * 0.009; S.pitch = MV.clamp(S.pitch + (e.clientY - S.gira[1]) * 0.005, 0.02, 1.05); S.gira = [e.clientX, e.clientY]; S.quieto = -1.5; } };
  A.sube = function (e) { if (S && e.pointerId === S.punt) { S.punt = null; S.abajo = false; S.gira = null; S.ax = null; } };

  const _p = V(), _n = V(), _c = V(), _m = new T.Matrix4(), _q = new T.Quaternion(), _d = V();
  const escala = () => innerHeight / 2 / Math.tan(G.cam.fov * Math.PI / 360) / S.dist; // pixeles por metro a la distancia del arbusto
  // recorre los retoños que se ven de frente y su posición en pantalla
  function cada(f, todos) { const o = S.o, r = o.m.userData.ret, M = o.m.matrixWorld; o.m.updateMatrixWorld(true); for (let i = 0; i < r.n; i++) { if (!todos && !r.vivo[i]) continue; _p.copy(r.p[i]).applyMatrix4(M); _n.copy(r.nn[i]).transformDirection(M); _c.subVectors(G.cam.position, _p).normalize(); const de = _n.dot(_c); const w = _d.copy(_p).project(G.cam); f(i, (w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight, de); } }
  function sobre(x, y, mar) { let d = 1e9, b = null; cada((i, a, c, de) => { if (de < -0.1) return; const q = Math.hypot(a - x, c - y); if (q < d) { d = q; b = i; } }, true); S.cerca = b; return d < MV.RADIO_TIJERA[S.n - 1] * escala() + mar; }
  function corta(x, y) {
    const r = S.o.m.userData.ret, R = Math.max(MV.RADIO_TIJERA[S.n - 1] * escala(), MV.tactil ? 24 : 16), l = []; cada((i, a, c, de) => { if (de > -0.25 && Math.hypot(a - x, c - y) < R) l.push(i); }); if (!l.length) return 0;
    if (S.fase === 'elige') { S.fase = 'poda'; interfaz(); } l.forEach((i, k) => { r.vivo[i] = 0; if (k < 7) { _p.copy(r.p[i]).applyMatrix4(S.o.m.matrixWorld); MV.part.emite(_p.x, _p.y, _p.z, k % 2 ? '#a9c26b' : '#86a653', 2, 1.1, null, 1); } }); r.actualiza(); S.o.hp = Math.max(0.01, S.o.hp0 * r.quedan / r.n); if (1 - r.quedan / r.n >= 0.95 * (1 - FIN)) lista(); else avance(); return l.length; // al 95 % se completa solo
  }
  A.corta = (x, y) => S && S.fase !== 'fin' ? corta(x, y) : 0;
  function lista() {
    const o = S.o, r = o.m.userData.ret; for (let i = 0; i < r.n; i += 2) if (r.vivo[i]) { _p.copy(r.p[i]).applyMatrix4(o.m.matrixWorld); MV.part.emite(_p.x, _p.y, _p.z, '#a9c26b', 2, 1.3, null, 1); } S.fase = 'fin'; S.t = 0; S.abajo = false; S.o.m.remove(S.guia); G.liberar(S.guia); S.guia = null; S.g.podado1(o); avance();
    if (o.forma === o.sug && MV.job) { const v = Math.max(1, Math.round(MV.job.trab.pago * 0.015)); MV.cobrar(v); MV.ui.flotante('+$' + MV.dinero(v), o.x, S.al + 0.3, o.z, '#5b4a1c'); }
  }
  A.salir = function () { if (!S) return; const s = S; S = null; A.activa = false; s.o.m.userData.ret.resalta(false); if (s.guia) { s.guia.parent && s.guia.parent.remove(s.guia); G.liberar(s.guia); } G.esc.remove(s.h); MV.M.liberar(s.h); $('#poda').hidden = true; document.body.classList.remove('podando'); MV.audio.motor(0, 0); A.sale = s; if (MV.p) MV.guardar(); };
  A.cancelar = function () { A.salir(); A.f = 0; A.sale = null; };

  A.paso = function (dt, tec) {
    if (!S) return; if (S.g !== MV.mundo) { A.cancelar(); return; } S.t += dt; const o = S.o, el = S.n > 3, r = o.m.userData.ret;
    if (tec.KeyA || tec.ArrowLeft) A.girar(-dt * 1.9); if (tec.KeyD || tec.ArrowRight) A.girar(dt * 1.9); if (tec.KeyW || tec.ArrowUp) S.pitch = Math.min(1.05, S.pitch + dt * 0.8); if (tec.KeyS || tec.ArrowDown) S.pitch = Math.max(0.02, S.pitch - dt * 0.8);
    if (S.fase === 'fin') { S.meta += dt * (fino ? 0 : 0.7); if (S.t > 2) { A.salir(); return; } }
    else if (!S.abajo && !S.gira) { // sin nada que cortar enfrente, el arbusto gira solo hacia lo que falta
      S.quieto += dt; if (S.quieto > 0.7 && S.fase === 'poda') { S.quieto = 0; let v = 0; cada((i, a, c, de) => { if (de > 0.15) v++; }); if (v < Math.max(3, r.quedan * 0.12)) { let x = 0, z = 0, mb = -1; for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2, sx = Math.sin(an), cz = Math.cos(an); let c = 0; for (let i = 0; i < r.n; i++) if (r.vivo[i] && r.nn[i].x * sx + r.nn[i].z * cz > 0.4) c++; if (c > mb) { mb = c; x = an; } } z = S.yaw - x - S.meta; S.meta += Math.atan2(Math.sin(z), Math.cos(z)); } }
    } else S.quieto = 0;
    const pi = o.m.rotation.y; o.m.rotation.y += (S.meta - o.m.rotation.y) * Math.min(1, dt * 7); const gi = Math.abs(o.m.rotation.y - pi) / dt;
    // tijeras: cada chasquido corta alrededor de la punta; las eléctricas cortan sin parar
    let c = 0; if (S.abajo) { if (el) { const ax = S.ax === null ? S.px : S.ax, ay = S.ax === null ? S.py : S.ay, l = Math.hypot(S.px - ax, S.py - ay), n = Math.min(8, 1 + Math.floor(l / 14)); for (let i = 1; i <= n && S && S.fase !== 'fin'; i++) c += corta(ax + (S.px - ax) * i / n, ay + (S.py - ay) * i / n); S.ax = S.px; S.ay = S.py; S.w = 1; } else { S.sn -= dt; if (S.sn <= 0) { S.sn = [0.2, 0.17, 0.14][S.n - 1]; S.w = 1; if (S.ax !== null && Math.hypot(S.px - S.ax, S.py - S.ay) > 18) c += corta((S.px + S.ax) / 2, (S.py + S.ay) / 2); if (S && S.fase !== 'fin') c += corta(S.px, S.py); S.ax = S.px; S.ay = S.py; MV.audio.fx('tijera'); } } }
    if (!S) return; if (el) MV.audio.motor(S.abajo ? 95 + S.n * 9 : 0, c ? 1 : 0.35); S.w = Math.max(0, S.w - dt * 6.5);
    if (S.guia) S.guia.userData.m.uniforms.uA.value = (S.fase === 'elige' ? 1.25 : 0.85) * (0.9 + 0.1 * Math.sin(MV.uni.t.value * 2.4)) * MV.clamp(A.f * 2 - 1, 0, 1) * (MV.clima === 'noche' ? 0.6 : 1);
    // herramienta: la punta sigue al puntero sobre la superficie
    const h = S.h; h.visible = A.f > 0.75 && S.fase !== 'fin' && !S.gira && gi < 6; if (!h.visible) return; sobre(S.px, S.py, 0); const cam = G.cam; if (S.cerca !== null) { _p.copy(r.p[S.cerca]).applyMatrix4(o.m.matrixWorld); const z = _p.clone().project(cam).z; _p.set(S.px / innerWidth * 2 - 1, 1 - S.py / innerHeight * 2, z).unproject(cam); S.p.lerp(_p, Math.min(1, dt * 22)); }
    const D = h.userData.h; if (D.k) D.k(h, S.w, { vel: 0, t: MV.uni.t.value, usa: S.abajo }); const ej = cam.matrixWorld.elements, de = V(ej[0], ej[1], ej[2]), up = V(ej[4], ej[5], ej[6]), ad = V(-ej[8], -ej[9], -ej[10]), z = ad.multiplyScalar(0.62).addScaledVector(de, -0.62).addScaledVector(up, 0.5).normalize(), y = up.clone().addScaledVector(de, 0.35).addScaledVector(z, 0).normalize(), x = V().crossVectors(y, z).normalize(); y.crossVectors(z, x); h.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, z)); h.position.copy(S.p).addScaledVector(z, el ? -0.62 : -0.24); if (S.abajo && el) h.position.x += (Math.random() - 0.5) * 0.005;
  };
  // Mezcla la cámara normal con la de poda; al salir regresa suavemente
  A.camara = function (dt) {
    const s = S || A.sale; if (!s) return; A.f = MV.clamp(A.f + (S ? dt * 1.35 : -dt * 1.7), 0, 1); if (!S && A.f <= 0) { A.sale = null; return; } const cam = G.cam, k = sua(A.f), o = s.o, cp = Math.cos(s.pitch), cy = s.al / 2 + (cam.aspect < 0.8 ? -0.12 : -0.05); if (S) { const m = s.dist; medir(); s.dist = m + (s.dist - m) * Math.min(1, dt * 4); }
    _p.set(o.x + Math.sin(s.yaw) * cp * s.dist, Math.max(0.35, cy + Math.sin(s.pitch) * s.dist), o.z + Math.cos(s.yaw) * cp * s.dist); _m.lookAt(_p, _c.set(o.x, cy, o.z), V(0, 1, 0)); _q.setFromRotationMatrix(_m); cam.position.lerp(_p, k); cam.quaternion.slerp(_q, k); cam.updateMatrixWorld();
  };
  // punto en pantalla del retoño visible más cercano a (x, y); null si de este lado ya no queda nada
  A.falta = function (x, y) { let d = 1e9, m = null; if (S) cada((i, a, c, de) => { const q = Math.hypot(a - x, c - y); if (de > -0.12 && q < d) { d = q; m = [a, c]; } }); return m; };
  A.estado = () => S && { fase: S.fase, av: S.av, forma: S.o.forma, sug: S.o.sug, opc: S.opc };
})();
