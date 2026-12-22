/* Mano Verde · datos y economía.
   Todo lo que se ajusta para balancear el juego vive aquí. */
var MV = {};
(function () {
  'use strict';

  // ---------------------------------------------------------------- utilidades
  MV.rng = function (semilla) { // mulberry32: mismo número de semilla, mismo jardín
    let a = semilla >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  MV.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  MV.lerp = (a, b, t) => a + (b - a) * t;
  MV.dinero = function (n) {
    n = Math.floor(n);
    if (n >= 1e9) return (n / 1e9).toFixed(2) + ' MM';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + ' M';
    if (n >= 1e5) return Math.floor(n / 1e3) + ' k';
    return n.toLocaleString('es-MX');
  };
  MV.tiempo = function (s) {
    s = Math.max(0, Math.ceil(s));
    if (s >= 3600) return Math.floor(s / 3600) + ' h ' + Math.floor((s % 3600) / 60) + ' min';
    if (s >= 60) return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    return s + ' s';
  };

  // ------------------------------------------------------------- herramientas
  // modo 'suelo' : trabaja sola mientras caminas con ella
  // modo 'golpe' : mantén presionado junto al objetivo
  MV.NIVEL_MAX = 6;
  MV.TIER = ['#9a7b5f', '#aeb9c2', '#3fae5a', '#2f86e0', '#8a4fe0', '#f5b521'];
  MV.HERR = [
    { id: 'podadora', n: 'Podadora', tarea: 'pasto', modo: 'suelo', f: 1.4,
      niv: ['Podadora manual', 'Podadora eléctrica', 'Podadora de gasolina', 'Podadora autopropulsada', 'Tractor podador', 'Tractor giro cero'] },
    { id: 'azadon', n: 'Azadón', tarea: 'maleza', modo: 'golpe', f: 0.8,
      niv: ['Escardillo viejo', 'Azadón de acero', 'Azadón forjado', 'Azadón de titanio', 'Desbrozadora', 'Desbrozadora pro'] },
    { id: 'tijeras', n: 'Tijeras', tarea: 'arbustos', modo: 'golpe', f: 1.0,
      niv: ['Tijeras oxidadas', 'Tijeras de acero', 'Tijeras largas', 'Cortasetos eléctrico', 'Cortasetos de gasolina', 'Cortasetos maestro'] },
    { id: 'rastrillo', n: 'Rastrillo', tarea: 'hojas', modo: 'suelo', f: 0.8,
      niv: ['Rastrillo de bambú', 'Rastrillo metálico', 'Rastrillo ancho', 'Sopladora', 'Sopladora de mochila', 'Turbina de hojas'] },
    { id: 'hacha', n: 'Hacha', tarea: 'arboles', modo: 'golpe', f: 1.1,
      niv: ['Hacha vieja', 'Hacha de acero', 'Sierra de arco', 'Motosierra', 'Motosierra pro', 'Motosierra de titanio'] },
    { id: 'semillas', n: 'Sembradora', tarea: 'siembra', modo: 'suelo', f: 0.9,
      niv: ['Bolsita de semillas', 'Costal de semillas', 'Esparcidor de mano', 'Esparcidor con ruedas', 'Hidrosembradora', 'Hidrosembradora pro'] },
    { id: 'pala', n: 'Pala', tarea: 'flores', modo: 'golpe', f: 1.1,
      niv: ['Palita de mano', 'Pala de jardín', 'Pala de acero', 'Ahoyador manual', 'Ahoyador a motor', 'Plantadora pro'] },
    { id: 'regadera', n: 'Regadera', tarea: 'riego', modo: 'suelo', f: 0.9,
      niv: ['Regadera de lata', 'Regadera grande', 'Manguera', 'Manguera a presión', 'Mochila aspersora', 'Cañón de lluvia'] }
  ];
  MV.herr = {}; MV.HERR.forEach((h, i) => { h.i = i; MV.herr[h.id] = h; });
  MV.TAREAS = {
    pasto:    { n: 'Podar el pasto', h: 'podadora' },
    maleza:   { n: 'Quitar maleza', h: 'azadon' },
    arbustos: { n: 'Podar arbustos', h: 'tijeras' },
    hojas:    { n: 'Juntar hojas', h: 'rastrillo' },
    arboles:  { n: 'Cortar árboles secos', h: 'hacha' },
    siembra:  { n: 'Sembrar pasto', h: 'semillas' },
    flores:   { n: 'Plantar flores', h: 'pala' },
    riego:    { n: 'Regar', h: 'regadera' }
  };
  MV.RADIO = [1.05, 1.25, 1.5, 1.8, 2.2, 2.7];       // alcance de herramientas de suelo
  MV.VEL_PODA = [0.82, 0.88, 0.95, 1.05, 1.3, 1.5];  // velocidad al empujar o montar
  MV.potencia = niv => Math.pow(1.8, niv - 1);
  MV.CADENCIA = [0.44, 0.42, 0.38, 0.26, 0.2, 0.16];

  MV.costoHerr = (id, nivel) => redondo(130 * Math.pow(4, nivel - 2) * MV.herr[id].f);
  function redondo(n) { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / p) * p; }

  // ------------------------------------------------------------------- equipo
  MV.EQUIPO = {
    mochila: { n: 'Mochila', costo: [0, 90, 380, 1500, 6200, 25000], val: [100, 180, 320, 550, 900, 1500],
      niv: ['Morral de tela', 'Mochila escolar', 'Mochila de campo', 'Mochila reforzada', 'Mochila industrial', 'Mochila infinita'],
      txt: v => 'Carga ' + v + ' de desechos' },
    botas: { n: 'Botas', costo: [0, 110, 450, 1800, 7200, 29000], val: [6, 6.6, 7.2, 7.9, 8.6, 9.4],
      niv: ['Tenis gastados', 'Botas de hule', 'Botas de cuero', 'Botas ligeras', 'Botas de montaña', 'Botas del viento'],
      txt: v => 'Velocidad ' + v.toFixed(1) },
    camioneta: { n: 'Camioneta', costo: [0, 200, 800, 3200, 13000, 52000], val: [0, 10, 20, 32, 45, 60],
      niv: ['Carretilla prestada', 'Camioneta usada', 'Camioneta con caja', 'Camioneta de trabajo', 'Camión de paisajismo', 'Camión de lujo'],
      txt: v => '+' + v + ' % en cada pago' }
  };

  // ----------------------------------------------------------------- mascotas
  MV.MASCOTAS = [
    { id: 'gallina', n: 'Gallina Pepa', costo: 450, tarea: 'maleza', txt: 'Arranca maleza por su cuenta' },
    { id: 'perro', n: 'Perro Canelo', costo: 2200, tarea: 'hojas', txt: 'Junta montones de hojas' },
    { id: 'cabra', n: 'Cabra Lola', costo: 9000, tarea: 'pasto', txt: 'Se come el pasto alto' },
    { id: 'pato', n: 'Pato Tláloc', costo: 34000, tarea: 'riego', txt: 'Riega lo que está seco' },
    { id: 'gato', n: 'Gato Bigotes', costo: 110000, tarea: null, suerte: 1, txt: 'Duplica las semillas raras que aparecen' }
  ];

  // ------------------------------------------------------------ ropa (estética)
  MV.GORROS = [
    { id: 'paja', n: 'Sombrero de paja', costo: 0 }, { id: 'gorra', n: 'Gorra roja', costo: 150 },
    { id: 'flores', n: 'Corona de flores', costo: 900 }, { id: 'vaquero', n: 'Sombrero vaquero', costo: 4000 },
    { id: 'copa', n: 'Sombrero de copa', costo: 18000 }, { id: 'corona', n: 'Corona real', costo: 90000 }
  ];
  MV.OVEROLES = [
    { id: 'azul', n: 'Mezclilla', c: '#3f6fb5', costo: 0 }, { id: 'verde', n: 'Verde hoja', c: '#3d8f4a', costo: 100 },
    { id: 'rojo', n: 'Rojo granero', c: '#c8452f', costo: 100 }, { id: 'rosa', n: 'Bugambilia', c: '#d8478f', costo: 600 },
    { id: 'morado', n: 'Jacaranda', c: '#7d57c9', costo: 600 }, { id: 'negro', n: 'Noche', c: '#33373f', costo: 2500 }
  ];

  // -------------------------------------------------------------- plantas raras
  MV.RAREZA = [
    { n: 'Común', c: '#7c8f86', valor: 8, t: 60, peso: 46 },
    { n: 'Poco común', c: '#3f9e4d', valor: 26, t: 150, peso: 28 },
    { n: 'Rara', c: '#2478d4', valor: 95, t: 360, peso: 15 },
    { n: 'Épica', c: '#8a3fd1', valor: 360, t: 900, peso: 7.5 },
    { n: 'Legendaria', c: '#d97706', valor: 1500, t: 1800, peso: 2.8 },
    { n: 'Mítica', c: '#d1264f', valor: 6500, t: 3600, peso: 0.7 }
  ];
  MV.MUTACIONES = {
    rocio:    { n: 'Rocío', x: 2, c: '#3aa6e8', cond: 'Con lluvia' },
    lunar:    { n: 'Lunar', x: 3, c: '#6f7ff0', cond: 'De noche' },
    dorada:   { n: 'Dorada', x: 5, c: '#e0a100', cond: 'Siempre, muy poco' },
    arcoiris: { n: 'Arcoíris', x: 15, c: '#e0529c', cond: 'Casi nunca' }
  };
  // [id, nombre, forma, color1, color2] · seis por zona, de común a mítica
  const ESP = [
    [['margarita', 'Margarita', 'margarita', '#ffffff', '#ffc62e'], ['tulipan', 'Tulipán rojo', 'tulipan', '#e8402f', '#ff8a5c'],
     ['girasol', 'Girasol gigante', 'girasol', '#ffc21a', '#6b3f1d'], ['rosaazul', 'Rosa azul', 'rosa', '#3f74e8', '#8fb4ff'],
     ['daliafuego', 'Dalia de fuego', 'dalia', '#ff5a1f', '#ffd23f'], ['girasolsol', 'Girasol solar', 'girasol', '#fff07a', '#ff7a00']],
    [['cempasuchil', 'Cempasúchil', 'dalia', '#ff9d0a', '#ffb93d'], ['bugambilia', 'Bugambilia', 'racimo', '#d9258a', '#ff7cc0'],
     ['nopal', 'Nopal florido', 'cactus', '#4d9a4f', '#ff4f8b'], ['nochebuena', 'Nochebuena', 'estrella', '#dc1f2e', '#ffd84a'],
     ['daliaimperial', 'Dalia imperial', 'dalia', '#b52be0', '#ff9df2'], ['quetzal', 'Flor de quetzal', 'ave', '#0fb58a', '#e8263c']],
    [['lavanda', 'Lavanda', 'espiga', '#9a7be0', '#c3aef5'], ['lirio', 'Lirio de agua', 'loto', '#ffd9ec', '#ffd23f'],
     ['hortensia', 'Hortensia', 'racimo', '#6aa7f0', '#b9d7ff'], ['loto', 'Loto blanco', 'loto', '#ffffff', '#ffe27a'],
     ['nenufar', 'Nenúfar estelar', 'loto', '#7d6bff', '#fff3a3'], ['lotocristal', 'Loto de cristal', 'loto', '#a8f4ff', '#ffffff']],
    [['crisantemo', 'Crisantemo', 'dalia', '#ffe15a', '#fff4b8'], ['bambu', 'Bambú de la suerte', 'bambu', '#5fb346', '#9ad96f'],
     ['iris', 'Iris japonés', 'tulipan', '#5a4fd6', '#ffe15a'], ['arce', 'Bonsái de arce', 'bonsai', '#e0452b', '#ff8b4d'],
     ['sakura', 'Bonsái sakura', 'bonsai', '#ffb3d1', '#ffe1ec'], ['jade', 'Crisantemo de jade', 'dalia', '#2fd6a0', '#c8ffe9']],
    [['helecho', 'Helecho gigante', 'helecho', '#3f9c45', '#7ccf5b'], ['aveparaiso', 'Ave del paraíso', 'ave', '#ff8a12', '#3a55e0'],
     ['orquideatigre', 'Orquídea tigre', 'orquidea', '#ffb02e', '#8a3a12'], ['carnivora', 'Planta carnívora', 'carnivora', '#d8324f', '#7fc94a'],
     ['rafflesia', 'Rafflesia', 'margarita', '#c4381f', '#ffd9a0'], ['fantasma', 'Orquídea fantasma', 'orquidea', '#f1fff6', '#9affd0']],
    [['jacinto', 'Jacinto', 'espiga', '#4f6fe6', '#a9bbff'], ['peonia', 'Peonía', 'rosa', '#ff8fb5', '#ffd3e0'],
     ['rosanegra', 'Rosa negra', 'rosa', '#3a2436', '#7a3b6a'], ['semper', 'Tulipán Semper Augustus', 'tulipan', '#fff3f0', '#d11f3a'],
     ['rosacristal', 'Rosa de cristal', 'rosa', '#c9f1ff', '#ffffff'], ['arbolluna', 'Árbol de la luna', 'bonsai', '#c9ccff', '#fff6c9']]
  ];
  MV.ESPECIES = []; MV.especie = {};
  ESP.forEach((zona, z) => zona.forEach((e, r) => {
    const s = { id: e[0], n: e[1], forma: e[2], c1: e[3], c2: e[4], zona: z, r, t: MV.RAREZA[r].t,
      valor: Math.round(MV.RAREZA[r].valor * Math.pow(1.7, z)) };
    MV.ESPECIES.push(s); MV.especie[s.id] = s;
  }));
  // Sortea una especie de la zona. suerte > 0 empuja el resultado hacia lo raro.
  MV.sortearEspecie = function (z, azar, suerte) {
    const pesos = MV.RAREZA.map((r, i) => r.peso * (1 + (suerte || 0) * i * 0.35));
    let t = azar() * pesos.reduce((a, b) => a + b, 0), i = 0;
    while (i < 5 && (t -= pesos[i]) > 0) i++;
    return MV.ESPECIES[z * 6 + i];
  };
  MV.PARCELAS_INI = 6; MV.PARCELAS_MAX = 16;
  MV.costoParcela = n => redondo(220 * Math.pow(1.9, n - MV.PARCELAS_INI));

  // --------------------------------------------------------- zonas y trabajos
  MV.ZONAS = [
    { id: 'girasoles', n: 'Barrio Los Girasoles', txt: 'Casitas de suburbio con cerca blanca', pago: 160 },
    { id: 'colonial', n: 'Villa Colonial', txt: 'Patios con fuente, teja y bugambilias', pago: 640 },
    { id: 'lago', n: 'Residencial del Lago', txt: 'Casas modernas con alberca y palmeras', pago: 2500 },
    { id: 'zen', n: 'Colina Zen', txt: 'Estanques, cerezos y faroles de piedra', pago: 9500 },
    { id: 'selva', n: 'Selva Esmeralda', txt: 'Cabañas entre palmas y hojas gigantes', pago: 36000 },
    { id: 'palacio', n: 'Jardines del Palacio', txt: 'Topiarios, estatuas y fuentes reales', pago: 135000 }
  ];
  const CLIENTES = [
    [['Doña Lupita', 'Mis nietos vienen el domingo y el pasto ya les llega a las rodillas.'],
     ['Don Beto', 'El árbol del vecino tiró todas sus hojas en mi patio, ¡otra vez!'],
     ['Familia Ortega', 'El perro dejó hoyos en el pasto. Hay que resembrar.'],
     ['Maestra Irma', 'Quiero flores nuevas para cuando pasen mis alumnos.']],
    [['Señora Carmela', 'El patio de mi abuela merece volver a brillar.'],
     ['Posada El Quinqué', 'Los huéspedes desayunan aquí. Que se vea de postal.'],
     ['Don Evaristo', 'Hace diez años que nadie toca este jardín.'],
     ['Museo del Barro', 'Inauguramos pronto y la entrada es una selva.']],
    [['Arq. Renata', 'Líneas limpias, por favor. Pasto parejo y setos rectos.'],
     ['Los Villaseñor', 'Hay fiesta en la alberca este fin de semana.'],
     ['Capitán Ruiz', 'Paso medio año navegando. Ya se nota.'],
     ['Club del Lago', 'Los socios se quejan del jardín del muelle.']],
    [['Maestro Kenji', 'Un jardín tranquilo hace una mente tranquila.'],
     ['Casa de Té Hana', 'Los cerezos florecen pronto, prepáralo con calma.'],
     ['Señora Mori', 'Mi padre podaba estos arbustos como nubes.'],
     ['Templo del Viento', 'Cuida cada rincón, aunque nadie lo mire.']],
    [['Dra. Inés', 'Estudio orquídeas, pero la maleza estudia mi cabaña.'],
     ['Hotel Colibrí', 'Selva sí, pero que se pueda caminar.'],
     ['Guía Tadeo', 'El sendero desapareció bajo las hojas.'],
     ['Refugio Jaguar', 'Necesitamos sombra nueva y árboles sanos.']],
    [['Condesa Amalia', 'Los topiarios parecen ovejas. No deberían.'],
     ['Embajada Real', 'La recepción es formal. El pasto también debe serlo.'],
     ['Orquesta de Verano', 'Tocaremos al aire libre, entre rosales.'],
     ['El Palacio', 'Este es el jardín más importante del país.']]
  ];
  const ORDEN = ['podadora', 'azadon', 'tijeras', 'rastrillo', 'hacha', 'semillas', 'regadera', 'pala'];
  // Zona 1 presenta las tareas poco a poco; después van todas.
  const TAREAS_Z1 = [['pasto', 'maleza', 'arbustos'], ['pasto', 'maleza', 'arbustos', 'hojas', 'arboles'],
    ['pasto', 'maleza', 'hojas', 'siembra', 'riego'], ['pasto', 'maleza', 'arbustos', 'hojas', 'arboles', 'siembra', 'flores', 'riego']];
  MV.trabajo = function (z, j) {
    const t = (z * 4 + j) / 23; // 0 al principio, 1 en el palacio
    const tareas = z === 0 ? TAREAS_Z1[j] : Object.keys(MV.TAREAS);
    const req = {};
    ORDEN.forEach((h, i) => { if (tareas.includes(MV.herr[h].tarea)) req[h] = Math.max(1, i < (j + 1) * 2 ? z + 1 : z); });
    const L = (a, b) => Math.round(MV.lerp(a, b, t));
    return {
      z, j, id: z + '-' + j, cliente: CLIENTES[z][j][0], frase: CLIENTES[z][j][1], tareas, req,
      W: L(21, 38), H: L(19, 32),
      maleza: L(7, 24), arbustos: L(4, 15), arboles: L(1, 6), parches: L(2, 5), hojas: L(2, 7), flores: L(6, 22),
      pago: Math.round(MV.ZONAS[z].pago * (1 + 0.28 * j)), xp: Math.round(40 * Math.pow(1.6, z) * (1 + 0.15 * j)),
      dureza: Math.pow(1.8, z)
    };
  };
  MV.faltantes = (trab, niveles) => Object.keys(trab.req).filter(h => niveles[h] < trab.req[h]);
  MV.PAGO_REPETIR = 0.6;
  MV.VALOR_DESECHO = z => 0.35 * Math.pow(2.85, z);
  MV.BONO_GNOMO = z => Math.round(MV.ZONAS[z].pago * 0.2);
  MV.estrellas = p => p >= 0.999 ? 3 : p >= 0.93 ? 2 : p >= 0.75 ? 1 : 0;
  MV.zonaAbierta = function (z, hechos) {
    if (z === 0) return true;
    let n = 0; for (let j = 0; j < 4; j++) if (hechos[(z - 1) + '-' + j]) n++;
    return n >= 3;
  };

  // ------------------------------------------------------ reputación y misiones
  MV.xpPara = niv => Math.round(70 * Math.pow(niv, 1.75));
  MV.TITULOS = ['Aprendiz', 'Ayudante', 'Jardinero', 'Jardinero hábil', 'Podador experto', 'Paisajista', 'Maestro paisajista', 'Leyenda verde'];
  MV.titulo = niv => MV.TITULOS[Math.min(MV.TITULOS.length - 1, Math.floor((niv - 1) / 3))];
  MV.MISIONES = [
    { k: 'pasto', n: [400, 900, 1800], t: n => 'Poda ' + n + ' tramos de pasto' },
    { k: 'maleza', n: [10, 25, 50], t: n => 'Arranca ' + n + ' malezas' },
    { k: 'arbustos', n: [5, 12, 25], t: n => 'Da forma a ' + n + ' arbustos' },
    { k: 'hojas', n: [40, 120, 260], t: n => 'Junta ' + n + ' montones de hojas' },
    { k: 'riego', n: [40, 120, 260], t: n => 'Riega ' + n + ' lugares secos' },
    { k: 'cosecha', n: [5, 12, 25], t: n => 'Cosecha ' + n + ' flores en tu vivero' },
    { k: 'semilla', n: [2, 4, 8], t: n => 'Encuentra ' + n + ' semillas en jardines' },
    { k: 'perfecto', n: [1, 2, 4], t: n => n === 1 ? 'Termina un jardín al 100 %' : 'Termina ' + n + ' jardines al 100 %' },
    { k: 'desecho', n: [200, 600, 1500], t: n => 'Descarga ' + n + ' de desechos en la camioneta' }
  ];
  MV.premioMision = (dif, zonaMax) => Math.round(MV.ZONAS[zonaMax].pago * [0.3, 0.6, 1.1][dif]);

  // ----------------------------------------------------- clima del vivero/tienda
  MV.TURNO = 300; // cada 5 min cambian el clima y la tienda de semillas
  MV.CLIMAS = { sol: 'Soleado', lluvia: 'Lluvia', noche: 'Noche estrellada', tarde: 'Atardecer' };
  MV.climaTurno = t => { const r = MV.rng(t * 7919 + 13)(); return r < 0.45 ? 'sol' : r < 0.65 ? 'lluvia' : r < 0.82 ? 'tarde' : 'noche'; };
  MV.tiendaSemillas = function (turno, zonaMax) {
    const a = MV.rng(turno * 104729 + 7), r = [];
    for (let i = 0; i < 5; i++) {
      const e = MV.sortearEspecie(Math.floor(a() * (zonaMax + 1)), a, 0.3);
      r.push({ e, costo: redondo(e.valor * [5, 6, 7, 8, 9, 10][e.r]) });
    }
    return r;
  };
  MV.sortearMutacion = function (clima, azar) {
    const r = azar();
    if (r < 0.006) return 'arcoiris';
    if (r < 0.045) return 'dorada';
    if (clima === 'lluvia' && r < 0.3) return 'rocio';
    if (clima === 'noche' && r < 0.25) return 'lunar';
    return null;
  };

  // ---------------------------------------------------------- partida guardada
  MV.nuevaPartida = function () {
    const niv = {}; MV.HERR.forEach(h => niv[h.id] = 1);
    return {
      v: 1, monedas: 0, composta: 0, xp: 0, nivel: 1, herr: niv, equipo: { mochila: 1, botas: 1, camioneta: 1 },
      hechos: {}, repes: 0, gnomos: {}, semillas: { margarita: 2 }, album: {}, parcelas: [], nParcelas: MV.PARCELAS_INI,
      mascotas: [], mascota: null, gorros: ['paja'], gorro: 'paja', overoles: ['azul'], overol: 'azul',
      misiones: [], tienda: { turno: 0, vendidas: [] }, sucursales: 0, total: 0,
      stats: {}, curso: null, visto: {}, ajustes: { sonido: true, musica: true, auto: false, calidad: 'auto', sens: 1 }
    };
  };
  // Completa campos que falten al cargar una partida de una versión anterior.
  MV.migrar = function (d) {
    const b = MV.nuevaPartida();
    if (!d || typeof d !== 'object' || d.v !== 1) return null;
    const r = Object.assign({}, b, d);
    ['herr', 'equipo', 'ajustes', 'tienda'].forEach(k => r[k] = Object.assign({}, b[k], d[k]));
    if (!isFinite(r.monedas) || r.monedas < 0) r.monedas = 0;
    MV.HERR.forEach(h => r.herr[h.id] = MV.clamp(r.herr[h.id] | 0, 1, MV.NIVEL_MAX));
    return r;
  };
  MV.bonoAlbum = function (album) {
    let p = Object.keys(album).filter(k => MV.especie[k]).length;
    MV.ZONAS.forEach((_, z) => { if (MV.ESPECIES.filter(e => e.zona === z).every(e => album[e.id])) p += 10; });
    return p; // en %
  };
  MV.multPago = p => (1 + MV.EQUIPO.camioneta.val[p.equipo.camioneta - 1] / 100) * (1 + MV.bonoAlbum(p.album) / 100) * (1 + 0.5 * p.sucursales);

  if (typeof module !== 'undefined') module.exports = MV;
})();
