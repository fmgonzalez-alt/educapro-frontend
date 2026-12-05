import React, { useState, useEffect } from 'react';
import { listarUsuarios, crearUsuarioAdmin, actualizarUsuario, eliminarUsuario } from '../../services/api';
import { validarRut, validarEmail, limpiarRut } from '../../utils/validaciones';

const FORM_VACIO = { rut: '', nombre: '', apellido: '', email: '', password: '', rol: 'ESTUDIANTE', idEstado: 1 };
const ROLES = ['ADMIN', 'DOCENTE', 'ESTUDIANTE', 'COORDINADOR', 'FINANZAS', 'SOPORTE'];
const COLOR_ROL = { ADMIN: 'bg-danger', DOCENTE: 'bg-primary', ESTUDIANTE: 'bg-info text-dark' };

/** Administración de usuarios del sistema: GET, POST, PUT y DELETE. */
export const UsuariosAdmin = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [form, setForm] = useState(FORM_VACIO);
  const [editando, setEditando] = useState(null);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [filtroRol, setFiltroRol] = useState('');

  const cargar = async () => {
    try {
      setUsuarios(await listarUsuarios());
    } catch (e) {
      setMensaje({ tipo: 'danger', texto: e.message });
    }
  };

  useEffect(() => { cargar(); }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrores({ ...errores, [e.target.name]: '' });
  };

  const validar = () => {
    const e = {};
    // En edición solo se valida el RUT si se modificó (hay datos antiguos con formato distinto)
    const rutCambio = !editando || limpiarRut(form.rut) !== limpiarRut(editando.rut);
    if (rutCambio && !validarRut(form.rut)) e.rut = 'RUT inválido (ej: 12345678-5).';
    if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio.';
    else if (form.nombre.trim().length > 100) e.nombre = 'Máximo 100 caracteres.';
    if (!form.apellido.trim()) e.apellido = 'El apellido es obligatorio.';
    else if (form.apellido.trim().length > 100) e.apellido = 'Máximo 100 caracteres.';
    if (!validarEmail(form.email)) e.email = 'Correo inválido.';
    if (!editando && form.password.length < 6) e.password = 'La contraseña debe tener al menos 6 caracteres.';
    if (editando && form.password && form.password.length < 6) e.password = 'Si cambias la contraseña, mínimo 6 caracteres.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validar()) return;
    const datos = {
      rut: editando && limpiarRut(form.rut) === limpiarRut(editando.rut) ? editando.rut : limpiarRut(form.rut),
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      email: form.email.trim().toLowerCase(),
      rol: form.rol,
      idEstado: Number(form.idEstado),
      ...(form.password ? { password: form.password } : {})
    };
    try {
      if (editando) {
        await actualizarUsuario(editando.idUsuario, datos);
        setMensaje({ tipo: 'success', texto: `Usuario ${datos.email} actualizado (PUT).` });
      } else {
        await crearUsuarioAdmin(datos);
        setMensaje({ tipo: 'success', texto: `Usuario ${datos.email} creado (POST).` });
      }
      cancelar();
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const editar = (u) => {
    setEditando(u);
    setErrores({});
    setForm({ rut: u.rut, nombre: u.nombre, apellido: u.apellido, email: u.email, password: '', rol: u.rol, idEstado: u.idEstado });
  };

  const cancelar = () => {
    setEditando(null);
    setForm(FORM_VACIO);
    setErrores({});
  };

  const eliminar = async (u) => {
    if (!window.confirm(`¿Eliminar al usuario ${u.nombre} ${u.apellido} (${u.email})?`)) return;
    try {
      await eliminarUsuario(u.idUsuario);
      setMensaje({ tipo: 'success', texto: `Usuario ${u.email} eliminado (DELETE).` });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const campo = (name) => `form-control form-control-sm ${errores[name] ? 'is-invalid' : ''}`;
  const visibles = filtroRol ? usuarios.filter((u) => u.rol === filtroRol) : usuarios;

  return (
    <div className="row g-4">
      <div className="col-12 col-lg-4">
        <div className="card shadow-sm border-0 p-3">
          <h5 className="fw-bold mb-3">{editando ? `Editando a ${editando.nombre}` : 'Nuevo usuario'}</h5>
          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-2">
              <label htmlFor="usr-rut" className="form-label small fw-semibold">RUT *</label>
              <input id="usr-rut" name="rut" className={campo('rut')} value={form.rut} onChange={handleChange} placeholder="12345678-5" maxLength={12} />
              <div className="invalid-feedback">{errores.rut}</div>
            </div>
            <div className="row g-2 mb-2">
              <div className="col-6">
                <label htmlFor="usr-nombre" className="form-label small fw-semibold">Nombre *</label>
                <input id="usr-nombre" name="nombre" className={campo('nombre')} value={form.nombre} onChange={handleChange} />
                <div className="invalid-feedback">{errores.nombre}</div>
              </div>
              <div className="col-6">
                <label htmlFor="usr-apellido" className="form-label small fw-semibold">Apellido *</label>
                <input id="usr-apellido" name="apellido" className={campo('apellido')} value={form.apellido} onChange={handleChange} />
                <div className="invalid-feedback">{errores.apellido}</div>
              </div>
            </div>
            <div className="mb-2">
              <label htmlFor="usr-email" className="form-label small fw-semibold">Correo *</label>
              <input id="usr-email" type="email" name="email" autoComplete="off" className={campo('email')} value={form.email} onChange={handleChange} />
              <div className="invalid-feedback">{errores.email}</div>
            </div>
            <div className="mb-2">
              <label htmlFor="usr-password" className="form-label small fw-semibold">
                {editando ? 'Nueva contraseña (opcional)' : 'Contraseña *'}
              </label>
              <input id="usr-password" type="password" name="password" autoComplete="new-password" className={campo('password')} value={form.password} onChange={handleChange} />
              <div className="invalid-feedback">{errores.password}</div>
            </div>
            <div className="row g-2 mb-3">
              <div className="col-6">
                <label htmlFor="usr-rol" className="form-label small fw-semibold">Rol</label>
                <select id="usr-rol" name="rol" className="form-select form-select-sm" value={form.rol} onChange={handleChange}>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="col-6">
                <label htmlFor="usr-estado" className="form-label small fw-semibold">Estado</label>
                <select id="usr-estado" name="idEstado" className="form-select form-select-sm" value={form.idEstado} onChange={handleChange}>
                  <option value={1}>Activo</option>
                  <option value={0}>Inactivo</option>
                </select>
              </div>
            </div>
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-primary btn-sm w-100">
                {editando ? 'Actualizar (PUT)' : 'Crear usuario (POST)'}
              </button>
              {editando && <button type="button" className="btn btn-secondary btn-sm" onClick={cancelar}>Cancelar</button>}
            </div>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-8">
        {mensaje && <div className={`alert alert-${mensaje.tipo} py-2`} role="alert">{mensaje.texto}</div>}
        <div className="card shadow-sm border-0 p-3 table-responsive">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold m-0">Usuarios del sistema ({visibles.length})</h5>
            <select aria-label="Filtrar por rol" className="form-select form-select-sm w-auto" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)}>
              <option value="">Todos los roles</option>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <table className="table table-hover align-middle small">
            <thead>
              <tr><th>RUT</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {visibles.map((u) => (
                <tr key={u.idUsuario}>
                  <td>{u.rut}</td>
                  <td className="fw-semibold">{u.nombre} {u.apellido}</td>
                  <td>{u.email}</td>
                  <td><span className={`badge ${COLOR_ROL[u.rol] || 'bg-secondary'}`}>{u.rol}</span></td>
                  <td>{u.idEstado === 1 ? 'Activo' : 'Inactivo'}</td>
                  <td className="text-nowrap">
                    <button className="btn btn-outline-primary btn-sm me-1" onClick={() => editar(u)}>Editar</button>
                    <button className="btn btn-outline-danger btn-sm" onClick={() => eliminar(u)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
