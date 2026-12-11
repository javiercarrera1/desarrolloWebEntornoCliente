// Algoritmo «Para ti»: se calcula entero en el navegador.
// Fórmula de la unidad (sesiones 3 y 10): 25 puntos si el tema está en los intereses + min(likes, 20).

// Función pura: misma entrada, mismo resultado y sin modificar los argumentos.
export function puntuarPublicacion(publicacion, intereses) {
  if (
    !publicacion ||
    typeof publicacion !== 'object' ||
    !Number.isInteger(publicacion.likes) ||
    publicacion.likes < 0 ||
    !Array.isArray(intereses)
  ) {
    throw new TypeError('Datos inválidos para puntuar la publicación');
  }

  const puntosTema = intereses.includes(publicacion.topic) ? 25 : 0;
  // El tope de 20 impide que un post muy popular supere a uno afín
  const puntosLikes = Math.min(publicacion.likes, 20);
  return puntosTema + puntosLikes;
}

// Crea un puntuador que recuerda los intereses de un usuario (closure).
export function crearPuntuador(intereses) {
  if (!Array.isArray(intereses)) {
    throw new TypeError('intereses debe ser un array');
  }
  // Copia propia: si luego cambia el array original, este puntuador no se ve afectado
  const interesesUsuario = [...intereses];

  return function (publicacion) {
    return puntuarPublicacion(publicacion, interesesUsuario);
  };
}

// Ordena de mayor a menor puntuación sin mutar la lista. Empates: por id.
export function ordenarParaTi(lista, intereses) {
  if (!Array.isArray(lista)) {
    throw new TypeError('Se esperaba un array de publicaciones');
  }
  const puntuar = crearPuntuador(intereses);

  return [...lista].sort((a, b) => {
    const diferencia = puntuar(b) - puntuar(a);
    if (diferencia !== 0) {
      return diferencia;
    }
    return a.id.localeCompare(b.id);
  });
}
