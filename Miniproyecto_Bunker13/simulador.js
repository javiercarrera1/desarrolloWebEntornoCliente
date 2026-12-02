// Búnker 13 - simulador de supervivencia
// Autor: Francisco Javier Carrera Barrios
// Antes de ejecutar: npm install readline-sync
// Partida: node simulador.js / Demostración: node simulador.js demo

// para leer la respuesta del jugador en la terminal
const readlineSync = require("readline-sync");


// constantes

const MAX_TURNOS = 10;

// limites de moral y amenaza
const VALOR_MINIMO = 0;
const VALOR_MAXIMO = 100;

// recursos que tienen capacidad maxima
const RECURSOS_CON_CAPACIDAD = ["agua", "comida", "energia", "chatarra"];

// nombres para mostrar en pantalla
const NOMBRES_RECURSOS = {
  agua: "agua",
  comida: "comida",
  energia: "energía",
  moral: "moral",
  chatarra: "chatarra",
};

// consumo diario de cada persona
const CONSUMO_POR_PERSONA = {
  agua: 1,
  comida: 2,
  energia: 1,
};

// acciones: coste, efecto y cambio de amenaza
const ACCIONES = {
  racionar: {
    descripcion: "Reduce a la mitad el consumo de agua y comida de este turno",
    coste: {},
    efecto: {},
    cambioAmenaza: 0,
  },
  explorar: {
    descripcion: "Añade 8 de agua, 10 de comida y 4 de chatarra",
    coste: { energia: 2 },
    efecto: { agua: 8, comida: 10, chatarra: 4 },
    cambioAmenaza: 15,
  },
  reparar: {
    descripcion: "Añade 8 de energía",
    coste: { chatarra: 3, energia: 4 },
    efecto: { energia: 8 },
    cambioAmenaza: -5,
  },
  cultivar: {
    descripcion: "Añade 12 de comida",
    coste: { energia: 2, agua: 1 },
    efecto: { comida: 12 },
    cambioAmenaza: 2,
  },
  animar: {
    descripcion: "Añade 12 de moral",
    coste: { comida: 1 },
    efecto: { moral: 12 },
    cambioAmenaza: 0,
  },
};

const NOMBRES_ACCIONES = ["racionar", "explorar", "reparar", "cultivar", "animar"];

// acciones del modo demo
const estrategiaDePrueba = [
  "explorar", "reparar", "cultivar", "explorar", "animar",
  "cultivar", "reparar", "explorar", "cultivar", "animar",
];


// funciones auxiliares

// deja el valor entre minimo y maximo
function limitar(valor, minimo, maximo) {
  if (valor < minimo) {
    return minimo;
  }
  if (valor > maximo) {
    return maximo;
  }
  return valor;
}

// lanza un error si el valor no es un entero entre minimo y maximo
function comprobarEnteroEnRango(valor, minimo, maximo, nombre) {
  if (Number.isInteger(valor) === false) {
    throw new Error('El dato "' + nombre + '" falta o no es un número entero.');
  }
  if (valor < minimo || valor > maximo) {
    throw new Error(
      'El dato "' + nombre + '" vale ' + valor + " y debe estar entre " + minimo + " y " + maximo + "."
    );
  }
}

// pasa { energia: 2, agua: 1 } a "2 de energía y 1 de agua"
function describirCantidades(cantidades) {
  let partes = [];
  for (let recurso in cantidades) {
    partes.push(cantidades[recurso] + " de " + NOMBRES_RECURSOS[recurso]);
  }

  if (partes.length === 0) {
    return "ninguno";
  }

  // comas entre partes y "y" antes de la ultima
  let texto = partes[0];
  for (let i = 1; i < partes.length; i++) {
    if (i === partes.length - 1) {
      texto = texto + " y " + partes[i];
    } else {
      texto = texto + ", " + partes[i];
    }
  }
  return texto;
}

// mensaje con los recursos que faltan para la accion
function explicarFaltaDeRecursos(estado, accion) {
  let coste = ACCIONES[accion].coste;
  let faltas = [];

  for (let recurso in coste) {
    let tienes = estado.recursos[recurso];
    if (tienes < coste[recurso]) {
      faltas.push(
        "necesitas " + coste[recurso] + " de " + NOMBRES_RECURSOS[recurso] + " y solo tienes " + tienes
      );
    }
  }

  return "No puedes " + accion + ": " + faltas.join("; ") + ". Elige otra acción.";
}

// 0-39 nada, 40-69 alarma exterior, 70-100 ataque zombi
function elegirIncidente(amenaza) {
  if (amenaza >= 70) {
    return {
      nombre: "Ataque zombi",
      descripcion: "Resta 1 superviviente y 10 de moral",
      moral: -10,
      supervivientes: -1,
    };
  }
  if (amenaza >= 40) {
    return {
      nombre: "Alarma exterior",
      descripcion: "Resta 5 de moral",
      moral: -5,
      supervivientes: 0,
    };
  }
  return {
    nombre: "Ninguno",
    descripcion: "No hay cambios",
    moral: 0,
    supervivientes: 0,
  };
}

// copia del estado con los valores dentro de sus limites
function ajustarLimites(estado) {
  let recursos = { ...estado.recursos };

  for (let i = 0; i < RECURSOS_CON_CAPACIDAD.length; i++) {
    let recurso = RECURSOS_CON_CAPACIDAD[i];
    recursos[recurso] = limitar(recursos[recurso], 0, estado.capacidad[recurso]);
  }
  recursos.moral = limitar(recursos.moral, VALOR_MINIMO, VALOR_MAXIMO);

  return {
    ...estado,
    supervivientes: Math.max(estado.supervivientes, 0),
    recursos: recursos,
    amenaza: limitar(estado.amenaza, VALOR_MINIMO, VALOR_MAXIMO),
  };
}


// funciones principales

// estado del dia 1
function crearEstadoInicial() {
  const estadoInicial = {
    turno: 1,
    supervivientes: 5,
    recursos: {
      agua: 24,
      comida: 30,
      energia: 18,
      moral: 70,
      chatarra: 6,
    },
    capacidad: {
      agua: 40,
      comida: 50,
      energia: 30,
      chatarra: 20,
    },
    amenaza: 15,
    historial: [],
  };
  return estadoInicial;
}

// comprueba que el estado tenga todos los datos y sean validos, si no lanza Error
function validarEstado(estado) {
  if (typeof estado !== "object" || estado === null) {
    throw new Error("El estado no existe o no es un objeto.");
  }

  comprobarEnteroEnRango(estado.turno, 1, MAX_TURNOS, "turno");
  comprobarEnteroEnRango(estado.supervivientes, 0, Infinity, "supervivientes");

  if (typeof estado.recursos !== "object" || estado.recursos === null) {
    throw new Error("Faltan los recursos del búnker.");
  }
  if (typeof estado.capacidad !== "object" || estado.capacidad === null) {
    throw new Error("Falta la capacidad de los recursos.");
  }

  // cada recurso entre 0 y su capacidad
  for (let i = 0; i < RECURSOS_CON_CAPACIDAD.length; i++) {
    let recurso = RECURSOS_CON_CAPACIDAD[i];
    let capacidad = estado.capacidad[recurso];
    comprobarEnteroEnRango(capacidad, 1, Infinity, "capacidad de " + recurso);
    comprobarEnteroEnRango(estado.recursos[recurso], 0, capacidad, recurso);
  }

  comprobarEnteroEnRango(estado.recursos.moral, VALOR_MINIMO, VALOR_MAXIMO, "moral");
  comprobarEnteroEnRango(estado.amenaza, VALOR_MINIMO, VALOR_MAXIMO, "amenaza");

  if (Array.isArray(estado.historial) === false) {
    throw new Error("El historial debe ser una lista.");
  }

  return true;
}

// true si la accion existe y se puede pagar
function puedeEjecutarse(estado, accion) {
  if (NOMBRES_ACCIONES.includes(accion) === false) {
    return false;
  }

  let coste = ACCIONES[accion].coste;
  for (let recurso in coste) {
    if (estado.recursos[recurso] < coste[recurso]) {
      return false;
    }
  }
  return true;
}

// aplica coste, efecto y amenaza. devuelve un estado nuevo
function aplicarAccion(estado, accion) {
  if (puedeEjecutarse(estado, accion) === false) {
    throw new Error('La acción "' + accion + '" no existe o no se puede pagar.');
  }

  let datos = ACCIONES[accion];
  let recursos = { ...estado.recursos };

  // pagar coste
  for (let recurso in datos.coste) {
    recursos[recurso] = recursos[recurso] - datos.coste[recurso];
  }

  // sumar efecto sin pasar la capacidad (moral max 100)
  for (let recurso in datos.efecto) {
    let maximo;
    if (recurso === "moral") {
      maximo = VALOR_MAXIMO;
    } else {
      maximo = estado.capacidad[recurso];
    }
    recursos[recurso] = limitar(recursos[recurso] + datos.efecto[recurso], 0, maximo);
  }

  let amenaza = limitar(estado.amenaza + datos.cambioAmenaza, VALOR_MINIMO, VALOR_MAXIMO);

  return {
    ...estado,
    recursos: recursos,
    capacidad: { ...estado.capacidad },
    amenaza: amenaza,
  };
}

// turno completo: accion, consumo, incidente, limites, historial y siguiente turno
function resolverTurno(estado, accion) {
  validarEstado(estado);

  let trasAccion = aplicarAccion(estado, accion);

  // consumo con las personas que hay ahora
  let personas = trasAccion.supervivientes;
  let consumoAgua = personas * CONSUMO_POR_PERSONA.agua;
  let consumoComida = personas * CONSUMO_POR_PERSONA.comida;
  let consumoEnergia = personas * CONSUMO_POR_PERSONA.energia;

  // racionar: mitad de agua y comida, la energia igual
  if (accion === "racionar") {
    consumoAgua = Math.floor(consumoAgua / 2);
    consumoComida = Math.floor(consumoComida / 2);
  }

  // si no llega, se queda en 0
  let trasConsumo = {
    ...trasAccion,
    recursos: {
      ...trasAccion.recursos,
      agua: Math.max(trasAccion.recursos.agua - consumoAgua, 0),
      comida: Math.max(trasAccion.recursos.comida - consumoComida, 0),
      energia: Math.max(trasAccion.recursos.energia - consumoEnergia, 0),
    },
  };

  // incidente segun la amenaza
  let incidente = elegirIncidente(trasConsumo.amenaza);
  let trasIncidente = {
    ...trasConsumo,
    supervivientes: trasConsumo.supervivientes + incidente.supervivientes,
    recursos: {
      ...trasConsumo.recursos,
      moral: trasConsumo.recursos.moral + incidente.moral,
    },
  };

  let ajustado = ajustarLimites(trasIncidente);
  let resumen = {
    turno: estado.turno,
    accion: accion,
    consumo: { agua: consumoAgua, comida: consumoComida, energia: consumoEnergia },
    incidente: incidente.nombre,
    efectoIncidente: incidente.descripcion,
    recursos: { ...ajustado.recursos },
    amenaza: ajustado.amenaza,
    supervivientes: ajustado.supervivientes,
  };

  // copia del historial para no tocar el anterior
  let historial = estado.historial.slice();
  historial.push(resumen);
  let conHistorial = {
    ...ajustado,
    historial: historial,
  };

  // si no ha terminado, siguiente turno
  let final = comprobarFinal(conHistorial);
  let estadoFinal = conHistorial;
  if (final.terminado === false) {
    estadoFinal = { ...conHistorial, turno: conHistorial.turno + 1 };
  }

  return { estado: estadoFinal, resumen: resumen };
}

// devuelve { terminado, resultado, motivo }. resultado es null si la partida sigue
function comprobarFinal(estado) {
  let motivos = [];

  if (estado.supervivientes <= 0) {
    motivos.push("No queda ningún superviviente.");
  }
  if (estado.recursos.agua <= 0) {
    motivos.push("Se ha acabado el agua.");
  }
  if (estado.recursos.comida <= 0) {
    motivos.push("Se ha acabado la comida.");
  }
  if (estado.recursos.energia <= 0) {
    motivos.push("Se ha acabado la energía.");
  }
  if (estado.recursos.moral <= 0) {
    motivos.push("La moral ha llegado a 0.");
  }

  if (motivos.length > 0) {
    return { terminado: true, resultado: "derrota", motivo: motivos.join(" ") };
  }

  // el historial tiene un resumen por turno jugado
  let turnosCompletados = estado.historial.length;
  if (turnosCompletados >= MAX_TURNOS && estado.supervivientes >= 1 && estado.recursos.moral > 0) {
    return {
      terminado: true,
      resultado: "victoria",
      motivo:
        "Se ha completado el turno " + MAX_TURNOS + " con " + estado.supervivientes +
        " superviviente(s) y la moral en " + estado.recursos.moral + ".",
    };
  }

  return { terminado: false, resultado: null, motivo: "La partida sigue." };
}


// funciones para mostrar

// "agua 24/40 | comida 30/50 | ..."
function textoRecursos(recursos, capacidad) {
  let partes = [];
  for (let i = 0; i < RECURSOS_CON_CAPACIDAD.length; i++) {
    let recurso = RECURSOS_CON_CAPACIDAD[i];
    partes.push(NOMBRES_RECURSOS[recurso] + " " + recursos[recurso] + "/" + capacidad[recurso]);
  }
  return partes.join(" | ");
}

// estado del bunker y acciones
function mostrarEstado(estado) {
  console.log("");
  console.log("=============== TURNO " + estado.turno + " de " + MAX_TURNOS + " ===============");
  console.log("Supervivientes: " + estado.supervivientes);
  console.log("Recursos: " + textoRecursos(estado.recursos, estado.capacidad));
  console.log("Moral: " + estado.recursos.moral + "/100 | Amenaza: " + estado.amenaza + "/100");
  console.log("");
  console.log("Acciones disponibles:");

  for (let i = 0; i < NOMBRES_ACCIONES.length; i++) {
    let nombre = NOMBRES_ACCIONES[i];
    let datos = ACCIONES[nombre];

    let signo = "";
    if (datos.cambioAmenaza > 0) {
      signo = "+";
    }

    console.log(
      "  - " + nombre + ": coste " + describirCantidades(datos.coste) + ". " +
      datos.descripcion + ". Amenaza " + signo + datos.cambioAmenaza + "."
    );
  }
}

// resumen del turno
function mostrarResumen(resumen, capacidad) {
  console.log("");
  console.log("--- Resumen del turno " + resumen.turno + " ---");
  console.log("Acción elegida: " + resumen.accion);
  console.log("Consumo: " + describirCantidades(resumen.consumo));
  console.log("Incidente: " + resumen.incidente + " (" + resumen.efectoIncidente + ")");
  console.log("Recursos: " + textoRecursos(resumen.recursos, capacidad));
  console.log(
    "Amenaza: " + resumen.amenaza + " | Moral: " + resumen.recursos.moral +
    " | Supervivientes: " + resumen.supervivientes
  );
}

// VICTORIA o DERROTA y el motivo
function mostrarResultado(final) {
  console.log("");
  console.log("========================================");
  if (final.resultado === "victoria") {
    console.log("VICTORIA");
  } else {
    console.log("DERROTA");
  }
  console.log("Motivo: " + final.motivo);
  console.log("========================================");
}


// partida y demo

// pregunta hasta que la accion exista y se pueda pagar
function pedirAccion(estado) {
  let accion = "";
  let valida = false;

  while (valida === false) {
    let respuesta = readlineSync.question(
      "\nEscribe una acción (" + NOMBRES_ACCIONES.join(", ") + "): "
    );

    accion = respuesta.trim().toLowerCase();

    if (accion === "") {
      console.log("No has escrito ninguna acción. Inténtalo de nuevo.");
    } else if (NOMBRES_ACCIONES.includes(accion) === false) {
      console.log(
        '"' + respuesta.trim() + '" no es una acción válida. ' +
        "Escribe una de estas: " + NOMBRES_ACCIONES.join(", ") + "."
      );
    } else if (puedeEjecutarse(estado, accion) === false) {
      console.log(explicarFaltaDeRecursos(estado, accion));
    } else {
      valida = true;
    }
  }

  return accion;
}

// partida normal, maximo 10 turnos
function jugarPartida() {
  console.log("Te damos la bienvenida al Búnker 13. Mantén al grupo con vida durante 10 días.");

  let estado = crearEstadoInicial();
  validarEstado(estado);
  let final = comprobarFinal(estado);

  while (final.terminado === false && estado.historial.length < MAX_TURNOS) {
    mostrarEstado(estado);
    let accion = pedirAccion(estado);
    let resultado = resolverTurno(estado, accion);
    estado = resultado.estado;
    mostrarResumen(resultado.resumen, estado.capacidad);
    final = comprobarFinal(estado);
  }

  mostrarResultado(final);
}

// demo con estrategiaDePrueba, para si hay victoria o derrota
// si una accion no se puede pagar se pasa a la siguiente en el mismo turno
function jugarDemostracion() {
  console.log("MODO DE DEMOSTRACIÓN");
  console.log("Estrategia: " + estrategiaDePrueba.join(", "));

  let estado = crearEstadoInicial();
  validarEstado(estado);
  let final = comprobarFinal(estado);
  mostrarEstado(estado);

  for (let i = 0; i < estrategiaDePrueba.length && final.terminado === false; i++) {
    let accion = estrategiaDePrueba[i];

    if (puedeEjecutarse(estado, accion) === false) {
      console.log("");
      console.log("Turno " + estado.turno + ": " + explicarFaltaDeRecursos(estado, accion));
      console.log("Se usa la siguiente acción de la lista para el mismo turno.");
    } else {
      let resultado = resolverTurno(estado, accion);
      estado = resultado.estado;
      mostrarResumen(resultado.resumen, estado.capacidad);
      final = comprobarFinal(estado);
    }
  }

  if (final.terminado) {
    mostrarResultado(final);
  } else {
    console.log("");
    console.log("La lista de acciones se ha terminado antes de acabar la partida.");
  }
}

// con "demo" juega la demostracion, si no la partida normal
function iniciar() {
  let modo = process.argv[2];
  if (modo === "demo") {
    jugarDemostracion();
  } else {
    jugarPartida();
  }
}


iniciar();
