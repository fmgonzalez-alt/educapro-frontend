import React, { useState } from 'react';
import { ESTADOS } from '../../services/api';
import { validarNota } from '../../utils/validaciones';

/**
 * Una fila del libro de clases: notas (POST/PUT/DELETE), asistencia del día (POST),
 * detalle de asistencia (PUT/DELETE) y certificado: emitir (POST), reemitir (PUT) y revocar (DELETE).
 */
export const FilaEstudiante = ({
  matricula,
  nombre,
  calificacion,
  asistencias,
  certificado,
  onGuardarNotas,
  onEliminarNotas,
  onMarcarAsistencia,
  onCambiarAsistencia,
  onEliminarAsistencia,
  onEmitirCertificado,
  onReemitirCertificado,
  onRevocarCertificado
}) => {
  const [notas, setNotas] = useState({
    nota1: calificacion?.nota1 ?? '',
    nota2: calificacion?.nota2 ?? '',
    nota3: calificacion?.nota3 ?? ''
  });
  const [error, setError] = useState('');
  const [verAsistencia, setVerAsistencia] = useState(false);

  const anulada = matricula.idEstado === 6;
  const certificada = matricula.idEstado === 5;
  const estado = ESTADOS[matricula.idEstado] || ESTADOS[1];
  const presentes = asistencias.filter((a) => a.presente).length;
  const porcentaje = asistencias.length ? Math.round((presentes * 1000) / asistencias.length) / 10 : 0;

  const guardar = () => {
    const invalidas = ['nota1', 'nota2', 'nota3'].filter((k) => !validarNota(notas[k]));
    if (invalidas.length) {
      setError('Cada nota debe estar entre 1.0 y 7.0 (un decimal).');
      return;
    }
    setError('');
    onGuardarNotas(matricula, calificacion, {
      nota1: Number(notas.nota1),
      nota2: Number(notas.nota2),
      nota3: Number(notas.nota3)
    });
  };

  const inputNota = (k, i) => (
    <input
      type="number"
      step="0.1"
      min="1"
      max="7"
      aria-label={`Nota ${i} de ${nombre}`}
      className="form-control form-control-sm"
      style={{ width: '4.2rem' }}
      value={notas[k]}
      disabled={anulada || certificada}
      onChange={(e) => { setNotas({ ...notas, [k]: e.target.value }); setError(''); }}
    />
  );

  return (
    <>
      <tr className={anulada ? 'table-secondary' : ''}>
        <td className="fw-semibold">{nombre}</td>
        <td>
          <div className="d-flex gap-1">{inputNota('nota1', 1)}{inputNota('nota2', 2)}{inputNota('nota3', 3)}</div>
          {error && <small className="text-danger d-block" role="alert">{error}</small>}
        </td>
        <td className="fw-bold">{calificacion?.promedioFinal ?? '—'}</td>
        <td><span className="badge" style={{ backgroundColor: estado.color }}>{estado.texto}</span></td>
        <td className="text-nowrap">
          <span className={`fw-semibold ${porcentaje < 75 && asistencias.length ? 'text-danger' : ''}`}>{porcentaje}%</span>
          <small className="text-muted"> ({presentes}/{asistencias.length})</small>
          {!anulada && (
            <div className="btn-group btn-group-sm ms-2">
              <button type="button" className="btn btn-outline-success" onClick={() => onMarcarAsistencia(matricula, true)}>Presente</button>
              <button type="button" className="btn btn-outline-danger" onClick={() => onMarcarAsistencia(matricula, false)}>Ausente</button>
            </div>
          )}
          {asistencias.length > 0 && (
            <button type="button" className="btn btn-link btn-sm p-0 ms-2" onClick={() => setVerAsistencia(!verAsistencia)}>
              {verAsistencia ? 'Ocultar' : 'Detalle'}
            </button>
          )}
        </td>
        <td className="text-nowrap">
          {!anulada && !certificada && (
            <>
              <button type="button" className="btn btn-primary btn-sm me-1" onClick={guardar}>
                {calificacion ? 'Actualizar notas (PUT)' : 'Guardar notas (POST)'}
              </button>
              {calificacion && (
                <button type="button" className="btn btn-outline-danger btn-sm me-1" onClick={() => onEliminarNotas(calificacion)}>Borrar notas</button>
              )}
            </>
          )}
          {matricula.idEstado === 3 && !certificado && (
            <button type="button" className="btn btn-success btn-sm" onClick={() => onEmitirCertificado(matricula)}>Emitir certificado</button>
          )}
          {certificado && (
            <>
              <span className="badge bg-success me-1">{certificado.codigoVerificacion}</span>
              <button type="button" className="btn btn-outline-primary btn-sm me-1" onClick={() => onReemitirCertificado(certificado)}>Reemitir (PUT)</button>
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => onRevocarCertificado(certificado)}>Revocar (DELETE)</button>
            </>
          )}
          {anulada && <small className="text-muted">Matrícula anulada</small>}
        </td>
      </tr>
      {verAsistencia && (
        <tr>
          <td colSpan={6} className="bg-light">
            <div className="d-flex flex-wrap gap-2">
              {[...asistencias].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((a) => (
                <div key={a.idAsistencia} className="border rounded px-2 py-1 small d-flex align-items-center gap-2 bg-white">
                  <span>{a.fecha}</span>
                  <button
                    type="button"
                    className={`btn btn-sm py-0 ${a.presente ? 'btn-success' : 'btn-danger'}`}
                    title="Cambiar (PUT)"
                    onClick={() => onCambiarAsistencia(a)}
                  >
                    {a.presente ? 'Presente' : 'Ausente'}
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0" aria-label={`Eliminar asistencia del ${a.fecha}`} onClick={() => onEliminarAsistencia(a)}>×</button>
                </div>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};
