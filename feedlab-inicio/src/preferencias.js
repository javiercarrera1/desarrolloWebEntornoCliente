// Intereses guardados en el navegador con localStorage (solo temas, nunca tokens ni contraseñas).

const CLAVE_INTERESES = 'feedlab:intereses_locales';

// Guarda los intereses como texto JSON.
export function guardarInteresesLocales(intereses) {
  try {
    localStorage.setItem(CLAVE_INTERESES, JSON.stringify(intereses));
  } catch (error) {
    console.error('No se pudo guardar en localStorage:', error);
  }
}

// Lee los intereses guardados. Si faltan o están corruptos devuelve [].
export function leerInteresesLocales() {
  try {
    const texto = localStorage.getItem(CLAVE_INTERESES);
    if (!texto) {
      return [];
    }
    const datos = JSON.parse(texto);
    // Cualquiera puede editar localStorage: se comprueba que sea un array de textos
    if (Array.isArray(datos) && datos.every(tema => typeof tema === 'string')) {
      return datos;
    }
    return [];
  } catch {
    // JSON corrupto (por ejemplo {mal}): se arranca con una lista vacía
    return [];
  }
}
