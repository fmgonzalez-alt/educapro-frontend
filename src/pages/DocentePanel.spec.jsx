import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocentePanel } from './DocentePanel';
import { instalarFetch, llamadas } from '../testing/fetchMock';

const CURSOS = [
  { idCurso: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación', precio: 250000, cupoMaximo: 25, idDocente: 2, idEstado: 1 },
  { idCurso: 2, codigo: 'CRS002', nombre: 'Diseño Gráfico Digital', precio: 220000, cupoMaximo: 20, idDocente: 3, idEstado: 1 }
];

const backend = () =>
  instalarFetch([
    ['GET', '/C020', CURSOS],
    ['GET', '/C030', [{ idUsuario: 2, nombre: 'Juan', apellido: 'López' }]],
    ['GET', '/C016/ESTUDIANTE', [{ idUsuario: 7, nombre: 'Estudiante', apellido: 'Demo' }]],
    ['GET', '/C042/1', [{ idInscripcion: 10, idEstudiante: 7, idCurso: 1, idEstado: 1 }]],
    ['GET', '/C070', []],
    ['GET', '/C080', []],
    ['GET', '/C090', []],
    ['POST', '/C072', { idCalificacion: 1 }, 201],
    ['POST', '/C082', { idAsistencia: 1 }, 201]
  ]);

describe('DocentePanel', () => {
  beforeEach(() => localStorage.setItem('educapro_user', JSON.stringify({ rol: 'DOCENTE', idUsuario: 2 })));
  afterEach(() => localStorage.clear());

  it('el docente solo ve sus propios cursos y se selecciona automáticamente', async () => {
    backend();
    render(<DocentePanel user={{ rol: 'DOCENTE', idUsuario: 2 }} />);
    expect(await screen.findByRole('option', { name: 'CRS001 - Fundamentos de Programación' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /CRS002/ })).not.toBeInTheDocument();
    expect(await screen.findByText('Estudiante Demo')).toBeInTheDocument();
  });

  it('el administrador ve todos los cursos', async () => {
    backend();
    render(<DocentePanel user={{ rol: 'ADMIN', idUsuario: 1 }} />);
    expect(await screen.findByRole('option', { name: /CRS002/ })).toBeInTheDocument();
  });

  it('registra notas con POST /notas y asistencia con POST /asistencias', async () => {
    const user = userEvent.setup();
    backend();
    render(<DocentePanel user={{ rol: 'DOCENTE', idUsuario: 2 }} />);
    await screen.findByText('Estudiante Demo');

    await user.type(screen.getByLabelText('Nota 1 de Estudiante Demo'), '6');
    await user.type(screen.getByLabelText('Nota 2 de Estudiante Demo'), '6');
    await user.type(screen.getByLabelText('Nota 3 de Estudiante Demo'), '6');
    await user.click(screen.getByRole('button', { name: /guardar notas \(post\)/i }));
    await waitFor(() => expect(llamadas('POST')[0].body).toEqual({ idInscripcion: 10, nota1: 6, nota2: 6, nota3: 6 }));

    await user.click(screen.getByRole('button', { name: 'Presente' }));
    await waitFor(() => expect(llamadas('POST')[1].body).toEqual(jasmine.objectContaining({ idInscripcion: 10, presente: true })));
    expect(await screen.findByText(/asistencia del .* registrada/i)).toBeInTheDocument();
  });

  it('avisa cuando el docente no tiene cursos asignados', async () => {
    backend();
    render(<DocentePanel user={{ rol: 'DOCENTE', idUsuario: 99 }} />);
    expect(await screen.findByText('No tienes cursos asignados.')).toBeInTheDocument();
  });
});
