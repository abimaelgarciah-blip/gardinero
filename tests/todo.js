/* Corre todas las pruebas, de tres en tres para no saturar la computadora. Uso: node tests/todo.js */
const { spawn } = require('child_process'), path = require('path'), f = n => path.join(__dirname, n);
const cola = [['economia.js'], ['viaje.js']].concat([0, 1, 2, 3, 4, 5].map(z => ['navegador.js', '' + z])); let mal = 0;
const sigue = () => { const t = cola.shift(); if (!t) return Promise.resolve(); return new Promise(r => { let o = ''; const h = spawn(process.execPath, [f(t[0]), ...t.slice(1)]); h.stdout.on('data', d => o += d); h.stderr.on('data', d => o += d); h.on('close', c => { if (c) mal++; const l = o.trim().split('\n'); console.log((c ? 'FALLA ' : 'ok    ') + t.join(' ') + ' · ' + (c ? '\n' + l.filter(x => !x.startsWith('ok')).join('\n') : t[1] ? l.length + ' jardines' : l.pop())); r(); }); }).then(sigue); };
Promise.all([sigue(), sigue(), sigue()]).then(() => process.exit(mal ? 1 : 0));
