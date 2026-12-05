# Laboratorio Arcano

Autor: Francisco Javier Carrera Barrios

CSS y Estilo: Claude

Juego web en el que se combinan dos ingredientes para descubrir sustancias nuevas. El objetivo es conseguir luz eterna o antídoto con el menor número de intentos.

## Reglas

- Se empieza con agua, fuego, aire, tierra, cristal y planta.
- El orden de la pareja no importa: agua + fuego es igual que fuego + agua.
- `?reto=luz` (por defecto) busca luz eterna y `?reto=antidoto` busca antídoto. Un valor no válido usa luz.
- Los ingredientes no se gastan.
- Cada pulsación válida de Combinar suma un intento, aunque no haya receta o ya se conociera.
- Si falta un ingrediente o no está disponible, se rechaza y no suma intento.
- Al ganar, Combinar se desactiva hasta pulsar Nueva partida.

## Iniciar el servidor

```bash
python3 -m http.server 8000
```

Abrir http://localhost:8000/?reto=luz o http://localhost:8000/?reto=antidoto

## Estructura de archivos

| Archivo | Contenido |
|---|---|
| `index.html` | Pantalla del laboratorio |
| `css/estilos.css` | Estilos: tema oscuro, tarjetas y diseño adaptable |
| `js/dominio.js` | Recetas y reglas: `clavePareja`, `combinar`, `crearEstadoInicial`, `validarProgreso` y la clase `Laboratorio` |
| `js/almacenamiento.js` | Repositorio con localStorage y repositorio en memoria |
| `js/vista.js` | Conexión con la página y recetario auxiliar |

Se usa una clase `Laboratorio` porque el estado cambia en cada intento y siempre se guarda igual. Recibe el repositorio desde fuera, así se puede usar uno en memoria. Nada de `dominio.js` usa `document`.

## Diseño

Tema oscuro morado con detalles dorados, parecido a la solución de referencia. La página se organiza así:

1. **Cabecera:** logo y nombre a la izquierda y una nota a la derecha.
2. **Portada:** etiqueta, título grande, una breve explicación y tres datos (6 ingredientes, 9 recetas, 2 retos). A la derecha hay un matraz dibujado en SVG.
3. **Botones de reto:** son enlaces a `?reto=luz` y `?reto=antidoto`. El reto actual sale en dorado.
4. **Dos tarjetas:**
   - *01 / Mesa de trabajo:* objetivo, las dos listas, el botón Combinar y el resultado.
   - *02 / Cuaderno de mesa:* contador de intentos, descubrimientos con su receta, Abrir recetario y Nueva partida.
5. **Recetario en la página:** una tarjeta que solo aparece si la ventana auxiliar se bloquea.

Si el cuaderno está vacío, el CSS muestra un mensaje con `:empty::before`. Los colores están en variables dentro de `:root`. Por debajo de 800 px todo se pone en una columna.

## Diagrama

```
URL (?reto) --> vista.js --> dominio.js (reglas y clase Laboratorio)
                   |              |
                   |              +--> almacenamiento.js (localStorage o memoria)
                   |
                   +--> window.open --> ventana del recetario
                              |
                              +--> si es null: recetario en la página
```

## Rutas válidas

Luz eterna (5 intentos): agua + fuego = vapor, aire + fuego = chispa, chispa + cristal = prisma, vapor + prisma = nube luminosa, nube luminosa + cristal = luz eterna.

Antídoto (5 intentos): agua + fuego = vapor, tierra + agua = barro, planta + agua = extracto, extracto + barro = ungüento, ungüento + vapor = antídoto.

Combinación correcta: fuego + agua = vapor. Se añade al cuaderno y suma 1 intento.

Combinación sin receta: agua + aire. Muestra "no tiene receta" y suma 1 intento.

## Normalización, Map y Set

`clavePareja(a, b)` ordena los dos nombres y los une con `+`, así `fuego, agua` y `agua, fuego` dan `agua+fuego`. Cada receta se guarda una sola vez.

`Map` relaciona la clave de la pareja con el resultado. No mezcla claves heredadas como un objeto normal y tiene `get` y `has`. `Set` guarda los ingredientes disponibles sin repetir y comprueba rápido si uno existe.

## Datos guardados

Clave `laboratorio:v1:progreso`:

```json
{
  "version": 1,
  "reto": "luz",
  "descubrimientos": ["vapor", "chispa"],
  "intentos": 3,
  "estado": "enCurso",
  "descubiertoEn": null
}
```

Al cargar se comprueban tipos, límites y coherencia (por ejemplo, no se puede tener prisma sin chispa, ni victoria sin fecha). Si algo falla, se empieza de nuevo y se avisa. Si la URL pide otro reto, también se empieza una partida nueva.

Si el almacenamiento falla, el juego sigue funcionando y la página avisa. Si está bloqueado, dice que no se puede guardar. Si el JSON está dañado, dice que no se pudo recuperar el progreso.

## Pruebas

| # | Caso | Resultado esperado | Resultado |
|---|---|---|---|
| 1 | agua + fuego y fuego + agua | Ambas dan vapor | OK |
| 2 | Receta nueva | Se añade una vez y suma un intento | OK |
| 3 | Receta conocida | No se duplica y suma un intento | OK |
| 4 | Pareja sin receta | Mensaje y suma un intento | OK |
| 5 | Ingrediente vacío o no disponible | Se rechaza sin cambiar el estado | OK |
| 6 | Alcanzar el objetivo | Victoria, fecha ISO y mensaje | OK |
| 7 | Recargar con progreso válido | Recupera reto, descubrimientos e intentos | OK |
| 8 | JSON corrupto o almacenamiento bloqueado | Se puede jugar y se muestra un aviso | OK |
| 9 | Ventana auxiliar bloqueada | El recetario aparece en la página | OK |

## Bitácora de un fallo

Al probar en el navegador, la ventana del recetario desaparecía al recargar la página y la prueba fallaba. Revisando `vista.js` vi que el evento `beforeunload` cerraba la ventana. Es correcto, porque al recargar se pierde la referencia de `window.open` y la ventana ya no se actualizaría. Corregí la prueba para volver a abrir el recetario después de recargar.
