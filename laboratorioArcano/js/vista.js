// Conecta el laboratorio con la página.
// Todo el texto se escribe con textContent.

import { nombre, retoDesdeURL, Laboratorio } from "./dominio.js";
import { crearRepositorioLocal } from "./almacenamiento.js";

const selectA = document.getElementById("ingrediente-a");
const selectB = document.getElementById("ingrediente-b");
const formulario = document.getElementById("formulario");
const botonCombinar = document.getElementById("boton-combinar");
const botonRecetario = document.getElementById("boton-recetario");
const botonNueva = document.getElementById("boton-nueva");
const textoObjetivo = document.getElementById("objetivo");
const textoIntentos = document.getElementById("intentos");
const textoResultado = document.getElementById("resultado");
const textoAviso = document.getElementById("aviso");
const listaCuaderno = document.getElementById("cuaderno");
const recetarioPagina = document.getElementById("recetario-pagina");
const recetarioContenido = document.getElementById("recetario-contenido");

const formatoFecha = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "medium" });

const reto = retoDesdeURL(window.location.href);
const laboratorio = new Laboratorio(reto, crearRepositorioLocal());

let ventanaRecetario = null;

function rellenarSelect(select, ingredientes) {
  const anterior = select.value;
  select.textContent = "";

  const vacia = document.createElement("option");
  vacia.value = "";
  vacia.textContent = "— Elige —";
  select.appendChild(vacia);

  for (const id of ingredientes) {
    const opcion = document.createElement("option");
    opcion.value = id;
    opcion.textContent = nombre(id);
    select.appendChild(opcion);
  }

  if (ingredientes.includes(anterior)) {
    select.value = anterior;
  }
}

function pintarCuaderno() {
  const recetas = laboratorio.recetasConocidas();
  listaCuaderno.textContent = "";

  for (const receta of recetas) {
    const li = document.createElement("li");
    li.textContent = nombre(receta.producto) + " (" + nombre(receta.a) + " + " + nombre(receta.b) + ")";
    listaCuaderno.appendChild(li);
  }

}

function textoVictoria() {
  const fecha = formatoFecha.format(new Date(laboratorio.estado.descubiertoEn));
  return "¡Victoria! Has obtenido " + nombre(laboratorio.objetivo()) + " en " +
    laboratorio.estado.intentos + " intentos (" + fecha + ").";
}

function pintar() {
  textoObjetivo.textContent = nombre(laboratorio.objetivo());
  textoIntentos.textContent = laboratorio.estado.intentos;

  rellenarSelect(selectA, laboratorio.disponibles());
  rellenarSelect(selectB, laboratorio.disponibles());

  botonCombinar.disabled = laboratorio.terminado();
  if (laboratorio.terminado()) {
    textoResultado.textContent = textoVictoria();
  }

  textoAviso.textContent = laboratorio.aviso;
  textoAviso.hidden = laboratorio.aviso === "";

  pintarCuaderno();
  actualizarRecetario();
}

function mensaje(resultado) {
  if (resultado.tipo === "rechazado") {
    if (resultado.motivo === "seleccionVacia") {
      return "Elige un ingrediente en cada lista.";
    }
    if (resultado.motivo === "noDisponible") {
      return "Ese ingrediente no está disponible.";
    }
    return "La partida ha terminado. Pulsa Nueva partida.";
  }
  if (resultado.tipo === "sinReceta") {
    return nombre(resultado.a) + " + " + nombre(resultado.b) + " no tiene receta. El intento cuenta.";
  }
  if (resultado.tipo === "conocido") {
    return "Ya conocías esta receta: " + nombre(resultado.producto) + ". El intento cuenta.";
  }
  if (resultado.tipo === "nuevo") {
    return "¡Descubrimiento! " + nombre(resultado.a) + " + " + nombre(resultado.b) + " = " + nombre(resultado.producto) + ".";
  }
  return textoVictoria();
}

// Escribe las recetas descubiertas dentro de un contenedor de cualquier documento
function escribirRecetario(doc, contenedor) {
  const recetas = laboratorio.recetasConocidas();
  contenedor.textContent = "";

  if (recetas.length === 0) {
    const p = doc.createElement("p");
    p.textContent = "Todavía no has descubierto ninguna receta.";
    contenedor.appendChild(p);
    return;
  }

  const ul = doc.createElement("ul");
  for (const receta of recetas) {
    const li = doc.createElement("li");
    li.textContent = nombre(receta.a) + " + " + nombre(receta.b) + " = " + nombre(receta.producto);
    ul.appendChild(li);
  }
  contenedor.appendChild(ul);
}

function actualizarRecetario() {
  if (ventanaRecetario !== null && !ventanaRecetario.closed) {
    const contenedor = ventanaRecetario.document.getElementById("contenido");
    escribirRecetario(ventanaRecetario.document, contenedor);
  }
  if (!recetarioPagina.hidden) {
    escribirRecetario(document, recetarioContenido);
  }
}

function abrirRecetario() {
  const ventana = window.open("", "recetario", "width=420,height=500");

  // Ventana bloqueada: se muestra el recetario en la página
  if (ventana === null) {
    recetarioPagina.hidden = false;
    escribirRecetario(document, recetarioContenido);
    return;
  }

  ventanaRecetario = ventana;
  const doc = ventana.document;
  doc.title = "Recetario";
  doc.body.textContent = "";

  const titulo = doc.createElement("h1");
  titulo.textContent = "Recetas descubiertas";
  const contenedor = doc.createElement("div");
  contenedor.id = "contenido";
  doc.body.appendChild(titulo);
  doc.body.appendChild(contenedor);

  escribirRecetario(doc, contenedor);
  ventana.focus();
}

formulario.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const resultado = laboratorio.combinar(selectA.value, selectB.value);
  pintar();
  textoResultado.textContent = mensaje(resultado);
});

botonRecetario.addEventListener("click", abrirRecetario);

botonNueva.addEventListener("click", function () {
  laboratorio.nuevaPartida();
  textoResultado.textContent = "Partida nueva. Elige dos ingredientes.";
  pintar();
});

// Al recargar, la página pierde la ventana, así que se cierra
window.addEventListener("beforeunload", function () {
  if (ventanaRecetario !== null) {
    ventanaRecetario.close();
  }
});

pintar();
