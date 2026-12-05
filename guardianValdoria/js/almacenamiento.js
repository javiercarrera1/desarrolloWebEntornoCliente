const CLAVE_GUARDADO = 'valdoria:save:v2';

// try/catch por si el navegador no deja usar localStorage
function guardarPartida() {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(estado));
  } catch (error) {
    console.warn('No se pudo guardar la partida');
  }
}

function borrarPartida() {
  try {
    localStorage.removeItem(CLAVE_GUARDADO);
  } catch (error) {
    console.warn('No se pudo borrar la partida');
  }
}

function esPartidaValida(partida) {
  const guardia = datos.juego.guardia;

  if (!partida || partida.version !== datos.juego.version) {
    return false;
  }
  if (!['puerta', 'pulso', 'fin'].includes(partida.fase)) {
    return false;
  }
  if (!Array.isArray(partida.ordenVisitantes) || partida.ordenVisitantes.length !== guardia.visitantesPorGuardia) {
    return false;
  }
  for (let i = 0; i < partida.ordenVisitantes.length; i++) {
    if (buscarVisitante(partida.ordenVisitantes[i]) === null) {
      return false;
    }
  }
  if (typeof partida.turno !== 'number' || partida.turno < 0 || partida.turno > guardia.turnos) {
    return false;
  }
  for (let i = 0; i < ESTADISTICAS.length; i++) {
    const valor = partida[ESTADISTICAS[i]];
    if (typeof valor !== 'number' || valor < 0 || valor > 100) {
      return false;
    }
  }
  if (!Array.isArray(partida.residentes) || !Array.isArray(partida.hitosProcesados)) {
    return false;
  }
  if (!Array.isArray(partida.decisiones) || partida.decisiones.length !== partida.turno) {
    return false;
  }
  if (partida.fase === 'pulso' && !partida.resumenPulso) {
    return false;
  }
  return true;
}

// Devuelve true si había una partida válida y la recupera
function cargarPartida() {
  let partida;
  try {
    partida = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
  } catch (error) {
    return false;
  }

  if (!esPartidaValida(partida)) {
    return false;
  }
  estado = partida;
  return true;
}
