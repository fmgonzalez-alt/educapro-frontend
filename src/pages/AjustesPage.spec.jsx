import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AjustesPage } from './AjustesPage';
import { instalarFetch, llamadas } from '../testing/fetchMock';

const userMock = { idUsuario: 7, nombre: 'Juan Perez', email: 'juan@gmail.com', rut: '12345678-5', rol: 'ESTUDIANTE' };
const DATOS = { idUsuario: 7, nombre: 'Juan', apellido: 'Perez', email: 'juan@gmail.com', rut: '12345678-5', rol: 'ESTUDIANTE' };

describe('AjustesPage (perfil con GET y PUT reales)', () => {
  it('muestra acceso restringido y abre el login si no hay sesión', async () => {
    const user = userEvent.setup();
    const onOpenLogin = jasmine.createSpy('onOpenLogin');
    render(<AjustesPage user={null} isLoggedIn={false} onOpenLogin={onOpenLogin} />);
    expect(screen.getByRole('heading', { name: /acceso restringido/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));
    expect(onOpenLogin).toHaveBeenCalledTimes(1);
  });

  it('carga los datos del usuario desde el backend (GET /cuentas/{id})', async () => {
    instalarFetch([['GET', '/C011/7', DATOS]]);
    render(<AjustesPage user={userMock} isLoggedIn={true} />);
    expect(await screen.findByDisplayValue('Perez')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Juan');
    expect(screen.getByLabelText('Correo institucional')).toBeDisabled();
    expect(screen.getByLabelText('RUT')).toHaveValue('12345678-5');
  });

  it('valida campos obligatorios y que las contraseñas coincidan', async () => {
    const user = userEvent.setup();
    instalarFetch([['GET', '/C011/7', DATOS]]);
    render(<AjustesPage user={userMock} isLoggedIn={true} />);
    await screen.findByDisplayValue('Perez');

    await user.clear(screen.getByLabelText('Nombre'));
    await user.type(screen.getByLabelText('Nueva contraseña'), '123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), '456');
    await user.click(screen.getByRole('button', { name: /guardar cambios/i }));

    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText(/al menos 6 caracteres/i)).toBeInTheDocument();
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(llamadas('PUT').length).toBe(0);
  });

  it('actualiza el perfil con PUT y notifica a la aplicación', async () => {
    const user = userEvent.setup();
    const onUpdateUser = jasmine.createSpy('onUpdateUser');
    instalarFetch([
      ['GET', '/C011/7', DATOS],
      ['PUT', '/C014/7', (url, opts) => ({ ...DATOS, ...JSON.parse(opts.body), password: undefined })]
    ]);
    render(<AjustesPage user={userMock} isLoggedIn={true} onUpdateUser={onUpdateUser} />);
    await screen.findByDisplayValue('Perez');

    const apellido = screen.getByLabelText('Apellido');
    await user.clear(apellido);
    await user.type(apellido, 'Lopez');
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NuevaClave1');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'NuevaClave1');
    await user.click(screen.getByRole('button', { name: /guardar cambios/i }));

    await waitFor(() => expect(llamadas('PUT').length).toBe(1));
    expect(llamadas('PUT')[0].body).toEqual({ nombre: 'Juan', apellido: 'Lopez', email: 'juan@gmail.com', password: 'NuevaClave1' });
    expect(await screen.findByRole('alert')).toHaveTextContent(/datos actualizados correctamente/i);
    expect(onUpdateUser).toHaveBeenCalledWith(jasmine.objectContaining({ nombre: 'Juan Lopez', apellido: 'Lopez' }));
  });

  it('muestra el error que devuelve el backend', async () => {
    const user = userEvent.setup();
    instalarFetch([
      ['GET', '/C011/7', DATOS],
      ['PUT', '/C014/7', { mensaje: 'No tiene permisos para este recurso' }, 403]
    ]);
    render(<AjustesPage user={userMock} isLoggedIn={true} />);
    await screen.findByDisplayValue('Perez');
    await user.click(screen.getByRole('button', { name: /guardar cambios/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para este recurso');
  });
});
