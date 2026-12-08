import React, { useState, useEffect } from 'react';
import { obtenerReporte, fetchCursosBackend, listarUsuarios, formatoCLP, ESTADOS } from '../../services/api';

const Indicador = ({ titulo, valor, detalle, color = 'primary' }) => (
  <div className="col-6 col-md-4 col-xl-2">
    <div className={`card border-0 shadow-sm h-100 border-start border-4 border-${color}`}>
      <div className="card-body p-3">
        <small className="text-muted d-block">{titulo}</small>
        <span className="fs-5 fw-bold">{valor}</span>
        {detalle && <small className="d-block text-muted">{detalle}</small>}
      </div>
    </div>
  </div>
);

/** Reporte de ventas y rendimiento académico (GET C110). */
export const ReportesAdmin = () => {
  const [reporte, setReporte] = useState(null);
  const [cursos, setCursos] = useState({});
  const [usuarios, setUsuarios] = useState({});
  const [filtro, setFiltro] = useState({ desde: '', hasta: '' });
  const [error, setError] = useState('');

  const cargar = async (f = filtro) => {
    if (f.desde && f.hasta && f.desde > f.hasta) {
      setError('La fecha "desde" no puede ser posterior a "hasta".');
      return;
    }
    try {
      setError('');
      const [r, c, u] = await Promise.all([
        obtenerReporte(f),
        fetchCursosBackend().catch(() => []),
        listarUsuarios().catch(() => [])
      ]);
      setReporte(r);
      setCursos(Object.fromEntries(c.map((x) => [x.idNumerico, x])));
      setUsuarios(Object.fromEntries(u.map((x) => [x.idUsuario, `${x.nombre} ${x.apellido}`])));
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { cargar({ desde: '', hasta: '' }); }, []);

  const filtrar = (e) => {
    e.preventDefault();
    cargar(filtro);
  };

  const limpiar = () => {
    const vacio = { desde: '', hasta: '' };
    setFiltro(vacio);
    cargar(vacio);
  };

  const nombreCurso = (id) => (cursos[id] ? `${cursos[id].codigo} - ${cursos[id].nombre}` : `Curso #${id}`);
  const pct = (v) => `${Number(v || 0).toFixed(1)}%`;

  return (
    <div>
      <form className="row g-2 align-items-end mb-3" onSubmit={filtrar}>
        <div className="col-auto">
          <label htmlFor="rep-desde" className="form-label small fw-semibold mb-1 text-light">Desde</label>
          <input id="rep-desde" type="date" className="form-control form-control-sm" value={filtro.desde} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })} />
        </div>
        <div className="col-auto">
          <label htmlFor="rep-hasta" className="form-label small fw-semibold mb-1 text-light">Hasta</label>
          <input id="rep-hasta" type="date" className="form-control form-control-sm" value={filtro.hasta} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })} />
        </div>
        <div className="col-auto">
          <button type="submit" className="btn btn-primary btn-sm">Generar reporte</button>
          <button type="button" className="btn btn-outline-light btn-sm ms-2" onClick={limpiar}>Todo el período</button>
          <button type="button" className="btn btn-outline-light btn-sm ms-2" onClick={() => window.print()}>Imprimir</button>
        </div>
      </form>

      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

      {reporte && (
        <>
          <div className="row g-3 mb-4">
            <Indicador titulo="Ventas (matrículas)" valor={reporte.totalMatriculas} detalle={`${reporte.matriculasVigentes} vigentes`} />
            <Indicador titulo="Ingresos brutos" valor={formatoCLP(reporte.ingresosBrutos)} detalle={`Efectivo por cobrar: ${formatoCLP(reporte.montoPendiente)} (${reporte.pagosPendientes ?? 0})`} color="info" />
            <Indicador titulo="Devoluciones" valor={formatoCLP(reporte.totalReembolsado)} detalle={`${reporte.matriculasAnuladas} anuladas`} color="warning" />
            <Indicador titulo="Ingresos netos" valor={formatoCLP(reporte.ingresosNetos)} color="success" />
            <Indicador titulo="Tasa de aprobación" valor={pct(reporte.tasaAprobacion)} detalle={`Promedio notas: ${reporte.promedioNotas ?? '—'}`} color="success" />
            <Indicador titulo="Tasa de deserción" valor={pct(reporte.tasaDesercion)} detalle={`Asistencia: ${pct(reporte.porcentajeAsistencia)}`} color="danger" />
          </div>

          <div className="row g-4 mb-4">
            <div className="col-12 col-lg-6">
              <div className="card border-0 shadow-sm p-3 h-100">
                <h6 className="fw-bold mb-3">Matrículas por estado</h6>
                {Object.entries(reporte.porEstado || {}).map(([estado, cantidad]) => {
                  const color = Object.values(ESTADOS).find((e) => e.texto === estado)?.color || '#999';
                  const ancho = reporte.totalMatriculas ? (cantidad * 100) / reporte.totalMatriculas : 0;
                  return (
                    <div key={estado} className="mb-2">
                      <div className="d-flex justify-content-between small"><span>{estado}</span><strong>{cantidad}</strong></div>
                      <div className="progress" style={{ height: '8px' }} role="progressbar" aria-label={estado} aria-valuenow={cantidad} aria-valuemin={0} aria-valuemax={reporte.totalMatriculas}>
                        <div className="progress-bar" style={{ width: `${ancho}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="col-12 col-lg-6">
              <div className="card border-0 shadow-sm p-3 h-100">
                <h6 className="fw-bold mb-3">Ingresos netos por método de pago</h6>
                <table className="table table-sm small mb-0">
                  <tbody>
                    {Object.entries(reporte.porMetodoPago || {}).map(([metodo, monto]) => (
                      <tr key={metodo}><td>{metodo}</td><td className="text-end fw-semibold">{formatoCLP(monto)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card border-0 shadow-sm p-3 mb-4 table-responsive">
            <h6 className="fw-bold mb-3">Rendimiento y ventas por curso</h6>
            <table className="table table-hover table-sm small align-middle">
              <thead>
                <tr><th>Curso</th><th>Ventas</th><th>Anuladas</th><th>Ingresos netos</th><th>Aprobados</th><th>Reprobados</th><th>Aprobación</th><th>Deserción</th><th>Promedio</th><th>Asistencia</th></tr>
              </thead>
              <tbody>
                {(reporte.porCurso || []).map((c) => (
                  <tr key={c.idCurso}>
                    <td className="fw-semibold">{nombreCurso(c.idCurso)}</td>
                    <td>{c.totalMatriculas}</td>
                    <td>{c.matriculasAnuladas}</td>
                    <td>{formatoCLP(c.ingresosNetos)}</td>
                    <td>{c.aprobados}</td>
                    <td>{c.reprobados}</td>
                    <td>{pct(c.tasaAprobacion)}</td>
                    <td>{pct(c.tasaDesercion)}</td>
                    <td>{c.promedioNotas ?? '—'}</td>
                    <td>{pct(c.porcentajeAsistencia)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card border-0 shadow-sm p-3 table-responsive">
            <h6 className="fw-bold mb-3">Detalle de ventas ({(reporte.ventas || []).length})</h6>
            <table className="table table-sm small align-middle">
              <thead>
                <tr><th>#</th><th>Fecha</th><th>Curso</th><th>Estudiante</th><th>Método</th><th>Pagado</th><th>Devuelto</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {(reporte.ventas || []).map((v) => (
                  <tr key={v.idInscripcion}>
                    <td>{v.idInscripcion}</td>
                    <td>{v.fecha ? new Date(v.fecha).toLocaleDateString('es-CL') : '—'}</td>
                    <td>{nombreCurso(v.idCurso)}</td>
                    <td>{usuarios[v.idEstudiante] || `#${v.idEstudiante}`}</td>
                    <td>{v.metodoPago || '—'}</td>
                    <td>{formatoCLP(v.montoPagado)}</td>
                    <td>{Number(v.montoReembolsado) > 0 ? formatoCLP(v.montoReembolsado) : '—'}</td>
                    <td>{v.estado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
