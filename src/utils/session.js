// Gestion de sesion del frontend (IE3.3.2 / IE3.3.3)
// - El token JWT y los datos publicos del usuario se guardan en localStorage para sobrevivir a recargas.
// - Antes de confiar en la sesion se verifica la expiracion (claim "exp") del token.
// - El rol se usa SOLO para mostrar/ocultar interfaces; la seguridad real la aplica el backend (Spring Security).

const TOKEN_KEY = 'educapro_token';
const USER_KEY = 'educapro_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const getUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/** Decodifica el payload del JWT (sin verificar firma: eso lo hace el backend). */
export const decodificarToken = (token) => {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(base64))));
  } catch {
    return null;
  }
};

/** Segundos que le quedan al token (<= 0 si expiro o es invalido). */
export const segundosRestantes = (token) => {
  const payload = token ? decodificarToken(token) : null;
  if (!payload?.exp) return 0;
  return payload.exp - Math.floor(Date.now() / 1000);
};

export const tokenExpirado = (token) => segundosRestantes(token) <= 0;

/** Guarda token + usuario. `datos` es la respuesta del login: { token, idUsuario, nombre, ... }. */
export const guardarSesion = (datos) => {
  const { token, ...usuario } = datos;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(usuario));
  return usuario;
};

export const guardarUsuario = (usuario) => localStorage.setItem(USER_KEY, JSON.stringify(usuario));

export const limpiarSesion = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

/** Restaura la sesion al cargar la pagina; si el token no existe o expiro, la limpia. */
export const restaurarSesion = () => {
  const token = getToken();
  if (!token || tokenExpirado(token)) {
    limpiarSesion();
    return null;
  }
  return getUser();
};

// ---- Roles (ADMIN | DOCENTE | ESTUDIANTE) ----
export const rolDe = (user) => (user?.rol || '').toUpperCase();
export const tieneRol = (user, ...roles) => roles.includes(rolDe(user));
export const esAdmin = (user) => rolDe(user) === 'ADMIN';
export const esPersonal = (user) => tieneRol(user, 'ADMIN', 'DOCENTE');
