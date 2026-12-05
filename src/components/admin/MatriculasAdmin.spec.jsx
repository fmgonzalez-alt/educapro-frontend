import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MatriculasAdmin } from './MatriculasAdmin';
import { instalarFetch, llamadas } from '../../testing/fetchMock';

const MATRICULAS = [
  { idInscripcion: 1, idEstudiante: 7, idCurso: 1, montoPagado: 250000, metodoPago: 'Débito', idEstado: 1, montoReembolsado: 0 },
  { idInscripcion: 2, idEstudiante: 7, idCurso: 1, montoPagado: 250000, metodoPago: 'Crédito', idEstado: 6, montoReembolsado: 250000, motivoAnulacion: 'x' }
];

const backend = (extra = []) =>
  instalarFetch([
    ...extra,
    ['GET', '/C040', MATRICULAS],
    ['GET', '/C020', [{ idCurso: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación', precio: 250000, cupoMaximo: 25, idEstado: 1 }]],
    ['GET', '/C030', []],
    ['GET', '/C016/ESTUDIANTE', [{ idUsuario: 7, nombre: 'Estudiante', apellido: 'Demo', rut: '19011022-2', idEstado: 1 }]],
    ['POST', '/C044', { idInscripcion: 3, montoPagado: 250000 }, 201],
    ['PUT', '/C045/1', { idInscripcion: 1, idEstado: 2 }],
    ['POST', '/C062', { idDevolucion: 1, idInscripcion: 1, montoReembolsado: 250000, porcentaje: 100 }, 201],
    ['GET', '/C050', [{ idPago: 4, idInscripcion: 1, estado: 'PAGADO' }]],
    ['GET', '/C100', []],
    ['DELETE', '/C046/1', null, 204]
  ]);

describe('MatriculasAdmin (ventas, anulaciones y devoluciones)', () => {
  beforeEach(() => localStorage.setItem('educapro_user', JSON.stringify({ rol: 'ADMIN' })));
  afterEach(() => localStorage.clear());

  it('muestra las matrículas con su devolución y estado', async () => {
    backend();
    render(<MatriculasAdmin />);
    expect(await screen.findByText('Matrículas (2)')).toBeInTheDocument();
    expect(screen.getAllByText('Estudiante Demo').length).toBeGreaterThan(0);
    expect(screen.getByText('Anulado', { selector: 'span' })).toBeInTheDocument();
  });

  it('registra una venta con POST', async () => {
    const user = userEvent.setup();
    backend();
    render(<MatriculasAdmin />);
    await screen.findByText('Matrículas (2)');

    await user.selectOptions(screen.getByLabelText(/^estudiante/i), '7');
    await user.selectOptions(screen.getByLabelText(/^curso/i), '1');
    await user.selectOptions(screen.getByLabelText(/método de pago/i), 'Efectivo');
    await user.click(screen.getByRole('button', { name: /registrar venta/i }));

    await waitFor(() => expect(llamadas('POST').length).toBe(1));
    expect(llamadas('POST')[0].body).toEqual({ idEstudiante: 7, idCurso: 1, metodoPago: 'Efectivo' });
    expect(await screen.findByText(/venta registrada: matrícula #3/i)).toBeInTheDocument();
  });

  it('muestra el error del backend si el curso no tiene cupos', async () => {
    const user = userEvent.setup();
    backend([['POST', '/C044', { mensaje: 'El curso Fundamentos de Programación no tiene cupos disponibles' }, 409]]);
    render(<MatriculasAdmin />);
    await screen.findByText('Matrículas (2)');
    await user.selectOptions(screen.getByLabelText(/^estudiante/i), '7');
    await user.selectOptions(screen.getByLabelText(/^curso/i), '1');
    await user.click(screen.getByRole('button', { name: /registrar venta/i }));
    expect(await screen.findByText(/no tiene cupos disponibles/i)).toBeInTheDocument();
  });

  it('no permite vender sin elegir estudiante y curso', async () => {
    const user = userEvent.setup();
    backend();
    render(<MatriculasAdmin />);
    await screen.findByText('Matrículas (2)');
    await user.click(screen.getByRole('button', { name: /registrar venta/i }));
    expect(screen.getByText('Selecciona el estudiante y el curso.')).toBeInTheDocument();
    expect(llamadas('POST').length).toBe(0);
  });

  it('cambia el estado con PUT', async () => {
    const user = userEvent.setup();
    backend();
    render(<MatriculasAdmin />);
    await screen.findByText('Matrículas (2)');
    await user.selectOptions(screen.getByLabelText('Estado de la matrícula 1'), '2');
    await waitFor(() => expect(llamadas('PUT')[0].body).toEqual({ idEstado: 2 }));
  });

  it('anula con devolución exigiendo un motivo', async () => {
    const user = userEvent.setup();
    backend();
    render(<MatriculasAdmin />);
    await screen.findByText('Matrículas (2)');
    await user.click(screen.getByRole('button', { name: 'Anular' }));
    expect(screen.getByText('100%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirmar anulación/i }));
    expect(screen.getByText(/debes indicar el motivo/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/motivo/i), 'Cambio de horario');
    await user.click(screen.getByRole('button', { name: /confirmar anulación/i }));
    await waitFor(() => expect(llamadas('POST')[0].url).toMatch(/\/C062$/));
    expect(llamadas('POST')[0].body).toEqual({ idInscripcion: 1, motivo: 'Cambio de horario' });
    expect(await screen.findByText(/devolución: \$250\.000/i)).toBeInTheDocument();
  });

  it('muestra el pago en efectivo pendiente y lo confirma con PUT', async () => {
    const user = userEvent.setup();
    backend([
      ['GET', '/C050', [{ idPago: 4, idInscripcion: 1, estado: 'PENDIENTE' }]],
      ['PUT', '/C052/4', { idPago: 4, estado: 'PAGADO' }]
    ]);
    render(<MatriculasAdmin />);
    expect(await screen.findByText('Pendiente (sucursal)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirmar pago' }));
    await waitFor(() => expect(llamadas('PUT')[0].url).toMatch(/\/C052\/4$/));
    expect(await screen.findByText(/pago de la matrícula #1 confirmado/i)).toBeInTheDocument();
  });

  it('si el efectivo no se pagó, la anulación no devuelve dinero', async () => {
    const user = userEvent.setup();
    backend([['GET', '/C050', [{ idPago: 4, idInscripcion: 1, estado: 'PENDIENTE' }]]]);
    render(<MatriculasAdmin />);
    await screen.findByText('Matrículas (2)');
    await user.click(screen.getByRole('button', { name: 'Anular' }));
    expect(screen.getByText(/0% \(pago en efectivo no realizado\)/)).toBeInTheDocument();
  });

  it('muestra las solicitudes de recuperación y las aprueba (PUT)', async () => {
    const user = userEvent.setup();
    instalarFetch([
      ['GET', '/C050', []],
      ['GET', '/C100', [{ idRecuperacion: 3, idInscripcion: 9, motivo: 'Enfermedad', estado: 'PENDIENTE' }]],
      ['PUT', '/C103/3', { idRecuperacion: 3, estado: 'APROBADA' }],
      ['GET', '/C040', [{ idInscripcion: 9, idEstudiante: 7, idCurso: 1, montoPagado: 250000, metodoPago: 'Débito', idEstado: 4, recuperacionSolicitada: true, motivoRecuperacion: 'Enfermedad' }]],
      ['GET', '/C020', [{ idCurso: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación', precio: 250000, cupoMaximo: 25, idEstado: 1 }]],
      ['GET', '/C030', []],
      ['GET', '/C016/ESTUDIANTE', [{ idUsuario: 7, nombre: 'Estudiante', apellido: 'Demo', rut: '19011022-2', idEstado: 1 }]],
      ['PUT', '/C104/3', { idRecuperacion: 3, estado: 'RECHAZADA' }]
    ]);
    render(<MatriculasAdmin />);
    expect(await screen.findByText('Pide recuperación')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Aprobar recuperación' }));
    await waitFor(() => expect(llamadas('PUT')[0].url).toMatch(/\/C103\/3$/));
    expect(await screen.findByText(/recuperación aprobada/i)).toBeInTheDocument();
  });

  it('rechaza una recuperación pidiendo el motivo', async () => {
    const user = userEvent.setup();
    spyOn(window, 'prompt').and.returnValue('Inasistencia');
    instalarFetch([
      ['GET', '/C050', []],
      ['GET', '/C100', [{ idRecuperacion: 3, idInscripcion: 9, motivo: 'Enfermedad', estado: 'PENDIENTE' }]],
      ['PUT', '/C104/3', { idRecuperacion: 3, estado: 'RECHAZADA' }],
      ['GET', '/C040', [{ idInscripcion: 9, idEstudiante: 7, idCurso: 1, montoPagado: 250000, metodoPago: 'Débito', idEstado: 4 }]],
      ['GET', '/C020', []],
      ['GET', '/C030', []],
      ['GET', '/C016/ESTUDIANTE', []]
    ]);
    render(<MatriculasAdmin />);
    await user.click(await screen.findByRole('button', { name: 'Rechazar' }));
    await waitFor(() => expect(llamadas('PUT')[0].body).toEqual({ observacion: 'Inasistencia' }));
  });
});
