// Funciones puras para seleccionar, preparar, buscar y ordenar publicaciones. No tocan el DOM.

// Lanza un error claro si no se recibe un array
function comprobarLista(lista) {
  if (!Array.isArray(lista)) {
    throw new TypeError('Se esperaba un array de publicaciones');
  }
}

// Devuelve un array nuevo con los posts que cumplen el predicado.
export function seleccionarPublicaciones(posts, predicado) {
  comprobarLista(posts);
  // filter crea un array nuevo: el original no cambia
  return posts.filter(predicado);
}

// Transforma cada post con la callback para poder pintar las tarjetas.
export function prepararTarjetas(posts, transformadora) {
  comprobarLista(posts);
  return posts.map(transformadora);
}

// Quita espacios y pasa a minúsculas para comparar sin errores tipográficos
function normalizar(texto) {
  return texto.trim().toLocaleLowerCase('es');
}

// Filtra por texto (contenido o autor) y por temática a la vez.
export function buscarPublicaciones(lista, texto = '', tema = '') {
  comprobarLista(lista);
  const consulta = normalizar(texto);

  return lista.filter(post => {
    // Sin tema o sin texto, esa condición se cumple siempre
    const coincideTema = !tema || post.topic === tema;
    const coincideTexto = !consulta ||
      normalizar(post.content).includes(consulta) ||
      normalizar(post.author).includes(consulta);
    return coincideTema && coincideTexto;
  });
}

// Más reciente primero; si empatan, decide el id para que el orden sea siempre el mismo
function compararPorFechaReciente(a, b) {
  const diferencia = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  if (diferencia !== 0) {
    return diferencia;
  }
  return a.id.localeCompare(b.id);
}

// Más likes primero; si empatan, decide el id
function compararPorPopularidad(a, b) {
  const diferencia = b.likes - a.likes;
  if (diferencia !== 0) {
    return diferencia;
  }
  return a.id.localeCompare(b.id);
}

// Ordena por fecha de publicación (recientes primero) sin mutar la lista.
export function ordenarPorRecientes(lista) {
  comprobarLista(lista);
  // sort muta el array, así que se ordena una copia
  return [...lista].sort(compararPorFechaReciente);
}

// Ordena por likes (populares primero) sin mutar la lista.
export function ordenarPorPopulares(lista) {
  comprobarLista(lista);
  return [...lista].sort(compararPorPopularidad);
}
