// Fachada de datos: la interfaz pide publicaciones y likes aquí y no sabe nada de URLs ni de fetch.
import {
  obtenerPublicaciones,
  obtenerCatalogo,
  obtenerDetalle,
  obtenerTemas,
  crearPublicacion,
  darLike,
  quitarLike,
  obtenerMisLikes,
  actualizarIntereses
} from './api.js';

export const repositorio = {
  listar: parametros => obtenerPublicaciones(parametros),
  catalogoCompleto: () => obtenerCatalogo(),
  obtenerPorId: id => obtenerDetalle(id),
  temas: () => obtenerTemas(),
  publicar: datos => crearPublicacion(datos),
  darLike: id => darLike(id),
  quitarLike: id => quitarLike(id),
  obtenerMisLikes: () => obtenerMisLikes(),
  guardarIntereses: intereses => actualizarIntereses(intereses)
};
