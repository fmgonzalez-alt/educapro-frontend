import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsuariosAdmin } from './UsuariosAdmin';
import { instalarFetch, llamadas } from '../../testing/fetchMock';

const USUARIOS = [
  { idUsuario: 1, rut: '11111111-1', nombre: 'Administrador', apellido: 'EducaPro', email: 'admin@educapro.cl', rol: 'ADMIN', idEstado: 1 },
  { idUsuario: 7, rut: '19011022-2', nombre: 'Estudiante', apellido: 'Demo', email: 'estudiante@gmail.com', rol: 'ESTUDIANTE', idEstado: 1 }
];

describe('UsuariosAdmin (CRUD de usuarios del sistema)', () => {
  beforeEach(() =>
    instalarFetch([
      ['GET', '/C010', USUARIOS],
      ['POST', '/C013', (url, opts) => ({ ...JSON.parse(opts.body), idUsuario: 8 }), 201],
      ['PUT', '/C014/7', (url, opts) => ({ ...USUARIOS[1], ...JSON.parse(opts.body) })],
      ['DELETE', '/C015/7', null, 204]
    ]));

  it('lista los usuarios con su rol y permite filtrar por rol', async () => {
    const user = userEvent.setup();
    render(<UsuariosAdmin />);
    expect(await screen.findByText('admin@educapro.cl')).toBeInTheDocument();
    expect(screen.getByText('Usuarios del sistema (2)')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filtrar por rol'), 'ESTUDIANTE');
    expect(screen.getByText('Usuarios del sistema (1)')).toBeInTheDocument();
    expect(screen.queryByText('admin@educapro.cl')).not.toBeInTheDocument();
  });

  it('valida el RUT, el correo y la contraseña antes de crear', async () => {
    const user = userEvent.setup();
    render(<UsuariosAdmin />);
    await screen.findByText('admin@educapro.cl');

    await user.type(screen.getByLabelText(/^rut/i), '12345678-4');
    await user.type(screen.getByLabelText(/^correo/i), 'malo');
    await user.type(screen.getByLabelText(/^contraseña/i), '123');
    await user.click(screen.getByRole('button', { name: /crear usuario \(post\)/i }));

    expect(screen.getByText(/rut inválido/i)).toBeInTheDocument();
    expect(screen.getByText('Correo inválido.')).toBeInTheDocument();
    expect(screen.getByText(/al menos 6 caracteres/i)).toBeInTheDocument();
    expect(llamadas('POST').length).toBe(0);
  });

  it('crea un docente con POST /cuentas/admin', async () => {
    const user = userEvent.setup();
    render(<UsuariosAdmin />);
    await screen.findByText('admin@educapro.cl');

    await user.type(screen.getByLabelText(/^rut/i), '12.345.678-5');
    await user.type(screen.getByLabelText(/^nombre/i), 'Juan');
    await user.type(screen.getByLabelText(/^apellido/i), 'López');
    await user.type(screen.getByLabelText(/^correo/i), 'Juan.Lopez@educapro.cl');
    await user.type(screen.getByLabelText(/^contraseña/i), 'Docente2026');
    await user.selectOptions(screen.getByLabelText(/^rol/i), 'DOCENTE');
    await user.click(screen.getByRole('button', { name: /crear usuario \(post\)/i }));

    await waitFor(() => expect(llamadas('POST').length).toBe(1));
    expect(llamadas('POST')[0].body).toEqual(jasmine.objectContaining({
      rut: '12345678-5', email: 'juan.lopez@educapro.cl', rol: 'DOCENTE', password: 'Docente2026'
    }));
  });

  it('edita con PUT sin enviar contraseña si no se cambió', async () => {
    const user = userEvent.setup();
    render(<UsuariosAdmin />);
    await screen.findByText('estudiante@gmail.com');
    await user.click(screen.getAllByRole('button', { name: 'Editar' })[1]);

    const apellido = screen.getByLabelText(/^apellido/i);
    await user.clear(apellido);
    await user.type(apellido, 'Actualizado');
    await user.click(screen.getByRole('button', { name: /actualizar \(put\)/i }));

    await waitFor(() => expect(llamadas('PUT').length).toBe(1));
    expect(llamadas('PUT')[0].body.apellido).toBe('Actualizado');
    expect(llamadas('PUT')[0].body.password).toBeUndefined();
  });

  it('elimina con DELETE tras confirmar', async () => {
    const user = userEvent.setup();
    spyOn(window, 'confirm').and.returnValue(true);
    render(<UsuariosAdmin />);
    await screen.findByText('estudiante@gmail.com');
    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[1]);
    await waitFor(() => expect(llamadas('DELETE')[0].url).toMatch(/\/C015\/7$/));
  });
});
