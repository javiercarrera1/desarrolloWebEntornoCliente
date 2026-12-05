const ESTADISTICAS = ['moral', 'seguridad', 'prosperidad'];

function limitar(valor) {
  return Math.max(0, Math.min(100, Math.round(valor)));
}

// Devuelve una lista con lo que ha cambiado cada estadística
function aplicarEfecto(efecto) {
  const cambios = [];
  for (let i = 0; i < ESTADISTICAS.length; i++) {
    const nombre = ESTADISTICAS[i];
    const suma = efecto[nombre] || 0;
    if (suma !== 0) {
      const antes = estado[nombre];
      estado[nombre] = limitar(antes + suma);
      cambios.push({ estadistica: nombre, cambio: estado[nombre] - antes });
    }
  }
  return cambios;
}

function estadisticaAgotada() {
  for (let i = 0; i < ESTADISTICAS.length; i++) {
    if (estado[ESTADISTICAS[i]] <= 0) {
      return ESTADISTICAS[i];
    }
  }
  return '';
}

function tocaPulso() {
  const pulsos = datos.juego.guardia.pulsos;
  return pulsos.includes(estado.turno) && !estado.hitosProcesados.includes(estado.turno);
}

function terminar(motivo) {
  estado.fase = 'fin';
  estado.motivoFin = motivo;
}

function interrogar() {
  if (estado.fase === 'puerta' && !estado.interrogadoActual) {
    estado.interrogadoActual = true;
  }
}

function decidir(accion) {
  if (estado.fase !== 'puerta') {
    return;
  }

  const visitante = visitanteActual();
  let cambios;

  if (accion === 'aceptar') {
    cambios = aplicarEfecto(visitante.efectoEntrada);
    estado.residentes.push({
      id: visitante.id,
      nombre: visitante.nombre,
      oficio: visitante.oficio,
      turnoIngreso: estado.turno + 1,
      vivo: true,
      haTrabajado: false,
      turnoTrabajo: 0
    });
  } else {
    cambios = aplicarEfecto(visitante.efectoRechazo);
  }

  estado.turno++;
  estado.decisiones.push({ id: visitante.id, accion: accion });
  estado.interrogadoActual = false;
  estado.ultimaDecision = { nombre: visitante.nombre, accion: accion, cambios: cambios };

  const agotada = estadisticaAgotada();
  if (agotada !== '') {
    terminar(agotada);
  } else if (tocaPulso()) {
    procesarPulso();
  } else if (estado.turno >= datos.juego.guardia.turnos) {
    terminar('completa');
  }
}

function procesarPulso() {
  const mantenimiento = datos.pulso.mantenimiento;
  const trabajo = datos.pulso.trabajo;

  const resumen = {
    numero: datos.juego.guardia.pulsos.indexOf(estado.turno) + 1,
    turno: estado.turno,
    mantenimiento: [],
    trabajos: []
  };

  for (let i = 0; i < ESTADISTICAS.length; i++) {
    const nombre = ESTADISTICAS[i];
    const antes = estado[nombre];
    let extra = 0;
    if (antes <= mantenimiento.umbralEstadistica) {
      extra = mantenimiento.penalizacionAdicional;
    }
    estado[nombre] = limitar(antes + mantenimiento[nombre] + extra);
    resumen.mantenimiento.push({
      estadistica: nombre,
      antes: antes,
      base: mantenimiento[nombre],
      extra: extra,
      despues: estado[nombre]
    });
  }

  // El array ya está en orden de llegada, así que no hace falta ordenarlo
  let trabajadores = 0;
  for (let i = 0; i < estado.residentes.length; i++) {
    const residente = estado.residentes[i];
    if (trabajadores < trabajo.maximoResidentesPorPulso && residente.vivo && !residente.haTrabajado) {
      const efecto = trabajo.efectosPorOficio[residente.oficio] || {};
      const cambios = aplicarEfecto(efecto);
      residente.haTrabajado = true;
      residente.turnoTrabajo = estado.turno;
      resumen.trabajos.push({ nombre: residente.nombre, oficio: residente.oficio, cambios: cambios });
      trabajadores++;
    }
  }

  // Se marca el turno para que al recargar no se vuelva a aplicar
  estado.hitosProcesados.push(estado.turno);
  estado.resumenPulso = resumen;
  estado.fase = 'pulso';
}

function pulsoTerminaLaGuardia() {
  return estadisticaAgotada() !== '' || estado.turno >= datos.juego.guardia.turnos;
}

function cerrarPulso() {
  if (estado.fase !== 'pulso') {
    return;
  }
  estado.resumenPulso = null;
  estado.ultimaDecision = null;

  const agotada = estadisticaAgotada();
  if (agotada !== '') {
    terminar(agotada);
  } else if (estado.turno >= datos.juego.guardia.turnos) {
    terminar('completa');
  } else {
    estado.fase = 'puerta';
  }
}
