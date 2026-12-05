import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { crearInscripcionBackend, fetchInscripcionesBackend } from '../services/api';

export const CheckoutPage = ({ cart, user, onRemove, onClear }) => {
  const navigate = useNavigate();
  const [metodoPago, setMetodoPago] = useState(user?.metodoPago || '');
  const [nombreAlumno, setNombreAlumno] = useState(user?.nombre || '');
  const [rutAlumno, setRutAlumno] = useState(user?.rut || '');
  const [procesando, setProcesando] = useState(false);
  const [yaPagados, setYaPagados] = useState([]);
  const [cuotas, setCuotas] = useState('');

  // Un curso que el estudiante ya tiene matriculado y pagado no se vuelve a cobrar: se quita del carrito y se avisa
  useEffect(() => {
    if (!user || cart.length === 0) return;
    fetchInscripcionesBackend()
      .then((mias) => {
        const vigentes = new Map((mias || []).filter((m) => m.idEstado !== 6).map((m) => [Number(m.idCurso), m]));
        const repetidos = cart.filter((c) => vigentes.has(Number(c.idNumerico)));
        if (repetidos.length === 0) return;
        setYaPagados(repetidos.map((c) => ({ nombre: c.nombre, matricula: vigentes.get(Number(c.idNumerico)) })));
        repetidos.forEach((c) => onRemove(c.id));
      })
      .catch(() => { /* si falla la consulta, el backend igual rechaza el cobro duplicado */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const avisoYaPagados = yaPagados.length > 0 && (
    <div className="alert alert-info" role="status">
      {yaPagados.map(({ nombre, matricula }) => (
        <div key={matricula.idInscripcion}>
          <strong>{nombre}</strong> ya está matriculado y pagado (matrícula #{matricula.idInscripcion}
          {matricula.montoPagado ? `, $${Number(matricula.montoPagado).toLocaleString('es-CL')}` : ''}
          {matricula.metodoPago ? ` con ${matricula.metodoPago}` : ''}). Se quitó del carrito para no cobrarlo dos veces.
        </div>
      ))}
    </div>
  );

  const total = cart.reduce((acc, curr) => acc + curr.precio, 0);

  const handleSubmitPago = async (e) => {
    e.preventDefault();

    if (!metodoPago) {
      alert('⚠️ DEBES SELECCIONAR UN MÉTODO DE PAGO OBLIGATORIAMENTE (Efectivo, Débito o Crédito).');
      return;
    }

    if (!nombreAlumno || !rutAlumno) {
      alert('Por favor, ingresa el nombre y RUT del alumno.');
      return;
    }

    if (metodoPago === 'Crédito' && !cuotas) {
      alert('Selecciona en cuántas cuotas quieres pagar con tu tarjeta de crédito.');
      return;
    }

    // Crédito guarda también el número de cuotas (ej: "Crédito 6 cuotas")
    const metodoRegistrado = metodoPago === 'Crédito' ? `Crédito ${cuotas} cuotas` : metodoPago;

    setProcesando(true);
    const ventas = [];
    try {
      for (const curso of cart) {
        // Venta: el backend toma el id del estudiante desde el token JWT, valida cupos y cobra el precio del curso
        ventas.push(await crearInscripcionBackend({
          idEstudiante: user?.idUsuario,
          idCurso: curso.idNumerico,
          metodoPago: metodoRegistrado
        }));
      }
    } catch (err) {
      // Si el backend rechaza la inscripción (ej: ya inscrito, sin cupos, sesión expirada) NO se emite comprobante
      const parciales = ventas.length ? ` (se alcanzaron a matricular ${ventas.length} curso(s))` : '';
      alert(`No se pudo completar la inscripción: ${err.message}${parciales}`);
      setProcesando(false);
      return;
    }
    setProcesando(false);
    const totalCobrado = ventas.reduce((acc, v) => acc + Number(v.montoPagado || 0), 0);

    const comprobante = {
      idOperacion: `OP-${Date.now().toString().slice(-6)}`,
      estudiante: nombreAlumno,
      rut: rutAlumno,
      correo: user?.email || 'estudiante@educapro.cl',
      sede: user?.sede || 'Sede Central / Online',
      metodoPago: metodoRegistrado,
      // Efectivo: la matrícula queda registrada y el pago se tramita en la sucursal
      estadoPago: metodoPago === 'Efectivo' ? 'pendiente' : 'pagado',
      cuotas: metodoPago === 'Crédito' ? Number(cuotas) : null,
      cursos: cart.map((c, i) => ({
        id: c.id,
        codigo: c.codigo || c.id,
        nombre: c.nombre,
        profesor: c.profesor || 'Docente Asignado',
        precio: Number(ventas[i]?.montoPagado ?? c.precio),
        idInscripcion: ventas[i]?.idInscripcion
      })),
      total: totalCobrado || total
    };
    if (comprobante.cuotas) comprobante.valorCuota = Math.ceil(comprobante.total / comprobante.cuotas);

    onClear();
    navigate('/pago-exitoso', { state: { comprobante } });
  };

  if (cart.length === 0) {
    return (
      <div className="container my-5 text-center">
        {avisoYaPagados}
        <div className="card shadow-sm p-5 max-w-lg mx-auto">
          <h4>No tienes cursos seleccionados para pago.</h4>
          <p className="text-muted">Agrega cursos al carrito desde el Inicio, o en Categorías presiona "Matricular" para pagar con tarjeta.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container my-5">
      <h2 className="fw-bold mb-4">💳 Pago Institucional y Matrícula</h2>
      {avisoYaPagados}

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <div className="card shadow-sm border-0 p-3 mb-3">
            <h5 className="fw-bold mb-3">Cursos Seleccionados</h5>
            {cart.map((item) => (
              <div key={item.id} className="d-flex justify-content-between align-items-center border-bottom py-2">
                <div>
                  <h6 className="fw-bold mb-0">{item.nombre}</h6>
                  <small className="text-muted">Código: {item.id} | Profesor: {item.profesor}</small>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <span className="fw-bold text-success">${item.precio.toLocaleString('es-CL')} CLP</span>
                  <button className="btn btn-outline-danger btn-sm" onClick={() => onRemove(item.id)}>
                    Quitar
                  </button>
                </div>
              </div>
            ))}
            <div className="d-flex justify-content-between align-items-center pt-3 fw-bold fs-5">
              <span>Total a Pagar:</span>
              <span className="text-success">${total.toLocaleString('es-CL')} CLP</span>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="card shadow-sm border-0 p-4">
            <h5 className="fw-bold mb-3">Datos del Estudiante y Selección de Pago</h5>
            <form onSubmit={handleSubmitPago}>
              <div className="mb-3">
                <label className="form-label fw-semibold">Nombre Completo del Estudiante *</label>
                <input
                  type="text"
                  className="form-control"
                  value={nombreAlumno}
                  onChange={(e) => setNombreAlumno(e.target.value)}
                  placeholder="Ej: Juan Pérez"
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">RUT del Estudiante *</label>
                <input
                  type="text"
                  className="form-control"
                  value={rutAlumno}
                  onChange={(e) => setRutAlumno(e.target.value)}
                  placeholder="Ej: 12.345.678-9"
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold text-danger">Método de Pago Obligatorio *</label>
                <div className="d-flex flex-column gap-2">
                  <div className="form-check p-2 border rounded">
                    <input
                      className="form-check-input ms-1"
                      type="radio"
                      name="metodoPago"
                      id="pagoEfectivo"
                      value="Efectivo"
                      checked={metodoPago === 'Efectivo'}
                      onChange={(e) => setMetodoPago(e.target.value)}
                    />
                    <label className="form-check-label ms-2 fw-semibold" htmlFor="pagoEfectivo">
                      💵 Efectivo (Pago Presencial en Caja Institucional)
                    </label>
                  </div>

                  <div className="form-check p-2 border rounded">
                    <input
                      className="form-check-input ms-1"
                      type="radio"
                      name="metodoPago"
                      id="pagoDebito"
                      value="Débito"
                      checked={metodoPago === 'Débito'}
                      onChange={(e) => setMetodoPago(e.target.value)}
                    />
                    <label className="form-check-label ms-2 fw-semibold" htmlFor="pagoDebito">
                      💳 Débito (Redcompra / Webpay)
                    </label>
                  </div>

                  <div className="form-check p-2 border rounded">
                    <input
                      className="form-check-input ms-1"
                      type="radio"
                      name="metodoPago"
                      id="pagoCredito"
                      value="Crédito"
                      checked={metodoPago === 'Crédito'}
                      onChange={(e) => setMetodoPago(e.target.value)}
                    />
                    <label className="form-check-label ms-2 fw-semibold" htmlFor="pagoCredito">
                      💳 Crédito (Hasta 12 cuotas sin interés)
                    </label>
                  </div>
                </div>

                {metodoPago === 'Crédito' && (
                  <div className="mt-3">
                    <label htmlFor="cuotas" className="form-label fw-semibold">Número de cuotas *</label>
                    <select id="cuotas" className="form-select" value={cuotas} onChange={(e) => setCuotas(e.target.value)}>
                      <option value="">-- ¿En cuántas cuotas? --</option>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'cuota' : 'cuotas'} de ${Math.ceil(total / n).toLocaleString('es-CL')} sin interés
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {metodoPago === 'Efectivo' && (
                  <div className="alert alert-warning mt-3 mb-0 small">
                    🏫 Tu matrícula quedará registrada. <strong>Acércate a nuestra sucursal para tramitar el pago.</strong>
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-success w-100 fw-bold py-2 fs-5" disabled={procesando}>
                {procesando ? 'Registrando Matrícula...' : 'Confirmar y Pagar Matrícula'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};