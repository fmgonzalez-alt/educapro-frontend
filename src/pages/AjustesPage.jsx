import React, { useState, useEffect } from 'react';
import { obtenerUsuario, actualizarUsuario } from '../services/api';

/**
 * Perfil del usuario autenticado.
 * GET C011 carga los datos y PUT C014 los actualiza en la base de datos (ms-usuarios).
 * El backend solo permite editar el propio perfil (o ADMIN) y nunca devuelve la contraseña.
 */
export const AjustesPage = ({ user, isLoggedIn, onOpenLogin, onUpdateUser }) => {
  const [form, setForm] = useState({ nombre: '', apellido: '', password: '', confirmacion: '' });
  const [datos, setDatos] = useState(null);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const idUsuario = user?.idUsuario;

  useEffect(() => {
    if (!isLoggedIn || !idUsuario) return;
    obtenerUsuario(idUsuario)
      .then((u) => {
        setDatos(u);
        setForm({ nombre: u.nombre || '', apellido: u.apellido || '', password: '', confirmacion: '' });
      })
      .catch((e) => setMensaje({ tipo: 'danger', texto: e.message }));
  }, [isLoggedIn, idUsuario]);

  if (!isLoggedIn || !user) {
    return (
      <div
        className="d-flex align-items-center justify-content-center px-3"
        style={{ backgroundColor: '#181414', minHeight: 'calc(100vh - 60px)', color: '#d7cdbb' }}
      >
        <div className="p-5 text-center rounded-4 shadow-lg" style={{ maxWidth: '600px', backgroundColor: '#443434', border: '1px solid #c4827e' }}>
          <div className="display-3 mb-3">🔒</div>
          <h3 className="fw-bold text-white mb-3">Acceso Restringido a Ajustes</h3>
          <p className="mb-4" style={{ color: '#e3c0be' }}>
            Debes iniciar sesión con tu cuenta institucional para gestionar tus datos de usuario.
          </p>
          <button className="btn fw-bold px-4 py-2 border-0" style={{ backgroundColor: '#c4827e', color: '#ffffff' }} onClick={onOpenLogin}>
            Iniciar Sesión / Crear Cuenta
          </button>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrores({ ...errores, [e.target.name]: '' });
    setMensaje(null);
  };

  const validar = () => {
    const e = {};
    if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio.';
    else if (form.nombre.trim().length > 100) e.nombre = 'Máximo 100 caracteres.';
    if (!form.apellido.trim()) e.apellido = 'El apellido es obligatorio.';
    else if (form.apellido.trim().length > 100) e.apellido = 'Máximo 100 caracteres.';
    if (form.password && form.password.length < 6) e.password = 'La nueva contraseña debe tener al menos 6 caracteres.';
    if (form.password !== form.confirmacion) e.confirmacion = 'Las contraseñas no coinciden.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    if (!validar()) return;
    setGuardando(true);
    try {
      const actualizado = await actualizarUsuario(idUsuario, {
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        email: datos?.email || user.email,
        ...(form.password ? { password: form.password } : {})
      });
      setDatos(actualizado);
      setForm({ nombre: actualizado.nombre, apellido: actualizado.apellido, password: '', confirmacion: '' });
      if (onUpdateUser) {
        onUpdateUser({
          ...user,
          nombreReal: actualizado.nombre,
          apellido: actualizado.apellido,
          nombre: `${actualizado.nombre} ${actualizado.apellido}`.trim()
        });
      }
      setMensaje({ tipo: 'success', texto: '✅ Datos actualizados correctamente (PUT).' });
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  const campo = (name) => `form-control ${errores[name] ? 'is-invalid' : ''}`;

  return (
    <div style={{ backgroundColor: '#181414', color: '#d7cdbb', minHeight: 'calc(100vh - 60px)', paddingTop: '3.5rem', paddingBottom: '4rem' }}>
      <div className="container" style={{ maxWidth: '850px' }}>
        <div className="p-4 p-md-5 rounded-4 shadow-lg" style={{ backgroundColor: '#443434', border: '1px solid #c4827e' }}>
          <div className="mb-4 pb-3 border-bottom" style={{ borderColor: '#c4827e' }}>
            <span className="badge mb-2 px-3 py-2 fw-bold text-uppercase shadow-sm" style={{ backgroundColor: '#c4827e', color: '#ffffff' }}>
              Configuración de Perfil
            </span>
            <h2 className="fw-bold text-white m-0">Ajustes de Usuario</h2>
          </div>

          {mensaje && (
            <div className={`alert alert-${mensaje.tipo} fw-bold mb-4 shadow-sm`} role="alert">{mensaje.texto}</div>
          )}

          <form onSubmit={handleGuardar} noValidate>
            <h5 className="fw-bold text-white mb-3 border-bottom pb-2" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
              1. Información personal
            </h5>
            <div className="row g-3 mb-4">
              <div className="col-12 col-md-6">
                <label htmlFor="aj-nombre" className="form-label text-light small fw-bold">Nombre</label>
                <input id="aj-nombre" name="nombre" autoComplete="given-name" className={campo('nombre')} value={form.nombre} onChange={handleChange} maxLength={100} />
                <div className="invalid-feedback">{errores.nombre}</div>
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="aj-apellido" className="form-label text-light small fw-bold">Apellido</label>
                <input id="aj-apellido" name="apellido" autoComplete="family-name" className={campo('apellido')} value={form.apellido} onChange={handleChange} maxLength={100} />
                <div className="invalid-feedback">{errores.apellido}</div>
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="aj-email" className="form-label text-light small fw-bold">Correo institucional</label>
                <input id="aj-email" className="form-control bg-dark text-light border-secondary" value={datos?.email || user.email || ''} disabled />
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="aj-rut" className="form-label text-light small fw-bold">RUT</label>
                <input id="aj-rut" className="form-control bg-dark text-light border-secondary" value={datos?.rut || user.rut || ''} disabled />
              </div>
            </div>

            <h5 className="fw-bold text-white mb-3 border-bottom pb-2" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
              2. Cambiar contraseña (opcional)
            </h5>
            <div className="row g-3 mb-4">
              <div className="col-12 col-md-6">
                <label htmlFor="aj-password" className="form-label text-light small fw-bold">Nueva contraseña</label>
                <input id="aj-password" type="password" name="password" autoComplete="new-password" className={campo('password')} value={form.password} onChange={handleChange} />
                <div className="invalid-feedback">{errores.password}</div>
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="aj-confirmacion" className="form-label text-light small fw-bold">Confirmar contraseña</label>
                <input id="aj-confirmacion" type="password" name="confirmacion" autoComplete="new-password" className={campo('confirmacion')} value={form.confirmacion} onChange={handleChange} />
                <div className="invalid-feedback">{errores.confirmacion}</div>
              </div>
            </div>

            <div className="text-end pt-3 border-top" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
              <button type="submit" className="btn fw-bold px-4 py-2 border-0" style={{ backgroundColor: '#c4827e', color: '#ffffff' }} disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
