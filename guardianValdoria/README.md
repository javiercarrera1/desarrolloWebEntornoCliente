# El Guardián de Valdoria

Práctica de la **UT3** de *Desarrollo Web en Entorno Cliente* (2.º DAW).
Autor: **Francisco Javier Carrera Barrios**.

Eres responsable de las puertas de una pequeña villa medieval. Llegan visitantes con historias y pistas: decide quién entra y ayuda a Valdoria a prosperar.
**20 visitantes por guardia · 3 estadísticas · 5 pulsos de vida.**

Hecho con HTML semántico, CSS responsive y JavaScript sin frameworks ni dependencias externas.

---

## Cómo ejecutarlo

El juego carga `datos-valdoria.json` con `fetch`, así que **necesita un servidor estático local**. Abrir `index.html` con doble clic (`file://`) no funciona.

Elige una opción desde la carpeta del proyecto:

| Herramienta | Comando | Dirección |
|---|---|---|
| Node.js | `npx serve .` | La que muestre la consola (normalmente http://localhost:3000) |
| Python 3 | `python -m http.server 8000` | http://localhost:8000 |
| VS Code | Extensión **Live Server** → *Open with Live Server* | La que abra el navegador |

Los 45 retratos están en `assets/faces/` con el mismo nombre que indica el campo `retrato` del catálogo (por ejemplo `humana_02_artesana.webp`).

## Cómo se juega

1. Pulsa **Empezar la guardia**. Se eligen al azar 20 de los 45 perfiles, sin repetir.
2. Lee la ficha: retrato, nombre, oficio, procedencia, historia y pista inicial.
3. **Interrogar** (una vez por visitante) muestra una segunda pista. No gasta turno.
4. **Dejar pasar** aplica `efectoEntrada` y el visitante se convierte en residente. **Rechazar** aplica `efectoRechazo` y no entra.
5. Al cerrar los turnos 4, 8, 12, 16 y 20 llega un **pulso de vida** con su resumen.
6. La guardia termina tras el turno 20 o cuando moral, seguridad o prosperidad llegan a 0. Al final se revelan las intenciones reales de cada visitante.

## Estructura

```
guardianValdoria/
├── index.html               Estructura semántica de todas las pantallas
├── datos-valdoria.json      Catálogo de visitantes y reglas del pulso
├── css/
│   └── estilos.css          Estilos mobile first con puntos de corte en 640 px y 960 px
├── js/
│   ├── datos.js             Datos: carga el catálogo con fetch y busca perfiles
│   ├── estado.js            Estado: crea la partida y elige los 20 visitantes
│   ├── reglas.js            Reglas: interrogar, decidir, pulsos y final
│   ├── almacenamiento.js    Almacenamiento: guarda y recupera la partida en localStorage
│   ├── presentacion.js      Presentación: pinta las pantallas con textContent
│   └── main.js              Eventos de los botones y arranque
├── assets/faces/            Retratos .webp
└── docs/                    Capturas para este README
```

Los scripts se cargan en ese orden con `defer` y solo usan funciones, bucles, variables, objetos y arrays. Las reglas no tocan el DOM y la presentación no calcula reglas. Después de cada acción, `main.js` llama a `actualizar()`, que guarda la partida y vuelve a pintar la pantalla.

## Reglas implementadas

- **Estadísticas iniciales:** moral 60, seguridad 60 y prosperidad 40 (`datos.estadoInicial`). Siempre limitadas de 0 a 100 con `Math.max(0, Math.min(100, Math.round(valor)))`.
- **Pulso** (`datos.pulso`):
  - Mantenimiento: moral −5, seguridad −2, prosperidad −10. Si una estadística está en 30 o menos al empezar el pulso, pierde 3 puntos más.
  - Trabajo: hasta 2 residentes vivos por pulso, cada uno una sola vez por guardia, en orden de llegada a la villa. El efecto sale de `datos.pulso.trabajo.efectosPorOficio`.
- **Final:** tras el turno 20 o en cuanto una estadística llega a 0. Si una decisión deja una estadística a 0 en un turno de pulso, la guardia termina sin procesar ese pulso.
- **Guardado:** un único objeto en `localStorage` con la clave `valdoria:save:v2`, guardado después de cada acción (empezar, interrogar, decidir y cerrar el resumen del pulso). Al cargar se comprueban la versión, los ids, el turno y las estadísticas; una partida dañada se descarta.
- **Nueva guardia:** si hay una guardia a medias, el botón de la cabecera pide un segundo clic en menos de 3 segundos para no perderla sin querer.

El catálogo trae además reglas de hacinamiento, sinergias, relaciones e incidentes. No forman parte de las fases del enunciado y no se aplican.

## Comprobaciones manuales

| N.º | Comprobación | Pasos | Resultado esperado | ✔ |
|---|---|---|---|---|
| 1 | Carga del catálogo y 20 visitantes | Abrir la página con el servidor y pulsar **Empezar la guardia** | Aparece una persona, «Visitante 1 de 20 · quedan 19 por visitar» y las estadísticas 60 / 60 / 40 | ✔ |
| 2 | Ficha del visitante | Observar la ficha | Se ven retrato, nombre, oficio, procedencia, historia y pista inicial | ✔ |
| 3 | Interrogar | Pulsar **Interrogar** | Aparece la segunda pista, el botón queda deshabilitado y no cambian ni el turno ni las estadísticas | ✔ |
| 4 | Dejar pasar | Pulsar **Dejar pasar** | Se aplica `efectoEntrada` una sola vez, la persona aparece en Habitantes y llega el visitante siguiente | ✔ |
| 5 | Rechazar | Pulsar **Rechazar** | Se aplica `efectoRechazo` una sola vez, no se añade a Habitantes y llega el visitante siguiente | ✔ |
| 6 | Pulso del turno 4 | Tomar la cuarta decisión | Aparece un único resumen con mantenimiento, trabajo y balance; **Continuar la guardia** lleva al visitante 5 | ✔ |
| 7 | Guardar y recargar | Decidir y recargar (F5); repetir con el resumen del pulso en pantalla | Vuelve la misma guardia, el mismo visitante y las mismas estadísticas; el pulso no se aplica dos veces | ✔ |
| 8 | Final y guardia nueva | Llegar al turno 20 (o dejar una estadística en 0) y pulsar **Empezar una guardia nueva** | Se muestra el resultado final con las intenciones reveladas y empieza otra guardia con 20 visitantes nuevos | ✔ |

También se ha revisado la interfaz en móvil (375 px, sin desplazamiento horizontal) y en ordenador (1280 px).

## Capturas

**Una decisión:** aviso de la persona que acaba de entrar y siguiente visitante interrogado.

![Captura de una decisión](docs/captura-decision.png)

**Resultado final:** estadísticas, balance de la guardia e intenciones reveladas.

![Captura del resultado final](docs/captura-final.png)
