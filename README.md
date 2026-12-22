# Mano Verde

Juego 3D relajante de jardinería, en español, para computadora y teléfono. Visitas casas, dejas su jardín impecable, cobras, mejoras tus herramientas y coleccionas plantas raras en tu propio vivero.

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

## Cómo funciona

- **8 tareas, 8 herramientas, 6 niveles.** Podar pasto, quitar maleza, podar arbustos, juntar hojas, cortar árboles secos, sembrar, plantar y regar. Podadora, rastrillo, sembradora y regadera trabajan al caminar; las demás, al mantener presionado.
- **24 jardines en 6 zonas.** Cada zona se abre al terminar 3 jardines de la anterior, y cada jardín exige niveles mínimos de herramienta. Al repetirlo cambia la distribución y paga 60 %.
- **Estrellas.** Se puede cobrar desde 75 % (1 estrella, 65 % del pago), 93 % (2, 85 %) o 100 % (3, pago completo y 10 % de propina).
- **Mochila.** El trabajo junta desechos; al descargarlos en la camioneta dan dinero y composta.
- **Plantas raras.** 36 especies en 6 rarezas aparecen al trabajar. En el vivero crecen en tiempo real, también con el juego cerrado, y pueden salir en 4 variantes según el clima.
- **Además:** 5 mascotas que ayudan, misiones, tienda de semillas que cambia cada 5 minutos, gnomos escondidos, ropa y sucursales para volver a empezar con ventajas.

## Código

| Archivo | Contenido |
|---|---|
| `js/datos.js` | Precios, niveles, zonas, clientes, especies y fórmulas. Aquí se balancea el juego |
| `js/modelos.js` | Modelos 3D hechos con piezas simples |
| `js/jardin.js` | Generación y simulación de los jardines |
| `js/vivero.js` | Tu vivero |
| `js/juego.js` | Cámara, controles, jugador, mascotas y partida guardada |
| `js/ui.js`, `css/estilo.css` | Interfaz |
| `js/audio.js` | Sonido y música generados en vivo |

## Pruebas

`npm test` simula la economía completa y revisa que nunca falte dinero para avanzar. `node tests/navegador.js <zona>` pone un bot a terminar los 4 jardines de una zona (0 a 5) y requiere Playwright.

Usa [three.js](https://threejs.org) 0.160.0 (licencia MIT, incluida en `js/lib`).
