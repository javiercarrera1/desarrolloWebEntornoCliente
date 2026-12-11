// Punto de entrada: eventos del DOM, renderizado y coordinación de los módulos.
// main.js no usa fetch: todos los datos pasan por el repositorio.
import { repositorio } from './repositorio.js';
import {
  seleccionarPublicaciones,
  prepararTarjetas,
  buscarPublicaciones,
  ordenarPorRecientes,
  ordenarPorPopulares
} from './feed.js';
import { calcularEstadisticas } from './estadisticas.js';
import { actualizarPublicacionEnLista, alternarLikeLocal } from './estado.js';
import { puntuarPublicacion, crearPuntuador, ordenarParaTi } from './recomendaciones.js';
import { Publicacion } from './modelos/Publicacion.js';
import { guardarInteresesLocales, leerInteresesLocales } from './preferencias.js';
import { iniciarCuenta } from './auth.js';

// Estado de la aplicación

// Paginación con el servidor
const limit = 12;
let offset = 0;

const state = {
  publicaciones: [],     // páginas de GET /posts acumuladas con «Mostrar más»
  catalogo: null,        // catálogo completo para «Para ti» (null mientras no se ha pedido)
  temas: [],
  total: 0,              // total que cumple los filtros según la API
  hasMore: false,
  usuario: null,
  likedPosts: new Set(), // ids con like del usuario: has() es inmediato
  intereses: leerInteresesLocales()
};

// Elementos del DOM que se usan

const estadoFeed = document.querySelector('#feed-status');
const contenedorPosts = document.querySelector('#posts');
const campoBusqueda = document.querySelector('#search');
const selectorTema = document.querySelector('#topic');
const selectorOrden = document.querySelector('#order');
const botonMas = document.querySelector('#show-more');

const contenedorIntereses = document.querySelector('#interests');
const estadoIntereses = document.querySelector('#interests-status');
const contenedorRecomendaciones = document.querySelector('#recommendations');

const statPublicaciones = document.querySelector('#stat-total-posts');
const statLikes = document.querySelector('#stat-total-likes');
const statMedia = document.querySelector('#stat-avg-likes');
const statVistas = document.querySelector('#stat-total-views');
const statServidor = document.querySelector('#stat-server-total');
const statTemas = document.querySelector('#stat-topics');

const formCrear = document.querySelector('#create-post-form');
const campoContenido = document.querySelector('#new-post-content');
const selectorNuevoTema = document.querySelector('#new-post-topic');
const botonPublicar = document.querySelector('#create-post-button');
const estadoCrear = document.querySelector('#create-post-status');

const dialogo = document.querySelector('#post-dialog');
const dialogoAutor = document.querySelector('#dialog-author');
const dialogoTexto = document.querySelector('#dialog-body');
const dialogoTema = document.querySelector('#dialog-topic');
const dialogoMeta = document.querySelector('#dialog-meta');
const botonCerrarDialogo = document.querySelector('#dialog-close-btn');

// Creación de las tarjetas

function formatearFecha(fechaIso) {
  return new Date(fechaIso).toLocaleDateString('es-ES');
}

// Callback transformadora: deja cada post listo para pintar su tarjeta
function crearDatosTarjeta(post) {
  return {
    id: post.id,
    autor: post.author,
    texto: post.content,
    tema: post.topic,
    likes: post.likes,
    vistas: post.views,
    fecha: formatearFecha(post.publishedAt),
    tieneLike: state.likedPosts.has(post.id)
  };
}

// Otra transformadora para «Para ti»: añade la puntuación a los mismos datos
function crearTransformadoraParaTi() {
  const puntuar = crearPuntuador(state.intereses);
  return function (post) {
    const datos = crearDatosTarjeta(post);
    datos.puntos = puntuar(post);
    return datos;
  };
}

// Crea el <article> con createElement y textContent (nunca innerHTML con datos de la API)
function crearTarjeta(datos) {
  const tarjeta = document.createElement('article');
  tarjeta.className = 'card';

  const cabecera = document.createElement('div');
  cabecera.className = 'card-top';
  const tema = document.createElement('span');
  tema.className = 'badge';
  tema.textContent = datos.tema;
  const fecha = document.createElement('small');
  fecha.textContent = datos.fecha;
  cabecera.append(tema, fecha);

  const autor = document.createElement('h3');
  autor.textContent = datos.autor;

  const texto = document.createElement('p');
  texto.textContent = datos.texto;

  const pie = document.createElement('div');
  pie.className = 'card-bottom';

  const info = document.createElement('span');
  info.textContent = `${datos.vistas} vistas`;
  if (datos.puntos !== undefined) {
    info.textContent += ` · ${datos.puntos} puntos para ti`;
  }

  const acciones = document.createElement('div');
  acciones.className = 'card-actions';

  const botonLike = document.createElement('button');
  botonLike.type = 'button';
  botonLike.className = 'like-button';
  botonLike.textContent = `${datos.tieneLike ? '♥' : '♡'} ${datos.likes}`;
  botonLike.setAttribute('aria-pressed', datos.tieneLike ? 'true' : 'false');
  botonLike.setAttribute('aria-label', datos.tieneLike ? 'Quitar like' : 'Dar like');
  // Arrow function para pasar el id sin ejecutar la función al crear la tarjeta
  botonLike.addEventListener('click', () => alternarLike(datos.id));

  const botonDetalle = document.createElement('button');
  botonDetalle.type = 'button';
  botonDetalle.className = 'detail-button';
  botonDetalle.textContent = 'Ver detalle';
  botonDetalle.addEventListener('click', () => abrirDetalle(datos.id));

  acciones.append(botonLike, botonDetalle);
  pie.append(info, acciones);
  tarjeta.append(cabecera, autor, texto, pie);
  return tarjeta;
}

function crearMensaje(texto, clase) {
  const mensaje = document.createElement('p');
  mensaje.className = clase;
  mensaje.textContent = texto;
  return mensaje;
}

// Sustituye el contenido del contenedor por las tarjetas o por el mensaje de vacío
function renderizarTarjetas(publicaciones, contenedor = contenedorPosts, transformadora = crearDatosTarjeta) {
  if (publicaciones.length === 0) {
    contenedor.replaceChildren(crearMensaje('No se encontraron publicaciones que coincidan con los criterios seleccionados.', 'empty'));
    return;
  }
  const datosTarjetas = prepararTarjetas(publicaciones, transformadora);
  const tarjetas = datosTarjetas.map(crearTarjeta);
  contenedor.replaceChildren(...tarjetas);
}

// Carga y pintado del feed

function estaEnModoParaTi() {
  return selectorOrden.value === 'for-you';
}

// Aplica búsqueda y orden en el cliente sobre lo que ya está descargado
function obtenerVisibles() {
  const texto = campoBusqueda.value;
  const tema = selectorTema.value;

  if (estaEnModoParaTi()) {
    const filtradas = buscarPublicaciones(state.catalogo || [], texto, tema);
    return ordenarParaTi(filtradas, state.intereses);
  }

  const filtradas = buscarPublicaciones(state.publicaciones, texto, tema);
  if (selectorOrden.value === 'popular') {
    return ordenarPorPopulares(filtradas);
  }
  return ordenarPorRecientes(filtradas);
}

function mostrarFeed() {
  const visibles = obtenerVisibles();

  if (estaEnModoParaTi()) {
    renderizarTarjetas(visibles, contenedorPosts, crearTransformadoraParaTi());
    const evaluadas = state.catalogo ? state.catalogo.length : 0;
    estadoFeed.textContent = `«Para ti»: ${visibles.length} publicaciones ordenadas de ${evaluadas} evaluadas en tu navegador`;
    // Sin intereses solo cuenta la popularidad: se invita a elegir temas
    if (state.intereses.length === 0) {
      estadoFeed.textContent += ' · marca tus intereses en el panel «Para ti» para personalizarlo';
    }
    botonMas.style.display = 'none';
  } else {
    renderizarTarjetas(visibles);
    estadoFeed.textContent = `${visibles.length} de ${state.total} publicaciones`;
    botonMas.style.display = state.hasMore ? 'block' : 'none';
  }
  actualizarEstadisticas(visibles);
}

function mostrarErrorFeed(error) {
  estadoFeed.textContent = `Error al cargar publicaciones: ${error.message}`;
  contenedorPosts.replaceChildren(crearMensaje(`No se pudieron cargar las publicaciones. ${error.message}`, 'error'));
  botonMas.style.display = 'none';
}

// Pide una página al servidor. Con reiniciar = true vuelve a offset 0 y sustituye la lista
async function cargarPagina(reiniciar) {
  if (reiniciar) {
    offset = 0;
  }
  estadoFeed.textContent = 'Cargando publicaciones…';
  botonMas.disabled = true;
  try {
    const respuesta = await repositorio.listar({
      limit,
      offset,
      topic: selectorTema.value,
      search: campoBusqueda.value.trim(),
      sort: selectorOrden.value === 'popular' ? 'popular' : 'recent'
    });

    if (reiniciar) {
      state.publicaciones = respuesta.posts;
    } else {
      state.publicaciones = [...state.publicaciones, ...respuesta.posts];
    }
    state.total = respuesta.total;
    state.hasMore = respuesta.hasMore;
    mostrarFeed();
  } catch (error) {
    // Si falla «Mostrar más», se deshace el avance del offset
    if (!reiniciar) {
      offset -= limit;
    }
    mostrarErrorFeed(error);
  } finally {
    botonMas.disabled = false;
  }
}

function cargarPrimeraPagina() {
  return cargarPagina(true);
}

// Descarga el catálogo completo una sola vez (varias páginas de 50)
async function asegurarCatalogo() {
  if (!state.catalogo) {
    state.catalogo = await repositorio.catalogoCompleto();
  }
  return state.catalogo;
}

async function mostrarParaTi() {
  estadoFeed.textContent = 'Recopilando el catálogo para «Para ti»…';
  botonMas.style.display = 'none';
  try {
    await asegurarCatalogo();
    // Si mientras tanto se cambió de modo, no se pinta nada
    if (!estaEnModoParaTi()) {
      return;
    }
    mostrarFeed();
    mostrarRecomendaciones();
  } catch (error) {
    mostrarErrorFeed(error);
  }
}

// Panel de estadísticas

function actualizarEstadisticas(visibles) {
  const estadisticas = calcularEstadisticas(visibles);

  statPublicaciones.textContent = estadisticas.totalPublicaciones;
  statLikes.textContent = estadisticas.totalLikes;
  statMedia.textContent = estadisticas.mediaLikes;
  statVistas.textContent = estadisticas.totalVistas;
  // En «Para ti» el total es el catálogo evaluado; en el resto, el total filtrado de la API
  statServidor.textContent = estaEnModoParaTi() && state.catalogo ? state.catalogo.length : state.total;

  const elementos = [];
  for (const tema in estadisticas.porTematica) {
    const elemento = document.createElement('li');
    elemento.textContent = `${tema}: ${estadisticas.porTematica[tema]}`;
    elementos.push(elemento);
  }
  if (elementos.length === 0) {
    elementos.push(crearMensaje('Sin publicaciones', 'empty'));
  }
  statTemas.replaceChildren(...elementos);
}

// Detalle de una publicación

async function abrirDetalle(id) {
  try {
    const post = await repositorio.obtenerPorId(id);
    dialogoAutor.textContent = post.author;
    dialogoTexto.textContent = post.content;
    dialogoTema.textContent = post.topic;
    dialogoMeta.textContent = `${formatearFecha(post.publishedAt)} · ♥ ${post.likes} likes · ${post.views} vistas`;
    dialogo.showModal();
  } catch (error) {
    estadoFeed.textContent = `No se pudo abrir el detalle: ${error.message}`;
  }
}

// Likes

async function alternarLike(id) {
  if (!state.usuario) {
    estadoFeed.textContent = 'Inicia sesión para dar like.';
    return;
  }
  const teniaLike = state.likedPosts.has(id);
  try {
    let respuesta;
    if (teniaLike) {
      respuesta = await repositorio.quitarLike(id);
    } else {
      respuesta = await repositorio.darLike(id);
    }

    // La API devuelve el estado final: liked y el número real de likes
    if (respuesta.liked) {
      state.likedPosts.add(id);
    } else {
      state.likedPosts.delete(id);
    }
    // Actualización inmutable: se crean listas nuevas en lugar de modificar los posts
    state.publicaciones = actualizarPublicacionEnLista(state.publicaciones, id, { likes: respuesta.likes });
    if (state.catalogo) {
      state.catalogo = actualizarPublicacionEnLista(state.catalogo, id, { likes: respuesta.likes });
    }
    mostrarFeed();
    mostrarRecomendaciones();
  } catch (error) {
    estadoFeed.textContent = `No se pudo cambiar el like: ${error.message}`;
  }
}

// Intereses y modo «Para ti»

function pintarIntereses() {
  const opciones = state.temas.map(tema => {
    const etiqueta = document.createElement('label');
    const casilla = document.createElement('input');
    casilla.type = 'checkbox';
    casilla.value = tema;
    casilla.checked = state.intereses.includes(tema);
    etiqueta.append(casilla, ` ${tema}`);
    return etiqueta;
  });
  const leyenda = contenedorIntereses.querySelector('legend');
  contenedorIntereses.replaceChildren(leyenda, ...opciones);
}

function leerInteresesMarcados() {
  const marcadas = contenedorIntereses.querySelectorAll('input:checked');
  const intereses = [];
  for (const casilla of marcadas) {
    intereses.push(casilla.value);
  }
  return intereses;
}

async function cambiarIntereses() {
  state.intereses = leerInteresesMarcados();

  if (state.usuario) {
    // Con sesión, los intereses se guardan en el perfil de la API
    try {
      await repositorio.guardarIntereses(state.intereses);
      estadoIntereses.textContent = 'Intereses guardados en tu perfil.';
    } catch (error) {
      estadoIntereses.textContent = `No se pudieron guardar en tu perfil: ${error.message}`;
    }
  } else {
    guardarInteresesLocales(state.intereses);
    estadoIntereses.textContent = 'Intereses guardados en este navegador.';
  }

  mostrarRecomendaciones();
  if (estaEnModoParaTi()) {
    mostrarFeed();
  }
}

// Panel lateral: las 5 mejores publicaciones de tus temas
function mostrarRecomendaciones() {
  if (!state.catalogo) {
    contenedorRecomendaciones.replaceChildren(crearMensaje('Cargando recomendaciones…', 'empty'));
    return;
  }
  if (state.intereses.length === 0) {
    contenedorRecomendaciones.replaceChildren(crearMensaje('Marca al menos un interés para ver recomendaciones.', 'empty'));
    return;
  }
  const ranking = ordenarParaTi(state.catalogo, state.intereses);
  // La misma función de la sesión 2 con otro predicado: solo los temas que te interesan
  const deTusTemas = seleccionarPublicaciones(ranking, post => state.intereses.includes(post.topic));
  renderizarTarjetas(deTusTemas.slice(0, 5), contenedorRecomendaciones, crearTransformadoraParaTi());
}

async function cargarRecomendaciones() {
  try {
    await asegurarCatalogo();
    mostrarRecomendaciones();
  } catch (error) {
    contenedorRecomendaciones.replaceChildren(crearMensaje(`No se pudo cargar el catálogo: ${error.message}`, 'error'));
  }
}

// Temáticas

function rellenarSelector(selector, temas) {
  for (const tema of temas) {
    const opcion = document.createElement('option');
    opcion.value = tema;
    opcion.textContent = tema;
    selector.append(opcion);
  }
}

async function cargarTemas() {
  try {
    state.temas = await repositorio.temas();
    rellenarSelector(selectorTema, state.temas);
    rellenarSelector(selectorNuevoTema, state.temas);
    // Solo se conservan los intereses guardados que siguen siendo temas válidos
    state.intereses = state.intereses.filter(tema => state.temas.includes(tema));
    pintarIntereses();
  } catch (error) {
    estadoIntereses.textContent = `No se pudieron cargar las temáticas: ${error.message}`;
  }
}

// Entrada y salida de la sesión

async function alEntrar(usuario) {
  state.usuario = usuario;
  // Los intereses del perfil mandan; si el perfil no tiene, se siguen usando los locales
  if (Array.isArray(usuario.interests) && usuario.interests.length > 0) {
    state.intereses = [...usuario.interests];
    pintarIntereses();
  }
  try {
    const respuesta = await repositorio.obtenerMisLikes();
    state.likedPosts = new Set(respuesta.postIds);
  } catch (error) {
    estadoFeed.textContent = `No se pudieron recuperar tus likes: ${error.message}`;
  }
  mostrarFeed();
  mostrarRecomendaciones();
}

function alSalir() {
  state.usuario = null;
  state.likedPosts.clear();
  state.intereses = leerInteresesLocales().filter(tema => state.temas.includes(tema));
  pintarIntereses();
  mostrarFeed();
  mostrarRecomendaciones();
}

// Crear publicación

async function enviarPublicacion(evento) {
  evento.preventDefault();
  if (!state.usuario) {
    estadoCrear.textContent = 'Inicia sesión para publicar.';
    return;
  }

  let datos;
  try {
    datos = Publicacion.validarParaEnvio({ content: campoContenido.value, topic: selectorNuevoTema.value }, state.temas);
  } catch (error) {
    estadoCrear.textContent = error.message;
    return;
  }

  botonPublicar.disabled = true;
  estadoCrear.textContent = 'Publicando…';
  try {
    await repositorio.publicar(datos);
    formCrear.reset();
    estadoCrear.textContent = 'Publicación creada.';
    // Se recarga en orden reciente y sin filtros para que el post nuevo salga el primero
    campoBusqueda.value = '';
    selectorTema.value = '';
    selectorOrden.value = 'recent';
    state.catalogo = null;
    await cargarPrimeraPagina();
    cargarRecomendaciones();
  } catch (error) {
    estadoCrear.textContent = `No se pudo publicar: ${error.message}`;
  } finally {
    botonPublicar.disabled = false;
  }
}

// Eventos de la interfaz

// Filtrado en el cliente: mientras se escribe se filtra lo ya descargado
campoBusqueda.addEventListener('input', () => {
  mostrarFeed();
});

// Filtrado en el servidor: al pulsar Intro o salir del campo se pide la primera página
campoBusqueda.addEventListener('change', () => {
  if (!estaEnModoParaTi()) {
    cargarPrimeraPagina();
  }
});

selectorTema.addEventListener('change', () => {
  // Igual que la búsqueda: primero se filtra en el cliente y después se pide al servidor
  mostrarFeed();
  if (!estaEnModoParaTi()) {
    cargarPrimeraPagina();
  }
});

selectorOrden.addEventListener('change', () => {
  if (estaEnModoParaTi()) {
    mostrarParaTi();
  } else {
    cargarPrimeraPagina();
  }
});

botonMas.addEventListener('click', () => {
  offset += limit;
  cargarPagina(false);
});

botonCerrarDialogo.addEventListener('click', () => dialogo.close());
contenedorIntereses.addEventListener('change', cambiarIntereses);
formCrear.addEventListener('submit', enviarPublicacion);

// Comprobaciones de las sesiones 2, 3, 7 y 8 en la consola

function comprobarEnConsola(publicaciones) {
  console.log('FEEDLAB · comprobaciones');

  // Sesión 2: el original no cambia y un predicado siempre falso devuelve []
  const longitudOriginal = publicaciones.length;
  const populares = seleccionarPublicaciones(publicaciones, post => post.likes >= 10);
  const deJavaScript = seleccionarPublicaciones(publicaciones, post => post.topic === 'JavaScript');
  console.log('Populares:', populares.length, '· De JavaScript:', deJavaScript.length);
  console.assert(publicaciones.length === longitudOriginal, 'seleccionarPublicaciones ha mutado el array');
  console.assert(seleccionarPublicaciones(publicaciones, () => false).length === 0, 'Predicado falso debe dar []');

  // Sesión 3: dos puntuadores con intereses independientes
  const muestras = [
    { id: '1', topic: 'JavaScript', likes: 5 },
    { id: '2', topic: 'Videojuegos', likes: 12 },
    { id: '3', topic: 'JavaScript', likes: 25 }
  ];
  const copiaMuestras = JSON.stringify(muestras);
  const puntuarParaAna = crearPuntuador(['JavaScript']);
  const puntuarParaCarlos = crearPuntuador(['Videojuegos']);
  console.log('Ana:', muestras.map(puntuarParaAna), '· Carlos:', muestras.map(puntuarParaCarlos));
  console.assert(puntuarParaAna(muestras[0]) === 30 && puntuarParaCarlos(muestras[0]) === 5, 'Los puntuadores no son independientes');
  console.assert(JSON.stringify(muestras) === copiaMuestras, 'puntuarPublicacion ha modificado los posts');
  try {
    puntuarPublicacion({ id: '4', topic: 'CSS', likes: -1 }, []);
    console.assert(false, 'likes -1 debería lanzar TypeError');
  } catch (error) {
    console.assert(error instanceof TypeError, 'Se esperaba TypeError');
  }
  try {
    puntuarPublicacion(null, null);
    console.assert(false, 'Argumentos nulos deberían lanzar TypeError');
  } catch (error) {
    console.assert(error instanceof TypeError, 'Se esperaba TypeError');
  }

  // Sesión 7: actualizar devuelve un estado nuevo sin tocar el original
  if (publicaciones.length > 0) {
    const listaOriginal = publicaciones;
    const listaNueva = alternarLikeLocal(listaOriginal, listaOriginal[0].id);
    console.assert(listaOriginal !== listaNueva, 'Se esperaba una lista nueva');
    console.assert(listaOriginal[0].likes + 1 === listaNueva[0].likes, 'El like local no se ha aplicado');

    // Sesión 8: los posts de la API son instancias del modelo
    console.log('¿Instancia de Publicacion?', publicaciones[0] instanceof Publicacion);
  }
}

// Arranque de la aplicación

async function iniciar() {
  iniciarCuenta(alEntrar, alSalir);
  await cargarTemas();
  await cargarPrimeraPagina();
  comprobarEnConsola(state.publicaciones);
  await cargarRecomendaciones();
}

iniciar();
