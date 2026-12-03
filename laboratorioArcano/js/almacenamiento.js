// Guardado del progreso. Hay dos repositorios con los mismos métodos:
// cargar() y guardar(estado). Ninguno lanza errores, devuelven { ok }.

export const CLAVE_PROGRESO = "laboratorio:v1:progreso";

// Acceder a localStorage puede lanzar un error si está bloqueado
function obtenerLocalStorage() {
  try {
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

export function crearRepositorioLocal(storage = obtenerLocalStorage()) {
  return {
    cargar() {
      if (!storage) {
        return { ok: false, motivo: "bloqueado" };
      }
      let texto;
      try {
        texto = storage.getItem(CLAVE_PROGRESO);
      } catch (error) {
        return { ok: false, motivo: "bloqueado" };
      }
      if (texto === null) {
        return { ok: true, valor: null };
      }
      try {
        return { ok: true, valor: JSON.parse(texto) };
      } catch (error) {
        return { ok: false, motivo: "corrupto" };
      }
    },

    guardar(estado) {
      if (!storage) {
        return { ok: false, motivo: "bloqueado" };
      }
      try {
        storage.setItem(CLAVE_PROGRESO, JSON.stringify(estado));
        return { ok: true };
      } catch (error) {
        return { ok: false, motivo: "bloqueado" };
      }
    },
  };
}

// Repositorio en memoria, sustituye a localStorage
export function crearRepositorioMemoria() {
  let texto = null;
  return {
    cargar() {
      if (texto === null) {
        return { ok: true, valor: null };
      }
      return { ok: true, valor: JSON.parse(texto) };
    },
    guardar(estado) {
      texto = JSON.stringify(estado);
      return { ok: true };
    },
  };
}
