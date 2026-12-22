/* Simula una partida completa comprando sólo lo necesario y revisa que nunca se atore.
   Uso: node tests/economia.js */
const MV = require('../js/datos.js'), assert = require('assert');
const p = MV.nuevaPartida(); let trabajos = 0, repes = 0; const porZona = [];
// Cálculo prudente de lo que deja un jardín, sin gnomos, plantas ni misiones.
const ingreso = (t, rep) => { const u = t.W * t.H * 1.2 * 0.35 + t.maleza * 3 + t.arbustos * 8 + t.arboles * 25; return (t.pago * (rep ? MV.PAGO_REPETIR : 1) + Math.min(u, MV.EQUIPO.mochila.val[p.equipo.mochila - 1] * 2) * MV.VALOR_DESECHO(t.z)) * MV.multPago(p); };
for (let z = 0; z < 6; z++) {
  let r0 = repes;
  for (let j = 0; j < 4; j++) {
    assert(MV.zonaAbierta(z, p.hechos), 'zona cerrada ' + z); const t = MV.trabajo(z, j);
    for (const h of MV.faltantes(t, p.herr)) while (p.herr[h] < t.req[h]) {
      const c = MV.costoHerr(h, p.herr[h] + 1); let v = 0;
      while (p.monedas < c) { const hechos = Object.keys(p.hechos); assert(hechos.length, 'sin forma de ganar dinero'); const m = hechos.map(i => MV.trabajo(+i[0], +i[2])).filter(q => !MV.faltantes(q, p.herr).length).sort((a, b) => b.pago - a.pago)[0]; p.monedas += ingreso(m, true); repes++; assert(++v < 12, 'demasiada repetición para ' + h); }
      p.monedas -= c; p.herr[h]++;
    }
    p.monedas += ingreso(t, false); p.hechos[t.id] = 3; trabajos++;
  }
  porZona.push(repes - r0);
}
assert.strictEqual(MV.ESPECIES.length, 36); assert.strictEqual(new Set(MV.ESPECIES.map(e => e.id)).size, 36);
assert.strictEqual(MV.migrar({ v: 9 }), null); assert.strictEqual(MV.migrar({ v: 1, monedas: 5 }).herr.pala, 1);
const cuenta = [0, 0, 0, 0, 0, 0]; const a = MV.rng(1); for (let i = 0; i < 20000; i++) cuenta[MV.sortearEspecie(0, a, 0).r]++;
assert(cuenta.every((n, i) => !i || n < cuenta[i - 1]) && cuenta[5] > 0, 'rarezas fuera de orden ' + cuenta);
console.log('ok · jardines nuevos', trabajos, '· repeticiones por zona', porZona.join(' '), '· sobra', Math.round(p.monedas)); console.log('rarezas %', cuenta.map(n => (n / 200).toFixed(1)).join(' '));
