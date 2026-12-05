const PANTALLAS = ['inicio', 'puerta', 'pulso', 'final', 'error'];

const NOMBRES_ESTADISTICA = {
  moral: 'Moral',
  seguridad: 'Seguridad',
  prosperidad: 'Prosperidad'
};

const NOMBRES_RAZA = {
  humano: 'Humano',
  elfo: 'Elfo',
  enano: 'Enano',
  troll: 'Troll',
  naga: 'Naga',
  centauro: 'Centauro',
  gargola: 'Gárgola',
  homunculo: 'Homúnculo',
  licantropo: 'Licántropo'
};

function crearElemento(etiqueta, texto, clase) {
  const elemento = document.createElement(etiqueta);
  if (texto !== undefined) {
    elemento.textContent = texto;
  }
  if (clase) {
    elemento.className = clase;
  }
  return elemento;
}

function primeraMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function conSigno(numero) {
  if (numero > 0) {
    return '+' + numero;
  }
  if (numero < 0) {
    return '−' + Math.abs(numero);
  }
  return '0';
}

function textoCambios(cambios) {
  if (cambios.length === 0) {
    return 'sin cambios';
  }
  const partes = [];
  for (let i = 0; i < cambios.length; i++) {
    partes.push(NOMBRES_ESTADISTICA[cambios[i].estadistica] + ' ' + conSigno(cambios[i].cambio));
  }
  return partes.join(', ');
}

function crearRetrato(visitante, clase) {
  const figura = crearElemento('figure', undefined, clase);
  const imagen = document.createElement('img');
  imagen.src = `./assets/faces/${visitante.retrato}`;
  imagen.alt = `Retrato de ${visitante.nombre}`;
  figura.append(imagen);
  return figura;
}

function mostrarPantalla(nombre) {
  for (let i = 0; i < PANTALLAS.length; i++) {
    document.querySelector('#pantalla-' + PANTALLAS[i]).hidden = PANTALLAS[i] !== nombre;
  }
}

function mostrarInicio() {
  document.querySelector('#panel-estado').hidden = true;
  document.querySelector('#villa').hidden = true;
  const boton = document.querySelector('#btn-empezar');
  boton.disabled = false;
  boton.textContent = 'Empezar la guardia';
  mostrarPantalla('inicio');
}

function mostrarError(mensaje) {
  document.querySelector('#texto-error').textContent = mensaje;
  mostrarPantalla('error');
}

function pintarEstadisticas() {
  for (let i = 0; i < ESTADISTICAS.length; i++) {
    const nombre = ESTADISTICAS[i];
    const bloque = document.querySelector(`[data-estadistica="${nombre}"]`);
    bloque.querySelector('.estadistica__valor').textContent = estado[nombre];
    bloque.querySelector('.barra__relleno').style.width = estado[nombre] + '%';
    // En rojo cuando ya sufre la penalización del mantenimiento
    if (estado[nombre] <= 30) {
      bloque.classList.add('estadistica--baja');
    } else {
      bloque.classList.remove('estadistica--baja');
    }
  }
}

function pintarProgreso() {
  const total = datos.juego.guardia.turnos;
  const barra = document.querySelector('#barra-progreso');
  barra.max = total;
  barra.value = estado.turno;

  const texto = document.querySelector('#texto-progreso');
  if (estado.fase === 'puerta') {
    const quedan = total - estado.turno - 1;
    texto.textContent = `Visitante ${estado.turno + 1} de ${total} · quedan ${quedan} por visitar`;
  } else {
    texto.textContent = `Decisiones tomadas: ${estado.turno} de ${total}`;
  }

  let siguientePulso = 0;
  const pulsos = datos.juego.guardia.pulsos;
  for (let i = 0; i < pulsos.length; i++) {
    if (pulsos[i] > estado.turno) {
      siguientePulso = pulsos[i];
      break;
    }
  }

  const textoPulso = document.querySelector('#texto-pulso');
  const faltan = siguientePulso - estado.turno;
  if (estado.fase === 'fin' || siguientePulso === 0) {
    textoPulso.textContent = 'No quedan pulsos de vida en esta guardia';
  } else if (faltan === 1) {
    textoPulso.textContent = `Próximo pulso al cerrar el turno ${siguientePulso} (falta 1 decisión)`;
  } else {
    textoPulso.textContent = `Próximo pulso al cerrar el turno ${siguientePulso} (faltan ${faltan} decisiones)`;
  }
}

function mostrarVisitante(visitante) {
  const ficha = document.querySelector('#ficha');
  ficha.replaceChildren();

  const retrato = crearRetrato(visitante, 'retrato ficha__retrato');
  const texto = crearElemento('div', undefined, 'ficha__texto');

  const linaje = crearElemento('p', `${NOMBRES_RAZA[visitante.raza]} · ${visitante.edad} años`, 'ficha__linaje');
  const nombre = crearElemento('h3', visitante.nombre, 'ficha__nombre');
  const datosVisitante = crearElemento('p', `${primeraMayuscula(visitante.oficio)} · ${visitante.procedencia}`, 'ficha__datos');
  const historia = crearElemento('blockquote', visitante.historia, 'ficha__historia');

  const pista = crearElemento('section', undefined, 'pista');
  pista.append(crearElemento('h4', 'Pista inicial'), crearElemento('p', visitante.pistaInicial));

  texto.append(linaje, nombre, datosVisitante, historia, pista);
  ficha.append(retrato, texto);
  ficha.dataset.id = visitante.id;
}

function pintarPuerta() {
  const visitante = visitanteActual();
  const total = datos.juego.guardia.turnos;
  document.querySelector('#etiqueta-turno').textContent = `La guardia · Visitante ${estado.turno + 1} de ${total}`;

  const aviso = document.querySelector('#aviso-decision');
  const decision = estado.ultimaDecision;
  if (decision) {
    let frase = 'ha sido rechazado';
    if (decision.accion === 'aceptar') {
      frase = 'ha entrado en Valdoria';
    }
    aviso.textContent = `${decision.nombre} ${frase}: ${textoCambios(decision.cambios)}.`;
    aviso.className = 'aviso aviso--' + decision.accion;
    aviso.hidden = false;
  } else {
    aviso.hidden = true;
  }

  // Solo se vuelve a crear la ficha si ha cambiado el visitante
  if (document.querySelector('#ficha').dataset.id !== visitante.id) {
    mostrarVisitante(visitante);
  }

  document.querySelector('#pista-interrogatorio').hidden = !estado.interrogadoActual;
  document.querySelector('#texto-interrogatorio').textContent = visitante.pistaInterrogatorio;

  const botonInterrogar = document.querySelector('#btn-interrogar');
  botonInterrogar.disabled = estado.interrogadoActual;
  if (estado.interrogadoActual) {
    botonInterrogar.textContent = 'Ya interrogado';
  } else {
    botonInterrogar.textContent = 'Interrogar';
  }
}

function pintarPulso() {
  const resumen = estado.resumenPulso;
  document.querySelector('#etiqueta-pulso').textContent = `Pulso de vida ${resumen.numero} de 5 · turno ${resumen.turno}`;

  const cuerpoTabla = document.querySelector('#tabla-mantenimiento tbody');
  cuerpoTabla.replaceChildren();
  for (let i = 0; i < resumen.mantenimiento.length; i++) {
    const linea = resumen.mantenimiento[i];
    let extra = '—';
    if (linea.extra !== 0) {
      extra = conSigno(linea.extra);
    }
    const fila = document.createElement('tr');
    fila.append(
      crearElemento('th', NOMBRES_ESTADISTICA[linea.estadistica]),
      crearElemento('td', linea.antes),
      crearElemento('td', conSigno(linea.base)),
      crearElemento('td', extra),
      crearElemento('td', linea.despues)
    );
    cuerpoTabla.append(fila);
  }

  const listaTrabajos = document.querySelector('#lista-trabajos');
  listaTrabajos.replaceChildren();
  if (resumen.trabajos.length === 0) {
    listaTrabajos.append(crearElemento('li', 'Ningún residente disponible ha trabajado.'));
  }
  for (let i = 0; i < resumen.trabajos.length; i++) {
    const trabajo = resumen.trabajos[i];
    listaTrabajos.append(crearElemento('li', `${trabajo.nombre} trabaja como ${trabajo.oficio}: ${textoCambios(trabajo.cambios)}.`));
  }

  const balance = document.querySelector('#lista-balance');
  balance.replaceChildren();
  for (let i = 0; i < resumen.mantenimiento.length; i++) {
    const nombre = resumen.mantenimiento[i].estadistica;
    const antes = resumen.mantenimiento[i].antes;
    const despues = estado[nombre];
    const item = crearElemento('li', `${NOMBRES_ESTADISTICA[nombre]}: ${antes} → ${despues} (${conSigno(despues - antes)})`);
    if (despues < antes) {
      item.className = 'negativo';
    }
    balance.append(item);
  }

  const boton = document.querySelector('#btn-continuar');
  if (pulsoTerminaLaGuardia()) {
    boton.textContent = 'Ver el resultado final';
  } else {
    boton.textContent = 'Continuar la guardia';
  }
}

function pintarFinal() {
  const titulo = document.querySelector('#titulo-final');
  const motivo = document.querySelector('#motivo-final');
  if (estado.motivoFin === 'completa') {
    titulo.textContent = 'Guardia completada';
    motivo.textContent = `Has atendido a los ${datos.juego.guardia.turnos} visitantes. Así queda Valdoria.`;
  } else {
    titulo.textContent = 'Guardia interrumpida';
    motivo.textContent = `La ${NOMBRES_ESTADISTICA[estado.motivoFin].toLowerCase()} ha llegado a 0 en el turno ${estado.turno}. Las puertas se cierran.`;
  }

  let aceptados = 0;
  for (let i = 0; i < estado.decisiones.length; i++) {
    if (estado.decisiones[i].accion === 'aceptar') {
      aceptados++;
    }
  }
  const valores = [
    ['Moral', estado.moral],
    ['Seguridad', estado.seguridad],
    ['Prosperidad', estado.prosperidad],
    ['Admitidos', aceptados],
    ['Rechazados', estado.decisiones.length - aceptados],
    ['Población final', estado.habitantesIniciales + estado.residentes.length]
  ];
  const resumen = document.querySelector('#resumen-final');
  resumen.replaceChildren();
  for (let i = 0; i < valores.length; i++) {
    const grupo = document.createElement('div');
    grupo.append(crearElemento('dt', valores[i][0]), crearElemento('dd', valores[i][1]));
    resumen.append(grupo);
  }

  const lista = document.querySelector('#lista-reveladas');
  lista.replaceChildren();
  for (let i = 0; i < estado.decisiones.length; i++) {
    const decision = estado.decisiones[i];
    const visitante = buscarVisitante(decision.id);

    let resultado = 'Rechazado';
    if (decision.accion === 'aceptar') {
      resultado = 'Entró';
    }

    const cabecera = crearElemento('p', undefined, 'revelada__nombre');
    cabecera.append(
      crearElemento('strong', visitante.nombre),
      crearElemento('span', resultado, 'sello sello--' + decision.accion),
      crearElemento('span', primeraMayuscula(visitante.categoriaOculta), 'sello sello--' + visitante.categoriaOculta)
    );

    const texto = crearElemento('div');
    texto.append(cabecera, crearElemento('p', visitante.intencionReal));

    const item = crearElemento('li', undefined, 'revelada revelada--' + visitante.categoriaOculta);
    item.append(crearRetrato(visitante, 'retrato retrato--mini'), texto);
    lista.append(item);
  }
}

function pintarHabitantes() {
  const total = estado.habitantesIniciales + estado.residentes.length;
  document.querySelector('#resumen-poblacion').textContent =
    `${estado.habitantesIniciales} habitantes iniciales + ${estado.residentes.length} residentes = ${total}`;

  const lista = document.querySelector('#lista-habitantes');
  lista.replaceChildren();
  if (estado.residentes.length === 0) {
    lista.append(crearElemento('li', 'Todavía no hay residentes admitidos.', 'vacio'));
  }
  for (let i = 0; i < estado.residentes.length; i++) {
    const residente = estado.residentes[i];
    let trabajo = 'Disponible para trabajar';
    if (residente.haTrabajado) {
      trabajo = `Trabajó en el pulso del turno ${residente.turnoTrabajo}`;
    }
    const item = crearElemento('li', undefined, 'habitante');
    item.append(
      crearElemento('strong', residente.nombre),
      crearElemento('span', `${primeraMayuscula(residente.oficio)} · entró en el turno ${residente.turnoIngreso}`),
      crearElemento('span', trabajo, 'habitante__trabajo')
    );
    lista.append(item);
  }
}

function pintarTodo() {
  document.querySelector('#panel-estado').hidden = false;
  document.querySelector('#villa').hidden = false;
  pintarEstadisticas();
  pintarProgreso();
  pintarHabitantes();

  if (estado.fase === 'puerta') {
    pintarPuerta();
    mostrarPantalla('puerta');
  } else if (estado.fase === 'pulso') {
    pintarPulso();
    mostrarPantalla('pulso');
  } else {
    pintarFinal();
    mostrarPantalla('final');
  }
}
