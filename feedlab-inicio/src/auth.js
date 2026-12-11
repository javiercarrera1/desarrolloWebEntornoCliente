// Panel «Tu cuenta»: registro, login, perfil y cierre de sesión.
// El token lo guarda api.js en memoria. Aquí no se guardan contraseñas ni tokens.
import { registrarUsuario, iniciarSesion, cerrarSesion, alCerrarSesion } from './api.js';

const formRegistro = document.querySelector('#register-form');
const formLogin = document.querySelector('#login-form');
const perfil = document.querySelector('#profile');
const botonSalir = document.querySelector('#logout-button');

// Oculta los formularios y muestra quién ha entrado
function mostrarConectado(usuario) {
  formRegistro.style.display = 'none';
  formLogin.style.display = 'none';
  botonSalir.style.display = 'block';
  perfil.textContent = `Sesión iniciada como ${usuario.displayName} (${usuario.email}).`;
}

// Vuelve al modo de lectura anónima
function mostrarAnonimo() {
  formRegistro.style.display = '';
  formLogin.style.display = '';
  botonSalir.style.display = 'none';
}

// Desactiva el botón del formulario mientras espera a la API
function bloquearFormulario(formulario, bloqueado) {
  formulario.querySelector('button[type="submit"]').disabled = bloqueado;
}

// Login común al registro y al formulario de entrada
async function entrar(email, password, alEntrar) {
  const usuario = await iniciarSesion(email, password);
  // Se vacían los formularios para no dejar la contraseña escrita
  formRegistro.reset();
  formLogin.reset();
  mostrarConectado(usuario);
  await alEntrar(usuario);
}

// Conecta los formularios de la cuenta.
export function iniciarCuenta(alEntrar, alSalir) {
  formRegistro.addEventListener('submit', async evento => {
    evento.preventDefault();
    const displayName = formRegistro.elements.displayName.value.trim();
    const email = formRegistro.elements.email.value.trim();
    const password = formRegistro.elements.password.value;

    bloquearFormulario(formRegistro, true);
    perfil.textContent = 'Creando la cuenta…';
    try {
      await registrarUsuario({ displayName, email, password });
      // Tras registrarse se entra directamente con la misma cuenta
      await entrar(email, password, alEntrar);
    } catch (error) {
      perfil.textContent = `No se pudo completar el registro: ${error.message}`;
    } finally {
      bloquearFormulario(formRegistro, false);
    }
  });

  formLogin.addEventListener('submit', async evento => {
    evento.preventDefault();
    const email = formLogin.elements.email.value.trim();
    const password = formLogin.elements.password.value;

    bloquearFormulario(formLogin, true);
    perfil.textContent = 'Iniciando sesión…';
    try {
      await entrar(email, password, alEntrar);
    } catch (error) {
      perfil.textContent = `No se pudo iniciar sesión: ${error.message}`;
    } finally {
      bloquearFormulario(formLogin, false);
    }
  });

  botonSalir.addEventListener('click', () => {
    cerrarSesion();
  });

  // cerrarSesion() lo llama el botón y también api.js si recibe un 401
  alCerrarSesion(() => {
    mostrarAnonimo();
    perfil.textContent = 'Sesión cerrada.';
    alSalir();
  });
}
