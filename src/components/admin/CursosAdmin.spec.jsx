import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CursosAdmin } from './CursosAdmin';
import { instalarFetch, llamadas } from '../../testing/fetchMock';

const CURSOS = [
  { idCurso: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación', area: 'Tecnología', duracionHoras: 40, precio: 250000, cupoMaximo: 25, idDocente: 2, idEstado: 1 }
];
const DOCENTES = [{ idUsuario: 2, nombre: 'Juan', apellido: 'López' }];

const simularBackend = () =>
  instalarFetch([
    ['GET', '/C020', CURSOS],
    ['GET', '/C030', DOCENTES],
    ['POST', '/C022', (url, opts) => ({ ...JSON.parse(opts.body), idCurso: 2 }), 201],
    ['PUT', '/C023/1', (url, opts) => ({ ...JSON.parse(opts.body), idCurso: 1 })],
    ['DELETE', '/C024/1', null, 204]
  ]);

describe('CursosAdmin (mantenedor de cursos)', () => {
  beforeEach(() => simularBackend());

  it('lista los cursos obtenidos con GET y el nombre del docente', async () => {
    render(<CursosAdmin />);
    expect(await screen.findByText('Fundamentos de Programación')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Juan López' })).toBeInTheDocument();
    expect(screen.getByText('Cursos registrados (1)')).toBeInTheDocument();
  });

  it('muestra errores de validación y no envía el formulario vacío', async () => {
    const user = userEvent.setup();
    render(<CursosAdmin />);
    await screen.findByText('Fundamentos de Programación');
    await user.click(screen.getByRole('button', { name: /guardar curso \(post\)/i }));
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Selecciona el profesor asignado.')).toBeInTheDocument();
    expect(screen.getByText('El precio debe ser mayor a 0.')).toBeInTheDocument();
    expect(llamadas('POST').length).toBe(0);
  });

  it('crea un curso con POST enviando área, horas y docente', async () => {
    const user = userEvent.setup();
    render(<CursosAdmin />);
    await screen.findByText('Fundamentos de Programación');

    await user.type(screen.getByLabelText(/nombre del curso/i), 'Marketing Digital');
    await user.selectOptions(screen.getByLabelText(/^área/i), 'Marketing');
    await user.selectOptions(screen.getByLabelText(/profesor asignado/i), '2');
    await user.type(screen.getByLabelText(/horas/i), '30');
    await user.type(screen.getByLabelText(/capacidad/i), '25');
    await user.type(screen.getByLabelText(/precio/i), '200000');
    await user.click(screen.getByRole('button', { name: /guardar curso \(post\)/i }));

    await waitFor(() => expect(llamadas('POST').length).toBe(1));
    expect(llamadas('POST')[0].body).toEqual(jasmine.objectContaining({
      codigo: 'CRS002', nombre: 'Marketing Digital', area: 'Marketing', duracionHoras: 30, cupoMaximo: 25, precio: 200000, idDocente: 2, idEstado: 1
    }));
    expect(await screen.findByText(/CRS002 creado \(POST\)/)).toBeInTheDocument();
  });

  it('edita un curso con PUT', async () => {
    const user = userEvent.setup();
    render(<CursosAdmin />);
    await screen.findByText('Fundamentos de Programación');
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    expect(screen.getByText('Editando CRS001')).toBeInTheDocument();

    const precio = screen.getByLabelText(/precio/i);
    await user.clear(precio);
    await user.type(precio, '260000');
    await user.click(screen.getByRole('button', { name: /actualizar \(put\)/i }));

    await waitFor(() => expect(llamadas('PUT').length).toBe(1));
    expect(llamadas('PUT')[0].body.precio).toBe(260000);
  });

  it('elimina un curso con DELETE solo si se confirma', async () => {
    const user = userEvent.setup();
    const confirmar = spyOn(window, 'confirm').and.returnValues(false, true);
    render(<CursosAdmin />);
    await screen.findByText('Fundamentos de Programación');

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(llamadas('DELETE').length).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(llamadas('DELETE').length).toBe(1));
    expect(confirmar).toHaveBeenCalledTimes(2);
  });
});
