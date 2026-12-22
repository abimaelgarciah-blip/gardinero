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
  // alcance de las herramientas de suelo, en metros
  MV.RADIO = { rastrillo: [0.6, 0.75, 0.95, 1.2, 1.55, 1.95], semillas: [0.8, 0.95, 1.2, 1.45, 1.8, 2.2], regadera: [0.75, 0.9, 1.15, 1.45, 1.8, 2.2] };
  // cada podadora corta justo lo que mide su plato: [ancho, largo]
  MV.PLATO = [[0.6, 0.3], [0.66, 0.45], [0.76, 0.45], [0.88, 0.5], [1.25, 0.6], [1.5, 0.7]];
  MV.alcance = (id, n) => id === 'podadora' ? MV.PLATO[n - 1][0] / 2 : MV.RADIO[id][n - 1];
  MV.VEL_PODA = [1.75, 1.85, 2, 2.2, 2.7, 3.2];      // m/s al empujar o montar
  MV.GIRO_PODA = [1.5, 1.55, 1.6, 1.7, 1.25, 1.75];  // rad/s: una máquina no gira en seco
  MV.paso1 = (botas, id, n) => id === 'podadora' ? MV.VEL_PODA[n - 1] * (1 + 0.03 * (botas - 1)) : MV.EQUIPO.botas.val[botas - 1];
  MV.RADIO_TIJERA = [0.13, 0.15, 0.18, 0.2, 0.24, 0.29]; // metros que abarca cada corte en la poda detallada
  MV.potencia = niv => Math.pow(1.8, niv - 1);
  MV.CADENCIA = [0.62, 0.58, 0.52, 0.3, 0.23, 0.17];

  MV.costoHerr = (id, nivel) => redondo(370 * Math.pow(4.1, nivel - 2) * MV.herr[id].f);
  function redondo(n) { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / p) * p; }

  // ------------------------------------------------------------------- equipo
  MV.EQUIPO = {
    mochila: { n: 'Mochila', costo: [0, 90, 380, 1500, 6200, 25000], val: [100, 180, 320, 550, 900, 1500],
      niv: ['Morral de tela', 'Mochila escolar', 'Mochila de campo', 'Mochila reforzada', 'Mochila industrial', 'Mochila infinita'],
      txt: v => 'Carga ' + v + ' de desechos' },
    botas: { n: 'Botas', costo: [0, 110, 450, 1800, 7200, 29000], val: [2.6, 2.9, 3.2, 3.5, 3.8, 4.2],
      niv: ['Tenis gastados', 'Botas de hule', 'Botas de cuero', 'Botas ligeras', 'Botas de montaña', 'Botas del viento'],
      txt: v => 'Caminas a ' + v.toFixed(1) + ' m/s' },
    camioneta: { n: 'Camioneta', costo: [0, 200, 800, 3200, 13000, 52000], val: [0, 10, 20, 32, 45, 60],
      niv: ['Carretilla prestada', 'Camioneta usada', 'Camioneta con caja', 'Camioneta de trabajo', 'Camión de paisajismo', 'Camión de lujo'],
      txt: v => '+' + v + ' % en cada pago' }
  };

  // ---------------------------------------------------------------- ayudantes
  MV.MASCOTAS = [
    { id: 'gallina', n: 'Robot desherbador', costo: 450, tarea: 'maleza', txt: 'Arranca maleza por su cuenta' },
    { id: 'perro', n: 'Robot recolector', costo: 2200, tarea: 'hojas', txt: 'Junta las hojas caídas' },
    { id: 'cabra', n: 'Robot podador', costo: 9000, tarea: 'pasto', txt: 'Corta el pasto alto' },
    { id: 'pato', n: 'Robot aspersor', costo: 34000, tarea: 'riego', txt: 'Riega lo que está seco' },
    { id: 'gato', n: 'Dron explorador', costo: 110000, tarea: null, suerte: 1, txt: 'Duplica las semillas raras que aparecen' }
  ];

  // ------------------------------------------------------------ ropa (estética)
  MV.PERSONAJES = [{ id: 'jardinero', n: 'Figura A' }, { id: 'jardinera', n: 'Figura B' }];
  MV.GORROS = [
    { id: 'gorra', n: 'Gorra de trabajo', costo: 0 }, { id: 'paja', n: 'Sombrero de sol', costo: 150 },
    { id: 'pescador', n: 'Gorro de lona', costo: 900 }, { id: 'vaquero', n: 'Sombrero de ala curva', costo: 4000 },
    { id: 'panama', n: 'Sombrero claro', costo: 18000 }, { id: 'safari', n: 'Sombrero de campo', costo: 90000 }
  ];
  MV.OVEROLES = [
    { id: 'verde', n: 'Verde', c: '#454d3b', costo: 0 }, { id: 'azul', n: 'Azul', c: '#48607f', costo: 100 },
    { id: 'rojo', n: 'Terracota', c: '#8a4a34', costo: 100 }, { id: 'rosa', n: 'Vino', c: '#6d3040', costo: 600 },
    { id: 'morado', n: 'Caqui', c: '#9a8156', costo: 600 }, { id: 'negro', n: 'Grafito', c: '#34373c', costo: 2500 }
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
    [['cempasuchil', 'Clavelón naranja', 'dalia', '#ff9d0a', '#ffb93d'], ['bugambilia', 'Bugambilia', 'racimo', '#d9258a', '#ff7cc0'],
     ['nopal', 'Cactus florido', 'cactus', '#4d9a4f', '#ff4f8b'], ['nochebuena', 'Estrella roja', 'estrella', '#dc1f2e', '#ffd84a'],
     ['daliaimperial', 'Dalia imperial', 'dalia', '#b52be0', '#ff9df2'], ['quetzal', 'Flor esmeralda', 'ave', '#0fb58a', '#e8263c']],
    [['lavanda', 'Lavanda', 'espiga', '#9a7be0', '#c3aef5'], ['lirio', 'Lirio de agua', 'loto', '#ffd9ec', '#ffd23f'],
     ['hortensia', 'Hortensia', 'racimo', '#6aa7f0', '#b9d7ff'], ['loto', 'Loto blanco', 'loto', '#ffffff', '#ffe27a'],
     ['nenufar', 'Nenúfar estelar', 'loto', '#7d6bff', '#fff3a3'], ['lotocristal', 'Loto de cristal', 'loto', '#a8f4ff', '#ffffff']],
    [['crisantemo', 'Crisantemo', 'dalia', '#ffe15a', '#fff4b8'], ['bambu', 'Bambú de la suerte', 'bambu', '#5fb346', '#9ad96f'],
     ['iris', 'Iris de agua', 'tulipan', '#5a4fd6', '#ffe15a'], ['arce', 'Bonsái de arce', 'bonsai', '#e0452b', '#ff8b4d'],
     ['sakura', 'Bonsái rosado', 'bonsai', '#ffb3d1', '#ffe1ec'], ['jade', 'Crisantemo de jade', 'dalia', '#2fd6a0', '#c8ffe9']],
    [['helecho', 'Helecho gigante', 'helecho', '#3f9c45', '#7ccf5b'], ['aveparaiso', 'Ave del paraíso', 'ave', '#ff8a12', '#3a55e0'],
     ['orquideatigre', 'Orquídea tigre', 'orquidea', '#ffb02e', '#8a3a12'], ['carnivora', 'Planta carnívora', 'carnivora', '#d8324f', '#7fc94a'],
     ['rafflesia', 'Rafflesia', 'margarita', '#c4381f', '#ffd9a0'], ['fantasma', 'Orquídea fantasma', 'orquidea', '#f1fff6', '#9affd0']],
    [['jacinto', 'Jacinto', 'espiga', '#4f6fe6', '#a9bbff'], ['peonia', 'Peonía', 'rosa', '#ff8fb5', '#ffd3e0'],
     ['rosanegra', 'Rosa negra', 'rosa', '#3a2436', '#7a3b6a'], ['semper', 'Tulipán jaspeado', 'tulipan', '#fff3f0', '#d11f3a'],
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

  // ------------------------------------------ mundos, episodios, etapas y fases
  // 6 mundos × 3 episodios × 3 etapas = 54 jardines. Cada episodio es una propiedad con su cliente.
  // Cada jardín se trabaja en fases: al cerrar una se abre la siguiente.
  MV.FASES = [
    { n: 'Limpieza', t: ['maleza', 'hojas', 'arboles'] },
    { n: 'Forma', t: ['pasto', 'arbustos'] },
    { n: 'Vida', t: ['siembra', 'flores', 'riego'] }
  ];
  MV.faseDe = tarea => MV.FASES.findIndex(f => f.t.includes(tarea));
  MV.BONO_FASE = 0.06;
  // episodio: [nombre, cliente, persona, historia, [frase de cada etapa]]
  MV.ZONAS = [
    { id: 'girasoles', n: 'Valle Claro', txt: 'Casas de madera con cerca blanca', pago: 160, ep: [
      ['Casa Nube', 'Ari', 'senora', 'Hace tiempo que nadie cuida este jardín. El domingo llegan visitas.', ['El pasto ya llega a las rodillas.', 'Quedó muy bien. Ahora faltan los arbustos de la entrada.', 'Las visitas llegan el domingo. Que no quede ni una hoja.']],
      ['Casa Arce', 'Teo', 'senor', 'Un árbol seco cayó en la última tormenta y dejó el patio lleno de hoyos y hojas.', ['Ese árbol seco me quita el sueño. Hay que cortarlo.', 'Donde estaba el árbol sólo hay tierra. Toca resembrar.', 'Ya casi parece el patio de antes.']],
      ['Escuela del Valle', 'Noa', 'joven', 'La escuela reabre en primavera y quiere un jardín para dar clase al aire libre.', ['Este terreno puede dar mucho más.', 'Quiero flores que podamos cuidar entre todos.', 'Mañana es la inauguración. Va a venir todo el valle.']] ] },
    { id: 'colonial', n: 'Villa Terracota', txt: 'Patios con fuente, teja y buganvilias', pago: 640, ep: [
      ['Casa Barro', 'Lumi', 'senora', 'Una casona amplia con diez años de abandono encima.', ['Este patio merece volver a brillar.', 'Encontré fotos viejas: así de verde estaba.', 'Este año la fiesta de la villa será aquí.']],
      ['Posada del Farol', 'Sam', 'senor', 'La posada perdió huéspedes porque el patio parece un terreno baldío.', ['Los huéspedes desayunan mirando esa maleza.', 'Ya hay reservas otra vez. Sigamos.', 'Viene una revista de viajes. Que se vea de postal.']],
      ['Museo del Patio', 'Eli', 'elegante', 'El museo abre su sala nueva y la entrada todavía es una selva.', ['Nadie encuentra la puerta del museo.', 'Las piezas nuevas llegan esta semana.', 'Mañana inauguramos. Es tu trabajo más visible.']] ] },
    { id: 'lago', n: 'Lago Sereno', txt: 'Casas modernas con alberca y palmeras', pago: 2500, ep: [
      ['Casa Prisma', 'Val', 'elegante', 'Una casa de líneas rectas que todavía no tiene un jardín a la altura.', ['Pasto parejo y setos rectos. Nada más.', 'Me gusta. Vamos con las jardineras.', 'Van a fotografiar la casa para un premio.']],
      ['Casa Marea', 'Robin', 'formal', 'Se acerca la fiesta del verano y la alberca está rodeada de hojas.', ['No se ve ni el borde de la alberca.', 'Vienen cien invitados. Hay que avanzar sin correr.', 'Esta noche es la fiesta. Deja todo impecable.']],
      ['El Muelle', 'Remi', 'senor', 'El jardín del muelle quedó medio año a la deriva.', ['Volví y no reconocí el muelle.', 'La gente empieza a sonreír al pasar.', 'La regata termina aquí. Que se vea bonito desde el agua.']] ] },
    { id: 'zen', n: 'Colina Quieta', txt: 'Estanques, árboles en flor y faroles de piedra', pago: 9500, ep: [
      ['Casa Brisa', 'Uma', 'senora', 'Aquí los arbustos se podaban con forma de nube. Hace falta alguien que lo retome.', ['Primero hay que escuchar al jardín.', 'Esa nube quedó perfecta.', 'Hoy el jardín cumple noventa años. Que se note.']],
      ['Casa de Té', 'Lux', 'joven', 'La casa de té abre cuando florecen los árboles. Faltan pocos días.', ['Las flores no esperan a nadie.', 'Escucha: ya se oye el agua del estanque.', 'Hoy servimos el primer té. Todo debe estar en calma.']],
      ['Mirador del Viento', 'Ori', 'senor', 'Un jardín muy antiguo que lleva tres años sin cuidados.', ['Cuida cada rincón, aunque nadie lo mire.', 'El trabajo paciente se nota sin decirlo.', 'Termina lo que alguien empezó hace mucho.']] ] },
    { id: 'selva', n: 'Selva Esmeralda', txt: 'Cabañas entre palmas y hojas gigantes', pago: 36000, ep: [
      ['Cabaña Orquídea', 'Nico', 'joven', 'Una cabaña para estudiar orquídeas. La selva ya entró por la ventana.', ['La maleza me estudia a mí.', 'Ya puedo llegar a la puerta sin perderme.', 'Voy a presentar una especie nueva. Que todo luzca.']],
      ['El Sendero', 'Max', 'senor', 'El sendero que llevaba al mirador desapareció bajo las hojas.', ['El sendero está aquí abajo, seguro.', 'Ya pasan las primeras visitas.', 'Mañana lo recorren cien personas.']],
      ['Hotel Colibrí', 'Dani', 'elegante', 'Un hotel entre los árboles que quiere selva, pero que se pueda caminar.', ['Selva sí, pero con orden.', 'Volvieron los colibríes. Es buena señal.', 'Reabrimos con el hotel lleno. Es el encargo del año.']] ] },
    { id: 'palacio', n: 'Parque Mayor', txt: 'Topiarios, estatuas y grandes fuentes', pago: 135000, ep: [
      ['El Quiosco', 'Cris', 'formal', 'Habrá un concierto al aire libre entre los rosales, si es que quedan rosales.', ['Aquí será el concierto. Por ahora sólo cantan los grillos.', 'Suena mejor con los setos bien cortados.', 'Hoy es el ensayo general.']],
      ['La Galería', 'Fran', 'elegante', 'La exposición empieza en el jardín, y el jardín no está listo.', ['Todo empieza en la entrada.', 'Cada topiario es una escultura.', 'Las visitas llegan al atardecer.']],
      ['El Gran Jardín', 'Alex', 'senora', 'El jardín más grande de todos espera a alguien capaz de devolverle la vida.', ['Los topiarios parecen ovejas. No deberían.', 'Hacía mucho que no florecía este rosal.', 'Este jardín llevará tu nombre.']] ] }
  ];
  MV.EPISODIOS = 3; MV.ETAPAS = 3; MV.POR_MUNDO = 9;
  const TODAS = ['maleza', 'hojas', 'arboles', 'pasto', 'arbustos', 'siembra', 'flores', 'riego'];
  // El primer mundo presenta las tareas poco a poco; después van todas.
  const TAREAS_M1 = [['maleza', 'pasto'], ['maleza', 'pasto', 'arbustos'], ['maleza', 'hojas', 'pasto', 'arbustos'], ['hojas', 'arboles', 'pasto', 'arbustos'], ['maleza', 'pasto', 'siembra', 'riego'],
    ['maleza', 'hojas', 'arboles', 'pasto', 'arbustos', 'siembra', 'riego'], ['maleza', 'pasto', 'arbustos', 'flores', 'riego'], TODAS, TODAS];
  const req = (tareas, z) => { const r = {}; tareas.forEach(t => r[MV.TAREAS[t].h] = z + 1); return r; };
  MV.trabajo = function (z, j) {
    const ep = Math.floor(j / 3), et = j % 3, gran = j === 8, t = Math.min(1, (z * 9 + j) / 50), E = MV.ZONAS[z].ep[ep], tareas = z === 0 ? TAREAS_M1[j] : TODAS, L = (a, b) => Math.round(MV.lerp(a, b, t) * (gran ? 1.1 : 1));
    return {
      z, j, ep, et, gran, id: z + '-' + j, titulo: E[0], cliente: E[1], persona: E[2], historia: E[3], frase: E[4][et], tareas, req: req(tareas, z), casa: ep, sitio: z * 100 + ep,
      W: L(18, 34) + (z === 5 ? 1 : 0), H: L(18, 29),
      maleza: L(7, 22), arbustos: L(3, 8), arboles: L(1, 5), parches: L(2, 5), hojas: L(2, 7), flores: L(6, 22),
      pago: Math.round(MV.ZONAS[z].pago * (1 + 0.08 * j) * (gran ? 2 : 1)), xp: Math.round(26 * Math.pow(1.6, z) * (1 + 0.08 * j) * (gran ? 2 : 1)),
      dureza: Math.pow(1.8, z),
      equipo: et === 0 && ep > 0 || gran ? { [gran ? 'camioneta' : ep === 1 ? 'mochila' : 'botas']: Math.min(6, z + 2) } : {}
    };
  };
  // Encargos rápidos: jardines chicos que se renuevan, para juntar dinero cuando haga falta.
  const VECINOS = ['Casa Trébol', 'Casa Lino', 'Casa Olmo', 'Casa Duna', 'Casa Menta', 'Casa Coral', 'Casa Abeto', 'Casa Lluvia', 'Casa Pétalo', 'Casa Roca', 'Casa Bruma', 'Casa Laurel'];
  const RAPIDOS = [['Desyerbe y poda', ['maleza', 'pasto']], ['Poda y setos', ['pasto', 'arbustos']], ['Limpieza de otoño', ['hojas', 'pasto']], ['Rescate de patio', ['maleza', 'hojas', 'arbustos']], ['Pasto nuevo', ['maleza', 'siembra', 'riego']], ['Jardineras en flor', ['maleza', 'flores', 'riego']], ['Árboles secos', ['arboles', 'hojas', 'pasto']]];
  MV.encargo = function (z, s) {
    const r = MV.rng(s * 131 + z * 17 + 5), k = RAPIDOS[Math.floor(r() * RAPIDOS.length)], u = r(), tareas = k[1], t = z / 5, L = (a, b) => Math.round(MV.lerp(a, b, t));
    return { z, j: -1, ep: Math.floor(r() * 3), et: 0, rapido: true, s, id: 'r-' + z + '-' + s, titulo: k[0], cliente: VECINOS[Math.floor(r() * VECINOS.length)], persona: ['senora', 'senor', 'joven', 'formal', 'elegante'][Math.floor(r() * 5)], historia: '', frase: ['¿Tienes un rato? Es un jardín chico.', 'Me hablaron muy bien de tu trabajo.', 'Con dejarlo decente me conformo.'][Math.floor(r() * 3)], tareas, req: req(tareas, z), casa: Math.floor(r() * 3), sitio: s,
      W: z === 5 ? 22 : 15 + Math.floor(u * 3), H: z === 5 ? 21 : 16 + Math.floor(u * 2), maleza: L(9, 16), arbustos: L(3, 6), arboles: L(2, 3), parches: L(3, 4), hojas: L(3, 5), flores: L(8, 14),
      pago: Math.round(MV.ZONAS[z].pago * (0.7 + 0.25 * r())), xp: Math.round(14 * Math.pow(1.6, z)), dureza: Math.pow(1.8, z), equipo: {} };
  };
  MV.trabajoDe = function (id) { let m = /^r-([0-5])-(\d+)$/.exec(id); if (m) return MV.encargo(+m[1], +m[2]); m = /^([0-5])-([0-8])$/.exec(id); return m ? MV.trabajo(+m[1], +m[2]) : null; };
  MV.faltantes = (trab, niveles) => Object.keys(trab.req).filter(h => niveles[h] < trab.req[h]);
  MV.faltaEquipo = (trab, equipo) => Object.keys(trab.equipo).filter(k => equipo[k] < trab.equipo[k]);

  // ---- viajar a otro mundo: hay que terminar el anterior, mejorar todas las herramientas y pagar la licencia
  MV.licencia = z => redondo(MV.ZONAS[z - 1].pago * 7);
  MV.mundoAbierto = (z, p) => z === 0 || !!p.licencias[z];
  MV.requisitos = function (z, p) {
    if (!z) return []; const n = MV.HERR.filter(h => p.herr[h.id] >= z + 1).length, l = MV.licencia(z), falta = MV.HERR.filter(h => p.herr[h.id] < z + 1);
    return [
      { k: 'historia', t: 'Terminar ' + MV.ZONAS[z - 1].ep[2][0] + ', el gran encargo de ' + MV.ZONAS[z - 1].n, ok: !!p.hechos[(z - 1) + '-8'] },
      { k: 'herr', t: 'Las 8 herramientas en nivel ' + (z + 1) + ' (llevas ' + n + ')', ok: n === 8, costo: falta.reduce((s, h) => { for (let q = p.herr[h.id] + 1; q <= z + 1; q++) s += MV.costoHerr(h.id, q); return s; }, 0), ir: falta[0] && falta[0].id },
      { k: 'licencia', t: 'Pagar la licencia de trabajo', ok: MV.mundoAbierto(z, p), costo: MV.mundoAbierto(z, p) ? 0 : l }
    ];
  };
  MV.puedeViajar = (z, p) => MV.mundoAbierto(z - 1, p) && !MV.mundoAbierto(z, p) && MV.requisitos(z, p).slice(0, 2).every(q => q.ok);
  MV.etapaAbierta = (z, j, p) => MV.mundoAbierto(z, p) && (j === 0 || !!p.hechos[z + '-' + (j - 1)]);
  MV.PAGO_REPETIR = 0.6;
  MV.VALOR_DESECHO = z => 0.35 * Math.pow(2.85, z);
  MV.BONO_GNOMO = z => Math.round(MV.ZONAS[z].pago * 0.2);
  MV.estrellas = p => p >= 0.999 ? 3 : p >= 0.93 ? 2 : p >= 0.75 ? 1 : 0;

  // ------------------------------------------------------ reputación y misiones
  MV.xpPara = niv => Math.round(70 * Math.pow(niv, 1.75));
  MV.TITULOS = ['Aprendiz', 'Ayudante', 'Manos verdes', 'Especialista', 'Artista de setos', 'Paisajista', 'Gran paisajista', 'Leyenda verde'];
  MV.titulo = niv => MV.TITULOS[Math.min(MV.TITULOS.length - 1, Math.floor((niv - 1) / 3))];
  MV.MISIONES = [
    { k: 'pasto', n: [400, 900, 1800], t: n => 'Poda ' + n + ' tramos de pasto' },
    { k: 'maleza', n: [10, 25, 50], t: n => 'Arranca ' + n + ' malezas' },
    { k: 'arbustos', n: [3, 8, 16], t: n => 'Da forma a ' + n + ' arbustos' },
    { k: 'hojas', n: [40, 120, 260], t: n => 'Junta ' + n + ' montones de hojas' },
    { k: 'riego', n: [40, 120, 260], t: n => 'Riega ' + n + ' lugares secos' },
    { k: 'cosecha', n: [5, 12, 25], t: n => 'Cosecha ' + n + ' flores en tu vivero' },
    { k: 'semilla', n: [2, 4, 8], t: n => 'Encuentra ' + n + ' semillas en jardines' },
    { k: 'perfecto', n: [1, 2, 4], t: n => n === 1 ? 'Termina un jardín al 100 %' : 'Termina ' + n + ' jardines al 100 %' },
    { k: 'rapido', n: [2, 4, 7], t: n => 'Cumple ' + n + ' encargos rápidos' },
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
      v: 2, ropa: 2, monedas: 0, composta: 0, xp: 0, nivel: 1, herr: niv, equipo: { mochila: 1, botas: 1, camioneta: 1 },
      hechos: {}, licencias: {}, encargos: [], nEnc: 0, repes: 0, gnomos: {}, semillas: { margarita: 2 }, album: {}, parcelas: [], nParcelas: MV.PARCELAS_INI,
      mascotas: [], mascota: null, gorros: ['gorra'], gorro: 'gorra', overoles: ['verde'], overol: 'verde', persona: 'jardinero',
      misiones: [], tienda: { turno: 0, vendidas: [] }, sucursales: 0, total: 0,
      stats: {}, curso: null, visto: {}, ajustes: { sonido: true, musica: true, auto: false, detalle: true, calidad: 'auto', sens: 1 }
    };
  };
  // Completa campos que falten y convierte las partidas de la primera versión (24 jardines en 6 zonas).
  MV.migrar = function (d) {
    const b = MV.nuevaPartida();
    if (!d || typeof d !== 'object' || (d.v !== 1 && d.v !== 2)) return null;
    const r = Object.assign({}, b, d);
    ['herr', 'equipo', 'ajustes', 'tienda'].forEach(k => r[k] = Object.assign({}, b[k], d[k]));
    if (d.v === 1) {
      const v = d.hechos || {}, h = {}; r.licencias = {}; r.curso = null; r.v = 2;
      for (let z = 0; z < 6; z++) { const e = [0, 1, 2, 3].map(j => v[z + '-' + j]).filter(Boolean); if (!e.length) break; if (z) r.licencias[z] = 1; const n = e.length >= 3 ? 9 : e.length * 2; for (let j = 0; j < n; j++) h[z + '-' + j] = Math.min(3, Math.max(...e)); if (e.length < 3) break; }
      r.hechos = h; r.misiones = []; r.gnomos = {}; const G = { flores: 'pescador', copa: 'panama', corona: 'safari' }; r.gorros = (r.gorros || []).map(g => G[g] || g); r.gorro = G[r.gorro] || r.gorro;
    }
    if (d.ropa !== 2) { r.ropa = 2; r.gorros = [...new Set(['gorra', ...(d.gorros || [])])]; r.overoles = [...new Set(['verde', ...(d.overoles || [])])]; r.gorro = 'gorra'; r.overol = 'verde'; } // el uniforme de base ahora es neutro
    if (!isFinite(r.monedas) || r.monedas < 0) r.monedas = 0;
    MV.HERR.forEach(h => r.herr[h.id] = MV.clamp(r.herr[h.id] | 0, 1, MV.NIVEL_MAX));
    ['mochila', 'botas', 'camioneta'].forEach(k => r.equipo[k] = MV.clamp(r.equipo[k] | 0, 1, 6));
    if (!Array.isArray(r.encargos)) r.encargos = []; r.encargos = r.encargos.filter(e => e && e.z >= 0 && e.z < 6 && MV.mundoAbierto(e.z, r));
    if (!MV.GORROS.some(g => g.id === r.gorro)) r.gorro = 'gorra'; if (!MV.PERSONAJES.some(q => q.id === r.persona)) r.persona = 'jardinero';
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
