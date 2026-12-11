// Métricas del panel lateral calculadas con reduce sobre las publicaciones visibles.

// Calcula totales, media de likes y publicaciones por temática.
export function calcularEstadisticas(lista) {
  if (!Array.isArray(lista)) {
    throw new TypeError('Se esperaba un array de publicaciones');
  }

  // Una sola pasada; el valor inicial evita errores con la lista vacía
  const resumen = lista.reduce((acc, post) => {
    acc.totalLikes += post.likes;
    acc.totalVistas += post.views;
    acc.porTematica[post.topic] = (acc.porTematica[post.topic] || 0) + 1;
    return acc;
  }, { totalLikes: 0, totalVistas: 0, porTematica: {} });

  // Sin publicaciones la media es 0 (no se divide entre 0)
  let mediaLikes = 0;
  if (lista.length > 0) {
    mediaLikes = Number((resumen.totalLikes / lista.length).toFixed(1));
  }

  return {
    totalPublicaciones: lista.length,
    totalLikes: resumen.totalLikes,
    totalVistas: resumen.totalVistas,
    mediaLikes,
    porTematica: resumen.porTematica
  };
}
