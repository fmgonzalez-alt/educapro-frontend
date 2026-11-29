import { tokenExpirado, restaurarSesion, guardarSesion, limpiarSesion, tieneRol, esAdmin } from './session';

// Genera un JWT de prueba (la firma no importa: el frontend solo lee "exp")
const crearToken = (expSegundos) => {
  const b64 = (o) => btoa(JSON.stringify(o)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256' })}.${b64({ exp: expSegundos })}.firma`;
};
const ahora = () => Math.floor(Date.now() / 1000);

describe('utils/session', () => {
  beforeEach(() => localStorage.clear());

  it('detecta un token expirado y uno vigente', () => {
    expect(tokenExpirado(crearToken(ahora() - 10))).toBe(true);
    expect(tokenExpirado(crearToken(ahora() + 3600))).toBe(false);
    expect(tokenExpirado('basura')).toBe(true);
  });

  it('restaura la sesion tras una recarga si el token esta vigente', () => {
    guardarSesion({ token: crearToken(ahora() + 3600), idUsuario: 1, nombre: 'Ana', rol: 'ADMIN' });
    const usuario = restaurarSesion();
    expect(usuario.nombre).toBe('Ana');
    expect(usuario.token).toBeUndefined(); // el token no se mezcla con los datos del usuario
  });

  it('limpia la sesion si el token expiro', () => {
    guardarSesion({ token: crearToken(ahora() - 5), idUsuario: 1, rol: 'ADMIN' });
    expect(restaurarSesion()).toBeNull();
    expect(localStorage.getItem('educapro_token')).toBeNull();
  });

  it('valida roles sin inferirlos del email', () => {
    expect(esAdmin({ rol: 'ADMIN' })).toBe(true);
    expect(esAdmin({ rol: 'ESTUDIANTE', email: 'admin@falso.cl' })).toBe(false);
    expect(tieneRol({ rol: 'docente' }, 'ADMIN', 'DOCENTE')).toBe(true);
  });

  afterEach(() => limpiarSesion());
});
