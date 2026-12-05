import React, { useState, useEffect } from 'react';
import { obtenerCargaDocente, asignarCursoDocente, quitarCursoDocente } from '../../services/api';

/**
 * Carga académica y asignación de profesores (problemática del caso: el coordinador
 * no sabe qué curso dicta cada docente). GET carga, PUT asignar, DELETE quitar.
 * El backend valida el máximo de cursos activos y de horas por docente.
 */
export const DocentesAdmin = () => {
  const [carga, setCarga] = useState(null);
  const [seleccion, setSeleccion] = useState({});
  const [mensaje, setMensaje] = useState(null);

  const cargar = async () => {
    try {
      setCarga(await obtenerCargaDocente());
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  useEffect(() => { cargar(); }, []);

  const asignar = async (docente) => {
    const idCurso = seleccion[docente.idDocente];
    if (!idCurso) {
      setMensaje({ tipo: 'warning', texto: `Selecciona el curso que dictará ${docente.nombre}.` });
      return;
    }
    try {
      const curso = await asignarCursoDocente(docente.idDocente, Number(idCurso));
      setMensaje({ tipo: 'success', texto: `${curso.nombre} asignado a ${docente.nombre} (PUT).` });
      setSeleccion({ ...seleccion, [docente.idDocente]: '' });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const quitar = async (docente, curso) => {
    if (!window.confirm(`¿Quitar ${curso.nombre} a ${docente.nombre}?`)) return;
    try {
      await quitarCursoDocente(docente.idDocente, curso.idCurso);
      setMensaje({ tipo: 'success', texto: `${curso.nombre} quedó sin docente (DELETE).` });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  if (!carga) {
    return mensaje ? <div className={`alert alert-${mensaje.tipo}`} role="alert">{mensaje.texto}</div> : <p className="text-muted">Cargando carga académica...</p>;
  }

  const sinDocente = carga.cursosSinDocente || [];

  return (
    <div>
      {mensaje && <div className={`alert alert-${mensaje.tipo} py-2`} role="alert">{mensaje.texto}</div>}
      <p className="small text-muted">
        Cada docente puede dictar hasta <strong>{carga.maxCursos} cursos activos</strong> y <strong>{carga.maxHoras} horas</strong>.
      </p>

      {sinDocente.length > 0 && (
        <div className="alert alert-warning py-2">
          <strong>Cursos activos sin docente:</strong> {sinDocente.map((c) => `${c.codigo} ${c.nombre}`).join(', ')}
        </div>
      )}

      <div className="card shadow-sm border-0 p-3 table-responsive">
        <h5 className="fw-bold mb-3">Carga académica por docente</h5>
        <table className="table align-middle small">
          <thead>
            <tr><th>Docente</th><th>Cursos que dicta</th><th>Horas</th><th>Asignar curso</th></tr>
          </thead>
          <tbody>
            {(carga.docentes || []).map((d) => (
              <tr key={d.idDocente}>
                <td className="fw-semibold">{d.nombre}</td>
                <td>
                  {d.cursos.length === 0 && <span className="text-muted">Sin cursos</span>}
                  {d.cursos.map((c) => (
                    <span key={c.idCurso} className="badge bg-light text-dark border me-1 mb-1">
                      {c.codigo} {c.nombre}{' '}
                      <button type="button" className="btn btn-link btn-sm p-0 text-danger" aria-label={`Quitar ${c.nombre} a ${d.nombre}`} onClick={() => quitar(d, c)}>✕</button>
                    </span>
                  ))}
                </td>
                <td>
                  <span className={`badge ${d.disponible ? 'bg-success' : 'bg-danger'}`}>
                    {d.totalHoras} h · {d.totalCursos}/{carga.maxCursos}
                  </span>
                </td>
                <td>
                  <div className="d-flex gap-1">
                    <select
                      aria-label={`Curso para ${d.nombre}`}
                      className="form-select form-select-sm"
                      value={seleccion[d.idDocente] || ''}
                      onChange={(e) => setSeleccion({ ...seleccion, [d.idDocente]: e.target.value })}
                    >
                      <option value="">-- Curso --</option>
                      {sinDocente.map((c) => <option key={c.idCurso} value={c.idCurso}>{c.codigo} - {c.nombre}</option>)}
                    </select>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => asignar(d)}>Asignar</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
