import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocentesAdmin } from './DocentesAdmin';
import { instalarFetch, llamadas } from '../../testing/fetchMock';

const CARGA = {
  maxCursos: 4,
  maxHoras: 160,
  docentes: [
    { idDocente: 2, nombre: 'Juan López', cursos: [{ idCurso: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación' }], totalCursos: 1, totalHoras: 40, disponible: true }
  ],
  cursosSinDocente: [{ idCurso: 6, codigo: 'CRS006', nombre: 'Excel Avanzado' }]
};

describe('DocentesAdmin (carga académica y asignación de profesores)', () => {
  beforeEach(() => localStorage.setItem('educapro_user', JSON.stringify({ rol: 'ADMIN' })));
  afterEach(() => localStorage.clear());

  it('muestra la carga de cada docente y los cursos sin profesor', async () => {
    instalarFetch([['GET', '/C031', CARGA]]);
    render(<DocentesAdmin />);
    expect(await screen.findByText('Juan López')).toBeInTheDocument();
    expect(screen.getByText('40 h · 1/4')).toBeInTheDocument();
    expect(screen.getByText(/cursos activos sin docente/i)).toBeInTheDocument();
  });

  it('asigna un curso con PUT usando el docente y el curso', async () => {
    const user = userEvent.setup();
    instalarFetch([
      ['GET', '/C031', CARGA],
      ['PUT', '/C033/2/6', { idCurso: 6, nombre: 'Excel Avanzado', idDocente: 2 }]
    ]);
    render(<DocentesAdmin />);
    await user.selectOptions(await screen.findByLabelText('Curso para Juan López'), '6');
    await user.click(screen.getByRole('button', { name: 'Asignar' }));
    await waitFor(() => expect(llamadas('PUT')[0].url).toMatch(/\/C033\/2\/6$/));
    expect(await screen.findByText(/excel avanzado asignado a juan lópez/i)).toBeInTheDocument();
  });

  it('pide elegir un curso antes de asignar', async () => {
    const user = userEvent.setup();
    instalarFetch([['GET', '/C031', CARGA]]);
    render(<DocentesAdmin />);
    await user.click(await screen.findByRole('button', { name: 'Asignar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/selecciona el curso/i);
    expect(llamadas('PUT').length).toBe(0);
  });

  it('muestra el error del backend si el docente supera su carga', async () => {
    const user = userEvent.setup();
    instalarFetch([
      ['GET', '/C031', CARGA],
      ['PUT', '/C033/2/6', { mensaje: 'El docente ya tiene 4 cursos activos (carga maxima)' }, 409]
    ]);
    render(<DocentesAdmin />);
    await user.selectOptions(await screen.findByLabelText('Curso para Juan López'), '6');
    await user.click(screen.getByRole('button', { name: 'Asignar' }));
    expect(await screen.findByText(/carga maxima/i)).toBeInTheDocument();
  });

  it('quita un curso con DELETE', async () => {
    const user = userEvent.setup();
    spyOn(window, 'confirm').and.returnValue(true);
    instalarFetch([
      ['GET', '/C031', CARGA],
      ['DELETE', '/C034/2/1', null, 204]
    ]);
    render(<DocentesAdmin />);
    await user.click(await screen.findByRole('button', { name: 'Quitar Fundamentos de Programación a Juan López' }));
    await waitFor(() => expect(llamadas('DELETE').length).toBe(1));
  });
});
