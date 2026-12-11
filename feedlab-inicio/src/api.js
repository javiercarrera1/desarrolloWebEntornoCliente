import { API_BASE_URL } from './config.js';
import { Publicacion } from './modelos/Publicacion.js';

// Contrato: GET /posts devuelve { posts: Publicacion[], total, limit, offset, hasMore }.
// Los errores de la API llegan como { error: { code, message } }.

// El token solo vive en memoria: nunca en localStorage ni en el código
let token = null;
// Callback que avisa a la interfaz cuando se cierra la sesión
let avisarCierreSesion = null;

// Función auxiliar para todas las peticiones: cabeceras, response.ok y lectura del JSON
async function peticion(ruta, opciones = {}) {
  const { metodo = 'GET', cuerpo = null, requiereAuth = false } = opciones;

  if (requiereAuth && !token) {
    throw new Error('Debes iniciar sesión para hacer esta operación');
  }

  const cabeceras = { Accept: 'application/json' };
  if (cuerpo) {
    cabeceras['Content-Type'] = 'application/json';
  }
  if (requiereAuth) {
    cabeceras.Authorization = `Bearer ${token}`;
  }

  // Primer await: llegan el código de estado y las cabeceras
  const respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
    method: metodo,
    headers: cabeceras,
    body: cuerpo ? JSON.stringify(cuerpo) : null
  });

  // Segundo await: se lee el cuerpo. Si no es JSON válido se queda en null
  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  // fetch no falla con 404 o 500, por eso hay que mirar response.ok
  if (!respuesta.ok) {
    // Un 401 en una ruta protegida significa token caducado o inválido
    if (respuesta.status === 401 && requiereAuth) {
      cerrarSesion();
    }
    let mensaje = `Error HTTP ${respuesta.status}`;
    if (datos && datos.error && datos.error.message) {
      mensaje = `${datos.error.message} (HTTP ${respuesta.status})`;
    }
    throw new Error(mensaje);
  }
  return datos;
}

// Pide una página de publicaciones (GET /posts).
export async function obtenerPublicaciones({ limit = 12, offset = 0, topic = '', search = '', sort = 'recent' } = {}) {
  let ruta = `/posts?limit=${limit}&offset=${offset}&sort=${sort}`;
  // topic y search solo se envían si tienen valor; encodeURIComponent protege tildes y espacios
  if (topic) {
    ruta += `&topic=${encodeURIComponent(topic)}`;
  }
  if (search) {
    ruta += `&search=${encodeURIComponent(search)}`;
  }

  const datos = await peticion(ruta);
  if (!datos || !Array.isArray(datos.posts)) {
    throw new TypeError('La respuesta de la API no contiene el array posts');
  }

  // Cada post pasa por el modelo: si un dato no es válido se rechaza
  const publicaciones = datos.posts.map(postJSON => new Publicacion(postJSON));
  return {
    posts: publicaciones,
    total: datos.total,
    limit: datos.limit,
    offset: datos.offset,
    hasMore: datos.hasMore
  };
}

// Recorre las páginas del catálogo (limit 50, máximo 5 páginas) para evaluar «Para ti».
export async function obtenerCatalogo() {
  // El Map por id evita duplicados si el catálogo cambia entre páginas
  const porId = new Map();
  let offset = 0;
  let paginas = 0;
  let hasMore = true;

  // Tope de seguridad de 5 páginas para no entrar en un bucle infinito
  while (hasMore && paginas < 5) {
    const pagina = await obtenerPublicaciones({ limit: 50, offset });
    for (const post of pagina.posts) {
      porId.set(post.id, post);
    }
    hasMore = pagina.hasMore;
    offset += 50;
    paginas++;
  }
  return [...porId.values()];
}

// Detalle de una publicación (GET /posts/{id}).
export async function obtenerDetalle(id) {
  const datos = await peticion(`/posts/${id}`);
  return new Publicacion(datos.post);
}

// Temáticas válidas (GET /topics).
export async function obtenerTemas() {
  const datos = await peticion('/topics');
  if (!datos || !Array.isArray(datos.topics)) {
    throw new TypeError('La respuesta de la API no contiene el array topics');
  }
  return datos.topics;
}

// Crea una cuenta (POST /auth/register).
export async function registrarUsuario({ displayName, email, password }) {
  const datos = await peticion('/auth/register', {
    metodo: 'POST',
    cuerpo: { displayName, email, password }
  });
  return datos.user;
}

// Inicia sesión (POST /auth/login) y guarda el token en memoria.
export async function iniciarSesion(email, password) {
  const datos = await peticion('/auth/login', {
    metodo: 'POST',
    cuerpo: { email, password }
  });
  if (!datos || typeof datos.token !== 'string' || !datos.user) {
    throw new TypeError('La respuesta del login no tiene token y usuario');
  }
  token = datos.token;
  return datos.user;
}

// Borra el token de memoria y avisa a la interfaz.
export function cerrarSesion() {
  token = null;
  if (avisarCierreSesion) {
    avisarCierreSesion();
  }
}

// Registra la función que se ejecutará al cerrarse la sesión.
export function alCerrarSesion(callback) {
  avisarCierreSesion = callback;
}

// Publica un post nuevo (POST /posts) con el token Bearer.
export async function crearPublicacion({ content, topic }) {
  const datos = await peticion('/posts', {
    metodo: 'POST',
    cuerpo: { content, topic },
    requiereAuth: true
  });
  return new Publicacion(datos.post);
}

// Comprueba la forma de LikeState antes de que la use la interfaz
function comprobarEstadoLike(datos) {
  if (!datos || typeof datos.liked !== 'boolean' || !Number.isInteger(datos.likes)) {
    throw new TypeError('La respuesta del like no tiene el formato esperado');
  }
  return datos;
}

// Da like (POST /posts/{id}/like).
export async function darLike(id) {
  const datos = await peticion(`/posts/${id}/like`, { metodo: 'POST', requiereAuth: true });
  return comprobarEstadoLike(datos);
}

// Retira el like (DELETE /posts/{id}/like).
export async function quitarLike(id) {
  const datos = await peticion(`/posts/${id}/like`, { metodo: 'DELETE', requiereAuth: true });
  return comprobarEstadoLike(datos);
}

// IDs de los posts con like del usuario (GET /users/me/likes).
export async function obtenerMisLikes() {
  const datos = await peticion('/users/me/likes', { requiereAuth: true });
  if (!datos || !Array.isArray(datos.postIds)) {
    throw new TypeError('La respuesta de la API no contiene el array postIds');
  }
  return datos;
}

// Guarda los intereses en el perfil (PATCH /users/me/preferences).
export async function actualizarIntereses(intereses) {
  const datos = await peticion('/users/me/preferences', {
    metodo: 'PATCH',
    cuerpo: { interests: intereses },
    requiereAuth: true
  });
  return datos.user;
}
