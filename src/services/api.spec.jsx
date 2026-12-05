import {
  GATEWAY,
  ep,
  confirmarPago,
  asignarCursoDocente,
  quitarCursoDocente,
  aprobarRecuperacion,
  crearUsuarioAdmin,
  actualizarUsuario,
  eliminarUsuario,
  fetchCursosBackend,
  anularMatricula,
  solicitarRecuperacion,
  eliminarMatricula,
  crearInscripcionBackend,
  actualizarNotas,
  obtenerReporte,
  mapCursoFromBackend
} from './api';
import { instalarFetch, llamadas } from '../testing/fetchMock';

describe('services/api - comunicación REST a través del API Gateway', () => {
  beforeEach(() => localStorage.setItem('educapro_token', 'token-de-prueba'));
  afterEach(() => localStorage.clear());

  it('las URLs son códigos anónimos del gateway: nunca nombres de microservicios ni de operaciones', () => {
    expect(GATEWAY).toBe('http://localhost:8080/api/v1');
    expect(ep('C044')).toBe(`${GATEWAY}/C044`);
    expect(ep('C033', 2, 5)).toBe(`${GATEWAY}/C033/2/5`);
  });

  it('ninguna petición real revela el microservicio ni la operación', async () => {
    instalarFetch([
      ['POST', '/C044', { idInscripcion: 1 }, 201],
      ['POST', '/C062', { idInscripcion: 1, montoReembolsado: 0 }, 201],
      ['PUT', '/C052/3', { idPago: 3, estado: 'PAGADO' }]
    ]);
    await crearInscripcionBackend({ idEstudiante: 1, idCurso: 1, metodoPago: 'Efectivo' });
    await anularMatricula(1, 'x');
    await confirmarPago(3);
    window.fetch.calls.allArgs().forEach(([url]) => {
      expect(url).toMatch(/^http:\/\/localhost:8080\/api\/v1\/C\d{3}(\/|$)/);
      expect(url).not.toMatch(/:808[1-9]|:809\d/);
      expect(url).not.toMatch(/usuario|curso|inscripcion|matricula|pago|comprar|anular|devolucion|calificacion|certificado/i);
    });
  });

  it('POST crea un usuario y envía el token JWT', async () => {
    instalarFetch([['POST', '/C013', { idUsuario: 9 }, 201]]);
    await crearUsuarioAdmin({ nombre: 'Ana' });
    const [url, opts] = window.fetch.calls.mostRecent().args;
    expect(url).toBe(`${GATEWAY}/C013`);
    expect(opts.method).toBe('POST');
    expect(opts.headers.Authorization).toBe('Bearer token-de-prueba');
  });

  it('PUT y DELETE usan el id en la ruta', async () => {
    instalarFetch([
      ['PUT', '/C014/4', { idUsuario: 4 }],
      ['DELETE', '/C015/4', null, 204]
    ]);
    await actualizarUsuario(4, { nombre: 'Luis' });
    expect(await eliminarUsuario(4)).toBeNull();
    expect(llamadas('PUT')[0].body).toEqual({ nombre: 'Luis' });
    expect(llamadas('DELETE')[0].url).toBe(`${GATEWAY}/C015/4`);
  });

  it('propaga el mensaje de error que envía el backend', async () => {
    instalarFetch([['POST', '/C044', { mensaje: 'El curso Electrónica Básica no tiene cupos disponibles' }, 409]]);
    await expectAsync(crearInscripcionBackend({ idEstudiante: 1, idCurso: 4, metodoPago: 'Débito' }))
      .toBeRejectedWithError('El curso Electrónica Básica no tiene cupos disponibles');
  });

  it('la venta envía el método de pago pero no el monto (lo fija el backend)', async () => {
    instalarFetch([['POST', '/C044', { idInscripcion: 1, montoPagado: 250000 }, 201]]);
    await crearInscripcionBackend({ idEstudiante: 1, idCurso: 1, metodoPago: 'Crédito' });
    expect(llamadas('POST')[0].body).toEqual({ idEstudiante: 1, idCurso: 1, metodoPago: 'Crédito' });
  });

  it('anular matrícula crea una devolución (POST C062) con la matrícula y el motivo', async () => {
    instalarFetch([['POST', '/C062', { idInscripcion: 5, montoReembolsado: 250000 }, 201]]);
    const r = await anularMatricula(5, 'Cambio de trabajo');
    expect(r.montoReembolsado).toBe(250000);
    expect(llamadas('POST')[0].body).toEqual({ idInscripcion: 5, motivo: 'Cambio de trabajo' });
  });

  it('asignar y quitar curso a un docente usan PUT y DELETE con ambos ids', async () => {
    instalarFetch([
      ['PUT', '/C033/2/5', { idCurso: 5, idDocente: 2 }],
      ['DELETE', '/C034/2/5', null, 204]
    ]);
    await asignarCursoDocente(2, 5);
    await quitarCursoDocente(2, 5);
    expect(llamadas('PUT').length).toBe(1);
    expect(llamadas('DELETE').length).toBe(1);
  });

  it('aprobar recuperación hace PUT C103 con la observación', async () => {
    instalarFetch([['PUT', '/C103/4', { idRecuperacion: 4, estado: 'APROBADA' }]]);
    const r = await aprobarRecuperacion(4, 'Rinde examen');
    expect(r.estado).toBe('APROBADA');
    expect(llamadas('PUT')[0].body).toEqual({ observacion: 'Rinde examen' });
  });

  it('eliminar matrícula y actualizar notas usan DELETE y PUT', async () => {
    instalarFetch([
      ['DELETE', '/C046/3', null, 204],
      ['PUT', '/C073/8', { idCalificacion: 8, promedioFinal: 5.0 }]
    ]);
    await eliminarMatricula(3);
    const r = await actualizarNotas(8, { nota1: 5, nota2: 5, nota3: 5 });
    expect(r.promedioFinal).toBe(5.0);
  });

  it('el reporte envía el rango de fechas como parámetros', async () => {
    instalarFetch([['GET', /\/C110\?desde=2026-11-01&hasta=2026-11-30$/, { totalMatriculas: 3 }]]);
    const r = await obtenerReporte({ desde: '2026-11-01', hasta: '2026-11-30' });
    expect(r.totalMatriculas).toBe(3);
  });

  it('fetchCursosBackend une cada curso con el nombre de su docente', async () => {
    instalarFetch([
      ['GET', '/C020', [{ idCurso: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación', area: 'Tecnología', duracionHoras: 40, precio: 250000, cupoMaximo: 25, idDocente: 2, idEstado: 1 }]],
      ['GET', '/C030', [{ idUsuario: 2, nombre: 'Juan', apellido: 'López' }]]
    ]);
    const [curso] = await fetchCursosBackend();
    expect(curso.profesor).toBe('Juan López');
    expect(curso.duracion).toBe(40);
    expect(curso.activo).toBe(true);
  });

  it('mapCursoFromBackend mantiene compatibilidad con descripciones antiguas', () => {
    const c = mapCursoFromBackend({ idCurso: 7, codigo: 'CRS007', nombre: 'X', descripcion: 'Diseño | 35 horas | Prof. María', precio: 1, cupoMaximo: 5, idEstado: 0 });
    expect(c.area).toBe('Diseño');
    expect(c.duracion).toBe(35);
    expect(c.profesor).toBe('María');
    expect(c.activo).toBe(false);
  });

  it('solicitar recuperación hace POST C102 con la matrícula y el motivo', async () => {
    instalarFetch([['POST', '/C102', { idRecuperacion: 1, idInscripcion: 7, estado: 'PENDIENTE' }, 201]]);
    const r = await solicitarRecuperacion(7, 'Estuve enfermo');
    expect(r.estado).toBe('PENDIENTE');
    expect(llamadas('POST')[0].body).toEqual({ idInscripcion: 7, motivo: 'Estuve enfermo' });
  });
});
