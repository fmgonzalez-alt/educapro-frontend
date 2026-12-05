import React, { useState, useEffect } from 'react';
import {
  fetchInscripcionesBackend,
  fetchCursosBackend,
  listarUsuariosPorRol,
  crearInscripcionBackend,
  actualizarMatricula,
  anularMatricula,
  eliminarMatricula,
  listarPagos,
  confirmarPago,
  listarRecuperaciones,
  aprobarRecuperacion,
  rechazarRecuperacion,
  ESTADOS,
  ESTADOS_PAGO,
  METODOS_PAGO,
  formatoCLP
} from '../../services/api';

/**
 * Matriculas = ventas del instituto.
 * POST: realizar una venta (matricular) o anular con devolucion. PUT: cambiar estado, confirmar pago en efectivo,
 * aprobar/rechazar recuperacion. DELETE: eliminar registro.
 */
export const MatriculasAdmin = () => {
  const [matriculas, setMatriculas] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [recuperaciones, setRecuperaciones] = useState([]);
  const [venta, setVenta] = useState({ idEstudiante: '', idCurso: '', metodoPago: 'Débito' });
  const [errorVenta, setErrorVenta] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [anulando, setAnulando] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroCurso, setFiltroCurso] = useState('');

  const cargar = async () => {
    try {
      const [m, c, e, p, r] = await Promise.all([
        fetchInscripcionesBackend(),
        fetchCursosBackend(),
        listarUsuariosPorRol('ESTUDIANTE').catch(() => []),
        listarPagos().catch(() => []),
        listarRecuperaciones().catch(() => [])
      ]);
      setMatriculas(m || []);
      setCursos(c || []);
      setEstudiantes(e || []);
      setPagos(p || []);
      setRecuperaciones(r || []);
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  useEffect(() => { cargar(); }, []);

  const cursoPorId = Object.fromEntries(cursos.map((c) => [c.idNumerico, c]));
  const estudiantePorId = Object.fromEntries(estudiantes.map((u) => [u.idUsuario, u]));
  const pagoPorMatricula = Object.fromEntries(pagos.map((p) => [p.idInscripcion, p]));
  const recuperacionPendiente = Object.fromEntries(
    recuperaciones.filter((r) => r.estado === 'PENDIENTE').map((r) => [r.idInscripcion, r])
  );
  const nombreEstudiante = (id) => (estudiantePorId[id] ? `${estudiantePorId[id].nombre} ${estudiantePorId[id].apellido}` : `Usuario #${id}`);

  const realizarVenta = async (e) => {
    e.preventDefault();
    if (!venta.idEstudiante || !venta.idCurso) {
      setErrorVenta('Selecciona el estudiante y el curso.');
      return;
    }
    setErrorVenta('');
    try {
      const nueva = await crearInscripcionBackend({
        idEstudiante: Number(venta.idEstudiante),
        idCurso: Number(venta.idCurso),
        metodoPago: venta.metodoPago
      });
      setMensaje({ tipo: 'success', texto: `Venta registrada: matrícula #${nueva.idInscripcion} por ${formatoCLP(nueva.montoPagado)} (POST).` });
      setVenta({ idEstudiante: '', idCurso: '', metodoPago: 'Débito' });
      await cargar();
    } catch (err) {
      setErrorVenta(err.message);
    }
  };

  const cambiarEstado = async (m, idEstado) => {
    try {
      await actualizarMatricula(m.idInscripcion, { idEstado: Number(idEstado) });
      setMensaje({ tipo: 'success', texto: `Matrícula #${m.idInscripcion} actualizada a ${ESTADOS[idEstado].texto} (PUT).` });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const confirmarAnulacion = async (e) => {
    e.preventDefault();
    if (!motivo.trim()) {
      setMensaje({ tipo: 'warning', texto: 'Debes indicar el motivo de la anulación.' });
      return;
    }
    try {
      const r = await anularMatricula(anulando.idInscripcion, motivo.trim());
      setMensaje({ tipo: 'success', texto: `Matrícula #${r.idInscripcion} anulada. Devolución: ${formatoCLP(r.montoReembolsado)}.` });
      setAnulando(null);
      setMotivo('');
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const confirmarPagoEfectivo = async (pago) => {
    try {
      await confirmarPago(pago.idPago);
      setMensaje({ tipo: 'success', texto: `Pago de la matrícula #${pago.idInscripcion} confirmado en sucursal (PUT).` });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const resolverRecuperacion = async (solicitud, aprobar) => {
    try {
      if (aprobar) {
        await aprobarRecuperacion(solicitud.idRecuperacion);
        setMensaje({ tipo: 'success', texto: `Recuperación aprobada: la matrícula #${solicitud.idInscripcion} vuelve a En curso (PUT).` });
      } else {
        const observacion = window.prompt('Motivo del rechazo:');
        if (!observacion || !observacion.trim()) return;
        await rechazarRecuperacion(solicitud.idRecuperacion, observacion.trim());
        setMensaje({ tipo: 'success', texto: `Recuperación de la matrícula #${solicitud.idInscripcion} rechazada (PUT).` });
      }
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const eliminar = async (m) => {
    if (!window.confirm(`¿Eliminar definitivamente la matrícula #${m.idInscripcion}? Para devolver dinero usa "Anular".`)) return;
    try {
      await eliminarMatricula(m.idInscripcion);
      setMensaje({ tipo: 'success', texto: `Matrícula #${m.idInscripcion} eliminada (DELETE).` });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: err.message });
    }
  };

  const visibles = matriculas
    .filter((m) => !filtroEstado || m.idEstado === Number(filtroEstado))
    .filter((m) => !filtroCurso || m.idCurso === Number(filtroCurso))
    .sort((a, b) => b.idInscripcion - a.idInscripcion);

  return (
    <div className="row g-4">
      <div className="col-12 col-lg-4">
        <div className="card shadow-sm border-0 p-3 mb-3">
          <h5 className="fw-bold mb-3">Realizar venta (matrícula)</h5>
          {errorVenta && <div className="alert alert-danger py-2 small" role="alert">{errorVenta}</div>}
          <form onSubmit={realizarVenta} noValidate>
            <div className="mb-2">
              <label htmlFor="venta-estudiante" className="form-label small fw-semibold">Estudiante *</label>
              <select id="venta-estudiante" className="form-select form-select-sm" value={venta.idEstudiante} onChange={(e) => setVenta({ ...venta, idEstudiante: e.target.value })}>
                <option value="">-- Selecciona --</option>
                {estudiantes.filter((u) => u.idEstado === 1).map((u) => (
                  <option key={u.idUsuario} value={u.idUsuario}>{u.nombre} {u.apellido} ({u.rut})</option>
                ))}
              </select>
            </div>
            <div className="mb-2">
              <label htmlFor="venta-curso" className="form-label small fw-semibold">Curso *</label>
              <select id="venta-curso" className="form-select form-select-sm" value={venta.idCurso} onChange={(e) => setVenta({ ...venta, idCurso: e.target.value })}>
                <option value="">-- Selecciona --</option>
                {cursos.filter((c) => c.activo).map((c) => (
                  <option key={c.idNumerico} value={c.idNumerico}>{c.codigo} - {c.nombre} ({formatoCLP(c.precio)})</option>
                ))}
              </select>
            </div>
            <div className="mb-3">
              <label htmlFor="venta-metodo" className="form-label small fw-semibold">Método de pago</label>
              <select id="venta-metodo" className="form-select form-select-sm" value={venta.metodoPago} onChange={(e) => setVenta({ ...venta, metodoPago: e.target.value })}>
                {METODOS_PAGO.map((mp) => <option key={mp} value={mp}>{mp}</option>)}
              </select>
            </div>
            <p className="small text-muted">El backend valida cupos y cobra el precio vigente del curso.</p>
            <button type="submit" className="btn btn-success btn-sm w-100 fw-bold">Registrar venta (POST)</button>
          </form>
        </div>

        {anulando && (
          <div className="card shadow-sm border-warning p-3">
            <h6 className="fw-bold">Anular matrícula #{anulando.idInscripcion}</h6>
            <p className="small mb-2">
              Reembolso: <strong>{pagoPorMatricula[anulando.idInscripcion]?.estado === 'PENDIENTE' ? '0% (pago en efectivo no realizado)' : (anulando.idEstado === 1 ? '100%' : '50%')}</strong> de {formatoCLP(anulando.montoPagado)}
            </p>
            <form onSubmit={confirmarAnulacion}>
              <label htmlFor="motivo-anulacion" className="form-label small fw-semibold">Motivo *</label>
              <textarea id="motivo-anulacion" className="form-control form-control-sm mb-2" rows={2} maxLength={255} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-warning btn-sm w-100">Confirmar anulación (POST)</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setAnulando(null); setMotivo(''); }}>Cancelar</button>
              </div>
            </form>
          </div>
        )}
      </div>

      <div className="col-12 col-lg-8">
        {mensaje && <div className={`alert alert-${mensaje.tipo} py-2`} role="alert">{mensaje.texto}</div>}
        <div className="card shadow-sm border-0 p-3 table-responsive">
          <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
            <h5 className="fw-bold m-0">Matrículas ({visibles.length})</h5>
            <div className="d-flex gap-2">
              <select aria-label="Filtrar por curso" className="form-select form-select-sm w-auto" value={filtroCurso} onChange={(e) => setFiltroCurso(e.target.value)}>
                <option value="">Todos los cursos</option>
                {cursos.map((c) => <option key={c.idNumerico} value={c.idNumerico}>{c.codigo}</option>)}
              </select>
              <select aria-label="Filtrar por estado" className="form-select form-select-sm w-auto" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                <option value="">Todos los estados</option>
                {Object.entries(ESTADOS).map(([id, e]) => <option key={id} value={id}>{e.texto}</option>)}
              </select>
            </div>
          </div>
          <table className="table table-hover align-middle small">
            <thead>
              <tr><th>#</th><th>Estudiante</th><th>Curso</th><th>Pago</th><th>Devolución</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {visibles.map((m) => {
                const anulada = m.idEstado === 6;
                const pago = pagoPorMatricula[m.idInscripcion];
                const solicitud = recuperacionPendiente[m.idInscripcion];
                return (
                  <tr key={m.idInscripcion} className={anulada ? 'table-secondary' : ''}>
                    <td>{m.idInscripcion}</td>
                    <td>{nombreEstudiante(m.idEstudiante)}</td>
                    <td>{cursoPorId[m.idCurso]?.nombre || `Curso #${m.idCurso}`}</td>
                    <td>
                      {formatoCLP(m.montoPagado)}<br /><span className="text-muted">{m.metodoPago || '—'}</span>
                      {pago && (
                        <span className={`badge bg-${ESTADOS_PAGO[pago.estado]?.color || 'secondary'} d-block mt-1`}>
                          {ESTADOS_PAGO[pago.estado]?.texto || pago.estado}
                        </span>
                      )}
                      {pago?.estado === 'PENDIENTE' && (
                        <button className="btn btn-outline-success btn-sm mt-1" onClick={() => confirmarPagoEfectivo(pago)}>Confirmar pago</button>
                      )}
                    </td>
                    <td>{Number(m.montoReembolsado) > 0 ? formatoCLP(m.montoReembolsado) : '—'}</td>
                    <td>
                      {solicitud && (
                        <span className="badge bg-info text-dark d-block mb-1" title={solicitud.motivo}>Pide recuperación</span>
                      )}
                      {anulada ? (
                        <span className="badge" style={{ backgroundColor: ESTADOS[6].color }} title={m.motivoAnulacion}>Anulado</span>
                      ) : (
                        <select aria-label={`Estado de la matrícula ${m.idInscripcion}`} className="form-select form-select-sm" value={m.idEstado} onChange={(e) => cambiarEstado(m, e.target.value)}>
                          {[1, 2, 3, 4, 5].map((id) => <option key={id} value={id}>{ESTADOS[id].texto}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="text-nowrap">
                      {solicitud && (
                        <>
                          <button className="btn btn-outline-info btn-sm me-1" title={`Motivo: ${solicitud.motivo || ''}`} onClick={() => resolverRecuperacion(solicitud, true)}>Aprobar recuperación</button>
                          <button className="btn btn-outline-secondary btn-sm me-1" onClick={() => resolverRecuperacion(solicitud, false)}>Rechazar</button>
                        </>
                      )}
                      {(m.idEstado === 1 || m.idEstado === 2) && (
                        <button className="btn btn-outline-warning btn-sm me-1" onClick={() => { setAnulando(m); setMotivo(''); }}>Anular</button>
                      )}
                      <button className="btn btn-outline-danger btn-sm" onClick={() => eliminar(m)}>Eliminar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
