/* Simula una partida completa y revisa que cada mundo exija juntar dinero, pero sin atorarse.
   Uso: node tests/economia.js */
const MV = require('../js/datos.js'), assert = require('assert');
const p = MV.nuevaPartida(); let jardines = 0, encargos = 0; const antes = [], dentro = [], total = [];
// Cálculo prudente de lo que deja un jardín, sin gnomos, plantas ni misiones.
const ingreso = t => { const T = k => t.tareas.includes(k), u = (T('pasto') ? t.W * t.H * 1.1 * 0.35 : 0) + (T('maleza') ? t.maleza * 3 : 0) + (T('arbustos') ? t.arbustos * 8 : 0) + (T('arboles') ? t.arboles * 25 : 0); return (t.pago * (1.1 + 0.06 * 2) + Math.min(u, MV.EQUIPO.mochila.val[p.equipo.mochila - 1] * 2) * MV.VALOR_DESECHO(t.z)) * MV.multPago(p); };
const zMax = () => { let z = 0; while (z < 5 && MV.mundoAbierto(z + 1, p)) z++; return z; };
function junta(c, donde) { let v = 0; while (p.monedas < c) { const t = MV.encargo(zMax(), ++p.nEnc); assert(!MV.faltantes(t, p.herr).length, 'encargo imposible ' + t.id); p.monedas += ingreso(t); encargos++; donde.n++; assert(++v < 15, 'demasiados encargos seguidos en el mundo ' + zMax()); } p.monedas -= c; }
for (let z = 0; z < 6; z++) {
  const a = { n: 0 }, d = { n: 0 };
  if (z) { assert(!MV.puedeViajar(z, p), 'se puede viajar sin mejorar'); for (const h of MV.HERR) while (p.herr[h.id] < z + 1) { junta(MV.costoHerr(h.id, p.herr[h.id] + 1), a); p.herr[h.id]++; } assert(MV.puedeViajar(z, p)); junta(MV.licencia(z), a); p.licencias[z] = 1; }
  for (let j = 0; j < 9; j++) {
    assert(MV.etapaAbierta(z, j, p), 'etapa cerrada'); const t = MV.trabajo(z, j); assert(!MV.faltantes(t, p.herr).length); assert.deepStrictEqual(MV.trabajoDe(t.id), t);
    for (const k of MV.faltaEquipo(t, p.equipo)) while (p.equipo[k] < t.equipo[k]) { junta(MV.EQUIPO[k].costo[p.equipo[k]], d); p.equipo[k]++; }
    p.monedas += ingreso(t); p.hechos[t.id] = 3; jardines++;
  }
  antes.push(a.n); dentro.push(d.n); total.push(a.n + d.n);
}
antes.slice(1).forEach((n, i) => assert(n >= 2 && n <= 12, 'viajar al mundo ' + (i + 2) + ' pide ' + n + ' encargos'));
assert.strictEqual(jardines, 54); assert.strictEqual(MV.ESPECIES.length, 36); assert.strictEqual(new Set(MV.ESPECIES.map(e => e.id)).size, 36);
// partidas viejas
assert.strictEqual(MV.migrar({ v: 9 }), null); const m = MV.migrar({ v: 1, monedas: 5, hechos: { '0-0': 3, '0-1': 2, '0-2': 3, '1-0': 1 }, gorro: 'corona', gorros: ['paja', 'corona'] });
assert.strictEqual(m.herr.pala, 1); assert.strictEqual(m.v, 2); assert.strictEqual(m.monedas, 5); assert(m.hechos['0-8'] && m.licencias[1] && m.hechos['1-1'] && !m.hechos['1-2']); assert.strictEqual(m.gorro, 'gorra'); assert(m.gorros.includes('safari') && m.overoles.includes('verde')); m.gorro = 'safari'; assert.strictEqual(MV.migrar(JSON.parse(JSON.stringify(m))).gorro, 'safari'); assert.strictEqual(MV.migrar(JSON.parse(JSON.stringify(m))).hechos['0-8'], 3);
for (const t of Object.keys(MV.TAREAS)) assert(MV.faseDe(t) >= 0);
const cuenta = [0, 0, 0, 0, 0, 0], a = MV.rng(1); for (let i = 0; i < 20000; i++) cuenta[MV.sortearEspecie(0, a, 0).r]++;
assert(cuenta.every((n, i) => !i || n < cuenta[i - 1]) && cuenta[5] > 0, 'rarezas fuera de orden ' + cuenta);
console.log('ok · jardines', jardines, '· encargos rápidos', encargos, '· para viajar a cada mundo', antes.slice(1).join(' '), '· dentro de cada mundo', dentro.join(' '), '· sobra', Math.round(p.monedas));
