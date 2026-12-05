import React, { useState, useEffect } from 'react';
import {
  fetchCursosBackend,
  crearCursoBackend,
  actualizarCursoBackend,
  eliminarCursoBackend,
  listarDocentes,
  AREAS,
  formatoCLP
} from '../../services/api';
import { enteroPositivo } from '../../utils/validaciones';

const FORM_VACIO = {
  nombre: '',
  descripcion: '',
  area: 'Tecnología',
  duracion: '',
  precio: '',
  capacidadMax: '',
  idDocente: '',
  activo: true
};

/** Mantenedor de cursos: GET (listar), POST (crear), PUT (editar) y DELETE (eliminar). */
export const CursosAdmin = () => {
  const [cursos, setCursos] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [form, setForm] = useState(FORM_VACIO);
  const [editando, setEditando] = useState(null);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);

  const cargar = async () => {
    try {
      const [listaCursos, listaDocentes] = await Promise.all([fetchCursosBackend(), listarDocentes().catch(() => [])]);
      setCursos(listaCursos);
      setDocentes(listaDocentes || []);
    } catch (e) {
      setMensaje({ tipo: 'danger', texto: e.message });
    }
  };

  useEffect(() => { cargar(); }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    setErrores({ ...errores, [name]: '' });
  };

  const validar = () => {
    const e = {};
    if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio.';
    else if (form.nombre.trim().length > 150) e.nombre = 'Máximo 150 caracteres.';
    if (form.descripcion.length > 500) e.descripcion = 'Máximo 500 caracteres.';
    if (!enteroPositivo(form.duracion)) e.duracion = 'Las horas deben ser un entero mayor a 0.';
    if (!enteroPositivo(form.capacidadMax)) e.capacidadMax = 'La capacidad debe ser un entero mayor a 0.';
    if (!(Number(form.precio) > 0)) e.precio = 'El precio debe ser mayor a 0.';
    if (!form.idDocente) e.idDocente = 'Selecciona el profesor asignado.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const siguienteCodigo = () =>
    `CRS${String(Math.max(0, ...cursos.map((c) => Number(String(c.codigo).replace(/\D/g, '')) || 0)) + 1).padStart(3, '0')}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validar()) return;
    try {
      if (editando) {
        await actualizarCursoBackend(editando.idNumerico, { ...form, codigo: editando.codigo });
        setMensaje({ tipo: 'success', texto: `Curso ${editando.codigo} actualizado (PUT).` });
      } else {
        const creado = await crearCursoBackend({ ...form, codigo: siguienteCodigo() });
        setMensaje({ tipo: 'success', texto: `Curso ${creado.codigo} creado (POST).` });
      }
      cancelar();
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const editar = (curso) => {
    setEditando(curso);
    setErrores({});
    setForm({
      nombre: curso.nombre,
      descripcion: curso.descripcion || '',
      area: curso.area,
      duracion: curso.duracion,
      precio: curso.precio,
      capacidadMax: curso.capacidadMax,
      idDocente: curso.idDocente ?? '',
      activo: curso.activo
    });
  };

  const cancelar = () => {
    setEditando(null);
    setForm(FORM_VACIO);
    setErrores({});
  };

  const eliminar = async (curso) => {
    if (!window.confirm(`¿Eliminar el curso ${curso.codigo} - ${curso.nombre}?`)) return;
    try {
      await eliminarCursoBackend(curso.idNumerico);
      setMensaje({ tipo: 'success', texto: `Curso ${curso.codigo} eliminado (DELETE).` });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const campo = (name) => `form-control form-control-sm ${errores[name] ? 'is-invalid' : ''}`;

  return (
    <div className="row g-4">
      <div className="col-12 col-lg-4">
        <div className="card shadow-sm border-0 p-3">
          <h5 className="fw-bold mb-3">{editando ? `Editando ${editando.codigo}` : 'Nuevo curso'}</h5>
          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-2">
              <label htmlFor="curso-nombre" className="form-label small fw-semibold">Nombre del curso *</label>
              <input id="curso-nombre" name="nombre" className={campo('nombre')} value={form.nombre} onChange={handleChange} maxLength={150} />
              <div className="invalid-feedback">{errores.nombre}</div>
            </div>
            <div className="mb-2">
              <label htmlFor="curso-descripcion" className="form-label small fw-semibold">Descripción</label>
              <textarea id="curso-descripcion" name="descripcion" rows={2} className={campo('descripcion')} value={form.descripcion} onChange={handleChange} />
              <div className="invalid-feedback">{errores.descripcion}</div>
            </div>
            <div className="mb-2">
              <label htmlFor="curso-area" className="form-label small fw-semibold">Área *</label>
              <select id="curso-area" name="area" className="form-select form-select-sm" value={form.area} onChange={handleChange}>
                {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="mb-2">
              <label htmlFor="curso-docente" className="form-label small fw-semibold">Profesor asignado *</label>
              <select id="curso-docente" name="idDocente" className={`form-select form-select-sm ${errores.idDocente ? 'is-invalid' : ''}`} value={form.idDocente} onChange={handleChange}>
                <option value="">-- Selecciona un docente --</option>
                {docentes.map((d) => <option key={d.idUsuario} value={d.idUsuario}>{d.nombre} {d.apellido}</option>)}
              </select>
              <div className="invalid-feedback">{errores.idDocente}</div>
            </div>
            <div className="row g-2 mb-2">
              <div className="col-6">
                <label htmlFor="curso-horas" className="form-label small fw-semibold">Horas *</label>
                <input id="curso-horas" type="number" min="1" name="duracion" className={campo('duracion')} value={form.duracion} onChange={handleChange} />
                <div className="invalid-feedback">{errores.duracion}</div>
              </div>
              <div className="col-6">
                <label htmlFor="curso-capacidad" className="form-label small fw-semibold">Capacidad *</label>
                <input id="curso-capacidad" type="number" min="1" name="capacidadMax" className={campo('capacidadMax')} value={form.capacidadMax} onChange={handleChange} />
                <div className="invalid-feedback">{errores.capacidadMax}</div>
              </div>
            </div>
            <div className="mb-2">
              <label htmlFor="curso-precio" className="form-label small fw-semibold">Precio (CLP) *</label>
              <input id="curso-precio" type="number" min="1" name="precio" className={campo('precio')} value={form.precio} onChange={handleChange} />
              <div className="invalid-feedback">{errores.precio}</div>
            </div>
            <div className="form-check form-switch mb-3">
              <input id="curso-activo" type="checkbox" className="form-check-input" name="activo" checked={form.activo} onChange={handleChange} />
              <label htmlFor="curso-activo" className="form-check-label small">Curso activo (abierto a matrícula)</label>
            </div>
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-primary btn-sm w-100">
                {editando ? 'Actualizar (PUT)' : 'Guardar curso (POST)'}
              </button>
              {editando && <button type="button" className="btn btn-secondary btn-sm" onClick={cancelar}>Cancelar</button>}
            </div>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-8">
        {mensaje && <div className={`alert alert-${mensaje.tipo} py-2`} role="alert">{mensaje.texto}</div>}
        <div className="card shadow-sm border-0 p-3 table-responsive">
          <h5 className="fw-bold mb-3">Cursos registrados ({cursos.length})</h5>
          <table className="table table-hover align-middle small">
            <thead>
              <tr>
                <th>Código</th><th>Curso</th><th>Área</th><th>Profesor</th><th>Horas</th><th>Cupo</th><th>Precio</th><th>Estado</th><th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cursos.map((c) => (
                <tr key={c.idNumerico}>
                  <td><code>{c.codigo}</code></td>
                  <td className="fw-semibold">{c.nombre}</td>
                  <td>{c.area}</td>
                  <td>{c.profesor}</td>
                  <td>{c.duracion}</td>
                  <td>{c.capacidadMax}</td>
                  <td>{formatoCLP(c.precio)}</td>
                  <td>
                    <span className={`badge ${c.activo ? 'bg-success' : 'bg-secondary'}`}>{c.activo ? 'Activo' : 'Inactivo'}</span>
                  </td>
                  <td className="text-nowrap">
                    <button className="btn btn-outline-primary btn-sm me-1" onClick={() => editar(c)}>Editar</button>
                    <button className="btn btn-outline-danger btn-sm" onClick={() => eliminar(c)}>Eliminar</button>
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
