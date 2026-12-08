import React, { useState, useEffect, useCallback } from 'react';
import {
  fetchCursosBackend,
  listarMatriculasDeCurso,
  listarUsuariosPorRol,
  fetchCalificacionesBackend,
  fetchAsistenciaBackend,
  fetchCertificadosBackend,
  crearNotas,
  actualizarNotas,
  eliminarNotas,
  registrarAsistencia,
  actualizarAsistencia,
  eliminarAsistencia,
  emitirCertificado,
  reemitirCertificado,
  eliminarCertificado,
  hoyISO
} from '../services/api';
import { esAdmin } from '../utils/session';
import { FilaEstudiante } from '../components/docente/FilaEstudiante';

/**
 * Panel del profesor (y del administrador): libro de clases digital.
 * Reemplaza las planillas Excel del caso: notas, asistencia y certificación.
 */
export const DocentePanel = ({ user }) => {
  const [cursos, setCursos] = useState([]);
  const [idCurso, setIdCurso] = useState('');
  const [matriculas, setMatriculas] = useState([]);
  const [estudiantes, setEstudiantes] = useState({});
  const [calificaciones, setCalificaciones] = useState([]);
  const [asistencias, setAsistencias] = useState([]);
  const [certificados, setCertificados] = useState([]);
  const [fechaClase, setFechaClase] = useState(hoyISO());
  const [mensaje, setMensaje] = useState(null);

  // Cursos del docente (el administrador ve todos)
  useEffect(() => {
    fetchCursosBackend()
      .then((lista) => {
        const propios = esAdmin(user) ? lista : lista.filter((c) => Number(c.idDocente) === Number(user?.idUsuario));
        setCursos(propios);
        if (propios.length === 1) setIdCurso(String(propios[0].idNumerico));
      })
      .catch((e) => setMensaje({ tipo: 'danger', texto: e.message }));
    listarUsuariosPorRol('ESTUDIANTE')
      .then((lista) => setEstudiantes(Object.fromEntries(lista.map((u) => [u.idUsuario, `${u.nombre} ${u.apellido}`]))))
      .catch(() => setEstudiantes({}));
  }, [user]);

  const cargarCurso = useCallback(async () => {
    if (!idCurso) return;
    try {
      const [m, c, a, ce] = await Promise.all([
        listarMatriculasDeCurso(idCurso),
        fetchCalificacionesBackend(),
        fetchAsistenciaBackend(),
        fetchCertificadosBackend()
      ]);
      setMatriculas((m || []).sort((x, y) => x.idInscripcion - y.idInscripcion));
      setCalificaciones(c || []);
      setAsistencias(a || []);
      setCertificados(ce || []);
    } catch (e) {
      setMensaje({ tipo: 'danger', texto: e.message });
    }
  }, [idCurso]);

  useEffect(() => { cargarCurso(); }, [cargarCurso]);

  const ejecutar = async (accion, textoExito) => {
    try {
      await accion();
      setMensaje({ tipo: 'success', texto: textoExito });
      await cargarCurso();
    } catch (e) {
      setMensaje({ tipo: 'danger', texto: e.message });
    }
  };

  const nombre = (id) => estudiantes[id] || `Estudiante #${id}`;

  const handlers = {
    onGuardarNotas: (m, cal, notas) => ejecutar(
      () => (cal ? actualizarNotas(cal.idCalificacion, notas) : crearNotas(m.idInscripcion, notas)),
      `Notas de ${nombre(m.idEstudiante)} ${cal ? 'actualizadas (PUT)' : 'registradas (POST)'}.`
    ),
    onEliminarNotas: (cal) => {
      if (!window.confirm('¿Borrar las notas de este estudiante?')) return;
      ejecutar(() => eliminarNotas(cal.idCalificacion), 'Notas eliminadas (DELETE).');
    },
    onMarcarAsistencia: (m, presente) => ejecutar(
      () => registrarAsistencia(m.idInscripcion, fechaClase, presente),
      `Asistencia del ${fechaClase} registrada para ${nombre(m.idEstudiante)} (POST).`
    ),
    onCambiarAsistencia: (a) => ejecutar(
      () => actualizarAsistencia(a.idAsistencia, { presente: !a.presente }),
      `Asistencia del ${a.fecha} actualizada (PUT).`
    ),
    onEliminarAsistencia: (a) => ejecutar(
      () => eliminarAsistencia(a.idAsistencia),
      `Asistencia del ${a.fecha} eliminada (DELETE).`
    ),
    onEmitirCertificado: (m) => ejecutar(
      () => emitirCertificado(m.idInscripcion),
      `Certificado emitido para ${nombre(m.idEstudiante)} (POST).`
    ),
    onReemitirCertificado: (c) => ejecutar(
      () => reemitirCertificado(c.idCertificado),
      'Certificado reemitido con un nuevo código de verificación (PUT).'
    ),
    onRevocarCertificado: (c) => {
      if (!window.confirm('¿Revocar este certificado? La matrícula volverá a estado Aprobado.')) return;
      ejecutar(() => eliminarCertificado(c.idCertificado), 'Certificado revocado (DELETE).');
    }
  };

  const cursoActual = cursos.find((c) => String(c.idNumerico) === String(idCurso));

  return (
    <div className="container-fluid px-3 px-lg-5 my-4">
      <h2 className="fw-bold mb-1 text-white">Panel Docente — Libro de clases</h2>
      <p className="text-light">Registra notas, asistencia y emite certificados de tus cursos.</p>

      <div className="row g-2 align-items-end mb-3">
        <div className="col-12 col-md-5">
          <label htmlFor="docente-curso" className="form-label small fw-semibold text-light">Curso</label>
          <select id="docente-curso" className="form-select" value={idCurso} onChange={(e) => { setIdCurso(e.target.value); setMensaje(null); }}>
            <option value="">-- Selecciona un curso --</option>
            {cursos.map((c) => <option key={c.idNumerico} value={c.idNumerico}>{c.codigo} - {c.nombre}</option>)}
          </select>
        </div>
        <div className="col-6 col-md-3">
          <label htmlFor="docente-fecha" className="form-label small fw-semibold text-light">Fecha de la clase</label>
          <input id="docente-fecha" type="date" className="form-control" value={fechaClase} max={hoyISO()} onChange={(e) => setFechaClase(e.target.value)} />
        </div>
      </div>

      {cursos.length === 0 && <div className="alert alert-info">No tienes cursos asignados.</div>}
      {mensaje && <div className={`alert alert-${mensaje.tipo} py-2`} role="alert">{mensaje.texto}</div>}

      {cursoActual && (
        <div className="card shadow-sm border-0 p-3 table-responsive">
          <h5 className="fw-bold mb-3">
            {cursoActual.nombre} <small className="text-muted">({matriculas.filter((m) => m.idEstado !== 6).length}/{cursoActual.capacidadMax} estudiantes)</small>
          </h5>
          {matriculas.length === 0 ? (
            <p className="text-muted m-0">Este curso aún no tiene estudiantes matriculados.</p>
          ) : (
            <table className="table align-middle small">
              <thead>
                <tr><th>Estudiante</th><th>Notas (N1 · N2 · N3)</th><th>Promedio</th><th>Estado</th><th>Asistencia</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {matriculas.map((m) => (
                  <FilaEstudiante
                    key={m.idInscripcion}
                    matricula={m}
                    nombre={nombre(m.idEstudiante)}
                    calificacion={calificaciones.find((c) => c.idInscripcion === m.idInscripcion)}
                    asistencias={asistencias.filter((a) => a.idInscripcion === m.idInscripcion)}
                    certificado={certificados.find((c) => c.idInscripcion === m.idInscripcion)}
                    {...handlers}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
