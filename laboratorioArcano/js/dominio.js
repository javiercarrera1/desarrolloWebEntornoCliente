// Recetas y reglas del juego. No usa el DOM.

export const VERSION = 1;

// Nombre que se muestra de cada sustancia
export const NOMBRES = new Map([
  ["agua", "Agua"],
  ["fuego", "Fuego"],
  ["aire", "Aire"],
  ["tierra", "Tierra"],
  ["cristal", "Cristal"],
  ["planta", "Planta"],
  ["vapor", "Vapor"],
  ["chispa", "Chispa"],
  ["barro", "Barro"],
  ["extracto", "Extracto"],
  ["prisma", "Prisma"],
  ["nube_luminosa", "Nube luminosa"],
  ["luz_eterna", "Luz eterna"],
  ["unguento", "Ungüento"],
  ["antidoto", "Antídoto"],
]);

export const INGREDIENTES_INICIALES = ["agua", "fuego", "aire", "tierra", "cristal", "planta"];

// Reto de la URL y sustancia que hay que conseguir
export const RETOS = new Map([
  ["luz", "luz_eterna"],
  ["antidoto", "antidoto"],
]);

// Misma clave para (a, b) y (b, a)
export function clavePareja(a, b) {
  if (a < b) {
    return a + "+" + b;
  }
  return b + "+" + a;
}

// [ingrediente A, ingrediente B, resultado]
const LISTA_RECETAS = [
  ["agua", "fuego", "vapor"],
  ["aire", "fuego", "chispa"],
  ["tierra", "agua", "barro"],
  ["planta", "agua", "extracto"],
  ["chispa", "cristal", "prisma"],
  ["vapor", "prisma", "nube_luminosa"],
  ["nube_luminosa", "cristal", "luz_eterna"],
  ["extracto", "barro", "unguento"],
  ["unguento", "vapor", "antidoto"],
];

// Clave de la pareja -> resultado
export const RECETAS = new Map();
// Resultado -> pareja que lo produce
export const ORIGEN = new Map();

for (const receta of LISTA_RECETAS) {
  RECETAS.set(clavePareja(receta[0], receta[1]), receta[2]);
  ORIGEN.set(receta[2], [receta[0], receta[1]]);
}

export function nombre(id) {
  if (NOMBRES.has(id)) {
    return NOMBRES.get(id);
  }
  return id;
}

export function crearEstadoInicial(reto) {
  if (!RETOS.has(reto)) {
    reto = "luz";
  }
  return {
    version: VERSION,
    reto: reto,
    descubrimientos: [],
    intentos: 0,
    estado: "enCurso",
    descubiertoEn: null,
  };
}

// Ingredientes iniciales más los descubiertos
export function ingredientesDisponibles(estado) {
  return new Set([...INGREDIENTES_INICIALES, ...estado.descubrimientos]);
}

// Devuelve { estado, resultado }. Si se rechaza, el estado no cambia.
export function combinar(estado, a, b, fecha = new Date()) {
  if (estado.estado === "victoria") {
    return { estado: estado, resultado: { tipo: "rechazado", motivo: "partidaTerminada" } };
  }
  if (!a || !b) {
    return { estado: estado, resultado: { tipo: "rechazado", motivo: "seleccionVacia" } };
  }

  const disponibles = ingredientesDisponibles(estado);
  if (!disponibles.has(a) || !disponibles.has(b)) {
    return { estado: estado, resultado: { tipo: "rechazado", motivo: "noDisponible" } };
  }

  // A partir de aquí la pulsación es válida y cuenta como intento
  const nuevo = {
    ...estado,
    descubrimientos: [...estado.descubrimientos],
    intentos: estado.intentos + 1,
  };
  const producto = RECETAS.get(clavePareja(a, b));

  if (producto === undefined) {
    return { estado: nuevo, resultado: { tipo: "sinReceta", a: a, b: b } };
  }
  if (nuevo.descubrimientos.includes(producto)) {
    return { estado: nuevo, resultado: { tipo: "conocido", a: a, b: b, producto: producto } };
  }

  nuevo.descubrimientos.push(producto);

  if (producto === RETOS.get(estado.reto)) {
    nuevo.estado = "victoria";
    nuevo.descubiertoEn = fecha.toISOString();
    return { estado: nuevo, resultado: { tipo: "victoria", a: a, b: b, producto: producto } };
  }
  return { estado: nuevo, resultado: { tipo: "nuevo", a: a, b: b, producto: producto } };
}

// Recetas ya descubiertas, para el cuaderno y el recetario
export function recetasDescubiertas(estado) {
  const lista = [];
  for (const producto of estado.descubrimientos) {
    const pareja = ORIGEN.get(producto);
    lista.push({ a: pareja[0], b: pareja[1], producto: producto });
  }
  return lista;
}

export function esFechaISO(texto) {
  if (typeof texto !== "string") {
    return false;
  }
  const formato = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/;
  if (!formato.test(texto)) {
    return false;
  }
  return !isNaN(new Date(texto).getTime());
}

// Comprueba lo leído del almacenamiento.
// Devuelve { valido: true, estado } o { valido: false, errores }.
export function validarProgreso(valor) {
  const errores = [];

  if (valor === null || typeof valor !== "object" || Array.isArray(valor)) {
    return { valido: false, errores: ["No es un objeto"] };
  }

  // Tipos y límites
  if (valor.version !== VERSION) {
    errores.push("version debe ser 1");
  }
  if (!RETOS.has(valor.reto)) {
    errores.push("reto debe ser luz o antidoto");
  }
  if (!Number.isInteger(valor.intentos) || valor.intentos < 0) {
    errores.push("intentos debe ser un entero no negativo");
  }
  if (valor.estado !== "enCurso" && valor.estado !== "victoria") {
    errores.push("estado debe ser enCurso o victoria");
  }
  if (valor.descubiertoEn !== null && !esFechaISO(valor.descubiertoEn)) {
    errores.push("descubiertoEn debe ser null o una fecha ISO");
  }
  if (!Array.isArray(valor.descubrimientos)) {
    errores.push("descubrimientos debe ser un array");
  }
  if (errores.length > 0) {
    return { valido: false, errores: errores };
  }

  // Cada descubrimiento debe existir, no repetirse y poder obtenerse
  // con lo que había antes
  const disponibles = new Set(INGREDIENTES_INICIALES);
  for (const id of valor.descubrimientos) {
    if (!ORIGEN.has(id)) {
      errores.push("Descubrimiento desconocido: " + id);
    } else if (disponibles.has(id)) {
      errores.push("Descubrimiento repetido: " + id);
    } else {
      const pareja = ORIGEN.get(id);
      if (!disponibles.has(pareja[0]) || !disponibles.has(pareja[1])) {
        errores.push("No se puede obtener " + id);
      }
      disponibles.add(id);
    }
  }

  // Coherencia entre campos
  if (valor.intentos < valor.descubrimientos.length) {
    errores.push("Hay más descubrimientos que intentos");
  }
  const objetivo = RETOS.get(valor.reto);
  const ultimo = valor.descubrimientos[valor.descubrimientos.length - 1];
  if (valor.estado === "victoria") {
    if (ultimo !== objetivo) {
      errores.push("Victoria sin el objetivo como último descubrimiento");
    }
    if (valor.descubiertoEn === null) {
      errores.push("Victoria sin fecha");
    }
  } else {
    if (valor.descubrimientos.includes(objetivo)) {
      errores.push("Objetivo descubierto pero la partida sigue en curso");
    }
    if (valor.descubiertoEn !== null) {
      errores.push("Partida en curso con fecha de victoria");
    }
  }

  if (errores.length > 0) {
    return { valido: false, errores: errores };
  }
  return {
    valido: true,
    estado: {
      version: valor.version,
      reto: valor.reto,
      descubrimientos: [...valor.descubrimientos],
      intentos: valor.intentos,
      estado: valor.estado,
      descubiertoEn: valor.descubiertoEn,
    },
  };
}

// Lee ?reto= de la URL. Si falta o no es válido se usa "luz".
export function retoDesdeURL(direccion) {
  const valor = new URL(direccion).searchParams.get("reto");
  if (RETOS.has(valor)) {
    return valor;
  }
  return "luz";
}

// Clase que guarda la partida actual y usa un repositorio para guardarla.
// Se usa una clase porque el estado cambia en cada intento y siempre
// hay que guardarlo igual. El repositorio se puede cambiar por uno en memoria.
export class Laboratorio {
  constructor(reto, repositorio) {
    this.repositorio = repositorio;
    this.puedeGuardar = true;
    this.aviso = "";
    this.estado = this.recuperar(reto);
  }

  // Carga la partida guardada o empieza una nueva
  recuperar(reto) {
    const carga = this.repositorio.cargar();

    if (!carga.ok) {
      if (carga.motivo === "bloqueado") {
        this.puedeGuardar = false;
        this.aviso = "No se puede guardar el progreso, pero puedes seguir jugando.";
      } else {
        this.aviso = "El progreso guardado estaba dañado y no se ha podido recuperar. Puedes seguir jugando.";
      }
      return this.empezar(reto);
    }

    if (carga.valor === null) {
      return this.empezar(reto);
    }

    const validacion = validarProgreso(carga.valor);
    if (!validacion.valido) {
      this.aviso = "El progreso guardado no era válido. Empieza una partida nueva.";
      return this.empezar(reto);
    }

    // Si el reto de la URL es otro, empieza una partida nueva
    if (validacion.estado.reto !== reto) {
      return this.empezar(reto);
    }

    return validacion.estado;
  }

  empezar(reto) {
    const estado = crearEstadoInicial(reto);
    this.guardar(estado);
    return estado;
  }

  guardar(estado) {
    if (!this.puedeGuardar) {
      return;
    }
    const respuesta = this.repositorio.guardar(estado);
    if (!respuesta.ok) {
      this.puedeGuardar = false;
      this.aviso = "No se puede guardar el progreso, pero puedes seguir jugando.";
    }
  }

  combinar(a, b) {
    const respuesta = combinar(this.estado, a, b);
    if (respuesta.resultado.tipo !== "rechazado") {
      this.estado = respuesta.estado;
      this.guardar(this.estado);
    }
    return respuesta.resultado;
  }

  nuevaPartida() {
    this.estado = this.empezar(this.estado.reto);
  }

  objetivo() {
    return RETOS.get(this.estado.reto);
  }

  terminado() {
    return this.estado.estado === "victoria";
  }

  disponibles() {
    return [...ingredientesDisponibles(this.estado)];
  }

  recetasConocidas() {
    return recetasDescubiertas(this.estado);
  }
}
