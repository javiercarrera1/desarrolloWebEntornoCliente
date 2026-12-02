# Búnker 13

Autor: Francisco Javier Carrera Barrios

Simulador por turnos para la terminal. Cinco personas tienen que aguantar 10 días en un búnker durante un apocalipsis zombi.

## Cómo ejecutarlo

Hace falta Node.js. Desde la carpeta de `simulador.js`:

```bash
npm install readline-sync   # solo la primera vez
node simulador.js           # partida
node simulador.js demo      # demostración
```

`readline-sync` no viene con Node.js, por eso hay que instalarlo. Para el programa hasta que se escribe la respuesta.

En cada turno se escribe una acción: `racionar`, `explorar`, `reparar`, `cultivar` o `animar`. Da igual escribirla en mayúsculas o con espacios delante o detrás.

La demostración juega sola con la lista `estrategiaDePrueba` y para en cuanto hay victoria o derrota. Con estas reglas pierde en el turno 4 porque se acaba la energía. Si una acción de la lista no se puede pagar, pasa a la siguiente sin avanzar el turno.

## Reglas

Los valores iniciales están en `crearEstadoInicial()` y las acciones en `ACCIONES`.

Orden de cada turno:

1. Se muestra el estado y se pide una acción.
2. Si la acción no existe o no hay recursos para pagarla, se explica el motivo y se vuelve a preguntar. El turno no avanza.
3. Se aplican el coste y el efecto. Lo que se produce no pasa de la capacidad y la amenaza se queda entre 0 y 100.
4. Consumo: cada persona gasta 1 de agua, 2 de comida y 1 de energía. Con `racionar` el agua y la comida se dividen entre 2, redondeando hacia abajo. La energía no.
5. Incidente según la amenaza: de 0 a 39 nada, de 40 a 69 alarma exterior (-5 de moral) y de 70 a 100 ataque zombi (-1 superviviente y -10 de moral).
6. Se ajustan los límites y se guarda el resumen en el historial.
7. Se comprueba si la partida ha terminado.

Derrota: el agua, la comida, la energía o la moral llegan a 0, o no queda nadie.
Victoria: se completa el turno 10 con al menos una persona viva y la moral mayor que 0.

## Funciones

| Función | Qué hace |
|---|---|
| `crearEstadoInicial()` | Devuelve un estado nuevo con los valores del día 1. |
| `validarEstado(estado)` | Lanza un Error si falta un dato o hay un valor fuera de su límite. |
| `puedeEjecutarse(estado, accion)` | Devuelve `true` si la acción existe y se puede pagar. |
| `aplicarAccion(estado, accion)` | Devuelve un estado nuevo con el coste, el efecto y la amenaza aplicados. |
| `resolverTurno(estado, accion)` | Hace el turno entero y devuelve `{ estado, resumen }`. |
| `comprobarFinal(estado)` | Devuelve `{ terminado, resultado, motivo }`. Si la partida sigue, `resultado` es `null`. |

Ninguna función cambia el estado que recibe, los objetos se copian con `...`. Los turnos jugados se cuentan con `historial.length`.

## Diagrama

```text
crearEstadoInicial()
        |
        v
+-> mostrarEstado()
|       |
|       v
|   pedirAccion() <-----------------------+
|       |                                 |
|       +-- no existe o no se puede pagar-+
|       |
|       v
|   resolverTurno(): acción, consumo, incidente, límites, historial
|       |
|       v
|   comprobarFinal()
|       |
+-- sigue
        |
        v terminado
VICTORIA o DERROTA y el motivo
```

## Transcripción de una partida

```text
Te damos la bienvenida al Búnker 13. Mantén al grupo con vida durante 10 días.

=============== TURNO 1 de 10 ===============
Supervivientes: 5
Recursos: agua 24/40 | comida 30/50 | energía 18/30 | chatarra 6/20
Moral: 70/100 | Amenaza: 15/100

Acciones disponibles:
  - racionar: coste ninguno. Reduce a la mitad el consumo de agua y comida de este turno. Amenaza 0.
  - explorar: coste 2 de energía. Añade 8 de agua, 10 de comida y 4 de chatarra. Amenaza +15.
  - reparar: coste 3 de chatarra y 4 de energía. Añade 8 de energía. Amenaza -5.
  - cultivar: coste 2 de energía y 1 de agua. Añade 12 de comida. Amenaza +2.
  - animar: coste 1 de comida. Añade 12 de moral. Amenaza 0.

Escribe una acción (racionar, explorar, reparar, cultivar, animar):   EXPLORAR 

--- Resumen del turno 1 ---
Acción elegida: explorar
Consumo: 5 de agua, 10 de comida y 5 de energía
Incidente: Ninguno (No hay cambios)
Recursos: agua 27/40 | comida 30/50 | energía 11/30 | chatarra 10/20
Amenaza: 30 | Moral: 70 | Supervivientes: 5

=============== TURNO 2 de 10 ===============
Supervivientes: 5
Recursos: agua 27/40 | comida 30/50 | energía 11/30 | chatarra 10/20
Moral: 70/100 | Amenaza: 30/100

Acciones disponibles:
  - racionar: coste ninguno. Reduce a la mitad el consumo de agua y comida de este turno. Amenaza 0.
  - explorar: coste 2 de energía. Añade 8 de agua, 10 de comida y 4 de chatarra. Amenaza +15.
  - reparar: coste 3 de chatarra y 4 de energía. Añade 8 de energía. Amenaza -5.
  - cultivar: coste 2 de energía y 1 de agua. Añade 12 de comida. Amenaza +2.
  - animar: coste 1 de comida. Añade 12 de moral. Amenaza 0.

Escribe una acción (racionar, explorar, reparar, cultivar, animar): dormir
"dormir" no es una acción válida. Escribe una de estas: racionar, explorar, reparar, cultivar, animar.

Escribe una acción (racionar, explorar, reparar, cultivar, animar): explorar

--- Resumen del turno 2 ---
Acción elegida: explorar
Consumo: 5 de agua, 10 de comida y 5 de energía
Incidente: Alarma exterior (Resta 5 de moral)
Recursos: agua 30/40 | comida 30/50 | energía 4/30 | chatarra 14/20
Amenaza: 45 | Moral: 65 | Supervivientes: 5

=============== TURNO 3 de 10 ===============
Supervivientes: 5
Recursos: agua 30/40 | comida 30/50 | energía 4/30 | chatarra 14/20
Moral: 65/100 | Amenaza: 45/100

Acciones disponibles:
  - racionar: coste ninguno. Reduce a la mitad el consumo de agua y comida de este turno. Amenaza 0.
  - explorar: coste 2 de energía. Añade 8 de agua, 10 de comida y 4 de chatarra. Amenaza +15.
  - reparar: coste 3 de chatarra y 4 de energía. Añade 8 de energía. Amenaza -5.
  - cultivar: coste 2 de energía y 1 de agua. Añade 12 de comida. Amenaza +2.
  - animar: coste 1 de comida. Añade 12 de moral. Amenaza 0.

Escribe una acción (racionar, explorar, reparar, cultivar, animar): explorar

--- Resumen del turno 3 ---
Acción elegida: explorar
Consumo: 5 de agua, 10 de comida y 5 de energía
Incidente: Alarma exterior (Resta 5 de moral)
Recursos: agua 33/40 | comida 30/50 | energía 0/30 | chatarra 18/20
Amenaza: 60 | Moral: 60 | Supervivientes: 5

========================================
DERROTA
Motivo: Se ha acabado la energía.
========================================
```

## Estrategias

| Estrategia | Acciones | Resultado |
|---|---|---|
| Ganadora | No hay ninguna con estas reglas. La que más dura es racionar, racionar, reparar, racionar, racionar | Derrota en el turno 5, sin comida ni energía |
| Perdedora | explorar 10 veces | Derrota en el turno 3, sin energía |

Explorar consigue más recursos que cultivar (8 de agua, 10 de comida y 4 de chatarra contra 12 de comida), pero sube la amenaza 15 puntos en vez de 2. Explorando todos los días la amenaza pasa a 30, 45 y 60, y ya hay alarmas exteriores. Si quedara energía, en el turno 4 llegaría a 75 y empezarían los ataques zombi: cada día moriría una persona y la moral bajaría 10.

## Por qué no se puede ganar

La energía empieza en 18 y el grupo gasta 5 al día. Solo `reparar` da energía: cuesta 4 y da 8, así que incluso reparando se pierde 1 al día. Además necesita 3 de chatarra, y para conseguir más hay que explorar, que gasta 2 de energía. Se han probado todas las partidas posibles (686) y ninguna pasa del turno 5.
