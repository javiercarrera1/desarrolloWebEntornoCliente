// Evita que un doble clic decida por dos visitantes seguidos
let bloqueado = false;

let esperandoConfirmacion = false;

function actualizar() {
  guardarPartida();
  pintarTodo();
}

function empezarGuardia() {
  crearPartida();
  actualizar();
}

function pulsarNuevaGuardia() {
  const boton = document.querySelector('#btn-nueva');
  if (estado !== null && estado.fase !== 'fin' && !esperandoConfirmacion) {
    esperandoConfirmacion = true;
    boton.textContent = '¿Seguro? Pulsa otra vez';
    setTimeout(function () {
      esperandoConfirmacion = false;
      boton.textContent = 'Nueva guardia';
    }, 3000);
    return;
  }
  esperandoConfirmacion = false;
  boton.textContent = 'Nueva guardia';
  borrarPartida();
  empezarGuardia();
}

function pulsarInterrogar() {
  interrogar();
  actualizar();
}

function pulsarDecision(accion) {
  if (bloqueado) {
    return;
  }
  bloqueado = true;
  decidir(accion);
  actualizar();
  window.scrollTo(0, 0);
  setTimeout(function () {
    bloqueado = false;
  }, 350);
}

function pulsarContinuar() {
  cerrarPulso();
  actualizar();
  window.scrollTo(0, 0);
}

function prepararBotones() {
  document.querySelector('#btn-empezar').addEventListener('click', empezarGuardia);
  document.querySelector('#btn-final-nueva').addEventListener('click', empezarGuardia);
  document.querySelector('#btn-nueva').addEventListener('click', pulsarNuevaGuardia);
  document.querySelector('#btn-interrogar').addEventListener('click', pulsarInterrogar);
  document.querySelector('#btn-continuar').addEventListener('click', pulsarContinuar);

  document.querySelector('#btn-aceptar').addEventListener('click', function () {
    pulsarDecision('aceptar');
  });
  document.querySelector('#btn-rechazar').addEventListener('click', function () {
    pulsarDecision('rechazar');
  });
}

async function iniciar() {
  prepararBotones();

  try {
    await cargarCatalogo();
  } catch (error) {
    mostrarError(error.message);
    return;
  }

  if (cargarPartida()) {
    pintarTodo();
  } else {
    mostrarInicio();
  }
}

iniciar();
