let estado = null;

function elegirVisitantes(cantidad) {
  const disponibles = [];
  for (let i = 0; i < datos.catalogoVisitantes.length; i++) {
    disponibles.push(datos.catalogoVisitantes[i].id);
  }

  // Se saca un id al azar y se quita de la lista para que no se repita
  const elegidos = [];
  for (let i = 0; i < cantidad; i++) {
    const posicion = Math.floor(Math.random() * disponibles.length);
    elegidos.push(disponibles[posicion]);
    disponibles.splice(posicion, 1);
  }
  return elegidos;
}

function crearPartida() {
  estado = {
    version: datos.juego.version,
    fase: 'puerta',
    ordenVisitantes: elegirVisitantes(datos.juego.guardia.visitantesPorGuardia),
    turno: 0,
    interrogadoActual: false,
    moral: datos.estadoInicial.moral,
    seguridad: datos.estadoInicial.seguridad,
    prosperidad: datos.estadoInicial.prosperidad,
    habitantesIniciales: datos.estadoInicial.habitantesIniciales,
    residentes: [],
    decisiones: [],
    hitosProcesados: [],
    resumenPulso: null,
    ultimaDecision: null,
    motivoFin: ''
  };
}

function visitanteActual() {
  return buscarVisitante(estado.ordenVisitantes[estado.turno]);
}
