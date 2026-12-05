import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReportesAdmin } from './ReportesAdmin';
import { instalarFetch } from '../../testing/fetchMock';

const REPORTE = {
  totalMatriculas: 4, matriculasVigentes: 3, matriculasAnuladas: 1,
  ingresosBrutos: 940000, totalReembolsado: 220000, ingresosNetos: 720000,
  tasaAprobacion: 66.7, tasaDesercion: 25.0, promedioNotas: 5.2, porcentajeAsistencia: 90.0,
  porEstado: { Matriculado: 0, 'En curso': 0, Aprobado: 1, Reprobado: 1, Certificado: 1, Anulado: 1 },
  porMetodoPago: { 'Débito': 250000, 'Efectivo': 190000 },
  porCurso: [{ idCurso: 1, totalMatriculas: 2, matriculasAnuladas: 0, ingresosNetos: 500000, aprobados: 1, reprobados: 1, tasaAprobacion: 50, tasaDesercion: 0, promedioNotas: 4.5, porcentajeAsistencia: 85 }],
  ventas: [{ idInscripcion: 1, fecha: '2026-11-10T10:00:00', idEstudiante: 7, idCurso: 1, metodoPago: 'Débito', montoPagado: 250000, montoReembolsado: 0, estado: 'Aprobado' }]
};

describe('ReportesAdmin (reporte de ventas y rendimiento)', () => {
  beforeEach(() =>
    instalarFetch([
      ['GET', /\/C110(\?.*)?$/, REPORTE],
      ['GET', '/C020', [{ idCurso: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación', precio: 250000, cupoMaximo: 25 }]],
      ['GET', '/C030', []],
      ['GET', '/C010', [{ idUsuario: 7, nombre: 'Estudiante', apellido: 'Demo' }]]
    ]));

  it('muestra los indicadores de ventas, devoluciones, aprobación y deserción', async () => {
    render(<ReportesAdmin />);
    expect(await screen.findByText('$720.000')).toBeInTheDocument();
    expect(screen.getByText('$220.000')).toBeInTheDocument();
    expect(screen.getByText('66.7%')).toBeInTheDocument();
    expect(screen.getByText('25.0%')).toBeInTheDocument();
  });

  it('muestra el rendimiento por curso y el detalle de ventas con nombres', async () => {
    render(<ReportesAdmin />);
    expect(await screen.findAllByText('CRS001 - Fundamentos de Programación')).toHaveSize(2);
    expect(screen.getByText('Estudiante Demo')).toBeInTheDocument();
  });

  it('filtra por fechas enviando los parámetros al backend', async () => {
    const user = userEvent.setup();
    render(<ReportesAdmin />);
    await screen.findByText('$720.000');
    await user.type(screen.getByLabelText('Desde'), '2026-11-01');
    await user.type(screen.getByLabelText('Hasta'), '2026-11-30');
    await user.click(screen.getByRole('button', { name: 'Generar reporte' }));
    await waitFor(() =>
      expect(window.fetch.calls.allArgs().some(([url]) => /C110\?desde=2026-11-01&hasta=2026-11-30$/.test(url))).toBe(true));
  });

  it('rechaza un rango de fechas invertido sin llamar al backend', async () => {
    const user = userEvent.setup();
    render(<ReportesAdmin />);
    await screen.findByText('$720.000');
    const antes = window.fetch.calls.count();
    await user.type(screen.getByLabelText('Desde'), '2026-12-31');
    await user.type(screen.getByLabelText('Hasta'), '2026-01-01');
    await user.click(screen.getByRole('button', { name: 'Generar reporte' }));
    expect(screen.getByText(/no puede ser posterior/i)).toBeInTheDocument();
    expect(window.fetch.calls.count()).toBe(antes);
  });
});
