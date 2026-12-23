# Mano Verde

Juego 3D relajante de jardinería con gráficos realistas, en español, para computadora y teléfono. Visitas casas, dejas su jardín impecable, cobras, mejoras tus herramientas y coleccionas plantas raras en tu propio vivero.

## Jugar

Abre `index.html` en el navegador. No hay que instalar ni compilar nada. La partida se guarda sola en ese navegador; en Ajustes puedes copiar un código para llevarla a otro dispositivo.

| Acción | Teclado y ratón | Teléfono |
|---|---|---|
| Caminar | W A S D o flechas | Arrastrar a la izquierda |
| Girar la cámara | Arrastrar | Arrastrar a la derecha |
| Usar herramienta | Mantener clic | Mantener **Usar** |
| Cambiar herramienta | 1 a 8 | Tocar la barra |
| Interactuar | E | Tocar el aviso |
| Ver lo que falta | Q | Lupa |
| Paso continuo (caminar sin sostener la tecla) | C | Botón de las flechas |
| Dar forma a un arbusto | Clic y arrastrar corta; arrastrar fuera, A o D lo gira; Esc sale | Arrastrar corta; arrastrar fuera lo gira |

## Cómo funciona

- **6 mundos, 18 episodios, 54 etapas.** Cada mundo tiene 3 episodios con su cliente y su historia; cada episodio son 3 etapas en la misma casa. La última etapa de cada mundo es el gran encargo.
- **Fases.** Cada jardín se trabaja en orden: limpieza (maleza, hojas, árboles secos), forma (pasto y arbustos) y vida (sembrar, plantar y regar). Cerrar una fase da un bono.
- **Viajar cuesta.** Para pasar al siguiente mundo hay que terminar el gran encargo, subir las 8 herramientas al siguiente nivel y pagar una licencia. El dinero de las etapas no alcanza: se completa con encargos rápidos, que se renuevan siempre.
- **8 herramientas, 6 niveles.** Podadora, rastrillo, sembradora y regadera trabajan al caminar; las demás, al mantener presionado.
- **Corte a la medida.** Cada podadora corta sólo la franja de su plato, de 69 cm a 1.72 m.
- **Poda por carriles.** Con la podadora, las cuatro direcciones van en línea recta y doblan a 90° sobre el plato. Al cambiar de sentido se alinea sola con la franja que sigue, rodea árboles y arbustos, y la cámara queda quieta y derecha.
- **Remate al 95 %.** Todas las tareas se completan solas al llegar al 95 %. En arbustos y árboles, que son pocos, la regla vale para cada uno: al 95 % de su forma o de su corte queda listo.
- **Poda detallada.** La cámara se acerca al arbusto, eliges la forma (la que pidió el cliente, esfera, cubo o cono) y recortas lo que sobresale. No se puede fallar. En Ajustes se cambia por la poda de un clic.
- **Estrellas.** Se puede cobrar desde 75 % (1 estrella, 65 % del pago), 93 % (2, 85 %) o 100 % (3, pago completo y 10 % de propina). Repetir un jardín paga 60 %.
- **Mochila.** El trabajo junta desechos; al descargarlos en la camioneta dan dinero y composta.
- **Plantas raras.** 36 especies en 6 rarezas aparecen al trabajar. En el vivero crecen en tiempo real, también con el juego cerrado, y pueden salir en 4 variantes según el clima.
- **Además:** 4 robots y un dron que ayudan, misiones, tienda de semillas que cambia cada 5 minutos, gnomos escondidos, ropa y sucursales para volver a empezar con ventajas.

## Código

| Archivo | Contenido |
|---|---|
| `js/datos.js` | Precios, niveles, mundos, episodios, especies y fórmulas. Aquí se balancea el juego |
| `js/grafica.js` | Materiales, césped, cielo, luz y calidad gráfica |
| `js/plantas.js`, `js/casas.js`, `js/gente.js`, `js/objetos.js` | Árboles y flores, casas y mobiliario, personas, herramientas y robots |
| `js/jardin.js`, `js/vivero.js` | Los jardines de los clientes y tu vivero |
| `js/juego.js` | Cámara, controles, jugador, ayudante y partida guardada |
| `js/carril.js` | La poda del césped por carriles: rumbo recto, vueltas a 90° y alineación con la franja |
| `js/poda.js` | La poda detallada de arbustos: cámara, tijeras y formas |
| `js/ui.js`, `css/estilo.css` | Interfaz |
| `js/audio.js` | Ambientes y pasos grabados; avisos y música generados en vivo |
| `js/recursos/`, `js/lib/` | Texturas, personas, sonidos y motor 3D, con sus licencias en `js/lib/LICENCIAS.txt` |
| `herramientas/fotos.js` | Vuelve a tomar las imágenes de los episodios (`img/`) |
| `herramientas/recursos/` | Los guiones con que se prepararon texturas, personas, sonidos y motor. Esperan los paquetes originales en `fuentes/` |

## Pruebas

- `npm test` simula la economía completa: revisa que cada mundo obligue a juntar dinero y que nunca te deje atorado.
- `node tests/navegador.js <mundo>` pone un bot a terminar los 9 jardines de un mundo (0 a 5) y un encargo rápido, guardando y cargando a la mitad.
- `node tests/viaje.js` prueba con los botones reales la compra de herramientas, la licencia, el viaje, la recarga y las partidas de la versión anterior.
- `npm run test:todo` corre todo lo anterior. Salvo la primera, requieren Playwright.
