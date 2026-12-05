import React, { useState } from 'react';
import { loginUsuarioBackend, registrarUsuarioBackend } from '../services/api';

export const LoginModal = ({ isOpen, onClose, onLoginSuccess }) => {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    rut: '',
    telefono: '',
    email: '',
    password: '',
    metodoPago: 'Débito'
  });

  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState('');
  const [cargando, setCargando] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrores({ ...errores, [e.target.name]: '' });
    setErrorServidor('');
  };

  const validarFormulario = () => {
    const nuevosErrores = {};
    const emailTrim = formData.email.trim().toLowerCase();

    if (!emailTrim || !emailTrim.includes('@') || !emailTrim.includes('.')) {
      nuevosErrores.email = 'Ingresa un correo electrónico válido (ej: admin@educapro.cl o usuario@gmail.com).';
    }

    if (!formData.password || formData.password.length < 4) {
      nuevosErrores.password = 'La contraseña es obligatoria (mínimo 4 caracteres).';
    }

    if (modoRegistro) {
      if (!formData.nombre.trim()) {
        nuevosErrores.nombre = 'El nombre es obligatorio.';
      }
      if (!formData.apellido.trim()) {
        nuevosErrores.apellido = 'El apellido es obligatorio.';
      }
      if (!formData.rut.trim() || formData.rut.length < 7) {
        nuevosErrores.rut = 'Ingresa un RUT válido.';
      }
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    setCargando(true);
    setErrorServidor('');
    try {
      const usuarioAutenticado = modoRegistro
        ? await registrarUsuarioBackend(formData)
        : await loginUsuarioBackend({ email: formData.email, password: formData.password });

      onLoginSuccess({
        ...usuarioAutenticado,
        metodoPago: formData.metodoPago
      });
      onClose();
    } catch (err) {
      setErrorServidor(err.message || 'Error al autenticar con el servidor.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content shadow-lg border-0 rounded-4">
          <div className="modal-header bg-dark text-white rounded-top-4">
            <h5 className="modal-title fw-bold">
              {modoRegistro ? '📝 Registro de Estudiante' : '🔐 Iniciar Sesión (JWT)'}
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="modal-body p-4">
              <div className="btn-group w-100 mb-3" role="group">
                <button
                  type="button"
                  className={`btn btn-sm fw-bold ${!modoRegistro ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => { setModoRegistro(false); setErrorServidor(''); }}
                >
                  Iniciar Sesión
                </button>
                <button
                  type="button"
                  className={`btn btn-sm fw-bold ${modoRegistro ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => { setModoRegistro(true); setErrorServidor(''); }}
                >
                  Crear Cuenta Nueva
                </button>
              </div>

              {errorServidor && (
                <div className="alert alert-danger py-2 small fw-semibold" role="alert">
                  ⚠️ {errorServidor}
                </div>
              )}

              {modoRegistro && (
                <>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label htmlFor="login-nombre" className="form-label fw-semibold">Nombre *</label>
                      <input
                        type="text"
                        id="login-nombre"
                        autoComplete="given-name"
                        name="nombre"
                        className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                        placeholder="Ej: Fernanda"
                        value={formData.nombre}
                        onChange={handleChange}
                      />
                      {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
                    </div>
                    <div className="col-6">
                      <label htmlFor="login-apellido" className="form-label fw-semibold">Apellido *</label>
                      <input
                        type="text"
                        id="login-apellido"
                        autoComplete="family-name"
                        name="apellido"
                        className={`form-control ${errores.apellido ? 'is-invalid' : ''}`}
                        placeholder="Ej: González"
                        value={formData.apellido}
                        onChange={handleChange}
                      />
                      {errores.apellido && <div className="invalid-feedback">{errores.apellido}</div>}
                    </div>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label htmlFor="login-rut" className="form-label fw-semibold">RUT *</label>
                      <input
                        type="text"
                        id="login-rut"
                        autoComplete="off"
                        name="rut"
                        className={`form-control ${errores.rut ? 'is-invalid' : ''}`}
                        placeholder="12.345.678-9"
                        value={formData.rut}
                        onChange={handleChange}
                      />
                      {errores.rut && <div className="invalid-feedback">{errores.rut}</div>}
                    </div>
                    <div className="col-6">
                      <label htmlFor="login-telefono" className="form-label fw-semibold">Teléfono</label>
                      <input
                        type="tel"
                        id="login-telefono"
                        autoComplete="tel"
                        inputMode="tel"
                        name="telefono"
                        className="form-control"
                        placeholder="+56912345678"
                        value={formData.telefono}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="mb-3">
                <label htmlFor="login-email" className="form-label fw-semibold">Correo Electrónico *</label>
                <input
                  type="email"
                  id="login-email"
                  autoComplete="email"
                  inputMode="email"
                  name="email"
                  className={`form-control ${errores.email ? 'is-invalid' : ''}`}
                  placeholder="admin@educapro.cl o estudiante@gmail.com"
                  value={formData.email}
                  onChange={handleChange}
                />
                {errores.email && <div className="invalid-feedback">{errores.email}</div>}
              </div>

              <div className="mb-3">
                <label htmlFor="login-password" className="form-label fw-semibold">Contraseña *</label>
                <input
                  type="password"
                  id="login-password"
                  autoComplete={modoRegistro ? 'new-password' : 'current-password'}
                  name="password"
                  className={`form-control ${errores.password ? 'is-invalid' : ''}`}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                />
                {errores.password && <div className="invalid-feedback">{errores.password}</div>}
              </div>

              {modoRegistro && (
                <div className="mb-2">
                  <label htmlFor="login-metodoPago" className="form-label fw-semibold">Método de Pago Preferido</label>
                  <select
                    id="login-metodoPago"
                    name="metodoPago"
                    className="form-select"
                    value={formData.metodoPago}
                    onChange={handleChange}
                  >
                    <option value="Efectivo">💵 Efectivo (Pago Presencial en Caja)</option>
                    <option value="Débito">💳 Débito (Redcompra / Webpay)</option>
                    <option value="Crédito">💳 Crédito (Hasta 12 cuotas)</option>
                  </select>
                </div>
              )}
            </div>

            <div className="modal-footer bg-light rounded-bottom-4">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn btn-primary fw-bold px-4" disabled={cargando}>
                {cargando ? 'Validando JWT...' : (modoRegistro ? 'Registrarme' : 'Ingresar')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};