import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginModal } from './LoginModal';
import { instalarFetch, llamadas } from '../testing/fetchMock';

const abrir = (props = {}) =>
  render(<LoginModal isOpen onClose={jasmine.createSpy('onClose')} onLoginSuccess={jasmine.createSpy('onLoginSuccess')} {...props} />);

describe('LoginModal (inicio de sesión y registro)', () => {
  afterEach(() => localStorage.clear());

  it('cada campo tiene su etiqueta asociada y autocompletar', () => {
    abrir();
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText(/contraseña/i)).toHaveAttribute('autocomplete', 'current-password');
  });

  it('no envía el formulario vacío y muestra los errores', async () => {
    const user = userEvent.setup();
    instalarFetch([]);
    abrir();
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(screen.getByText(/ingresa un correo electrónico válido/i)).toBeInTheDocument();
    expect(screen.getByText(/la contraseña es obligatoria/i)).toBeInTheDocument();
    expect(window.fetch).not.toHaveBeenCalled();
  });

  it('inicia sesión con POST al código C001 del gateway', async () => {
    const user = userEvent.setup();
    const onLoginSuccess = jasmine.createSpy('onLoginSuccess');
    instalarFetch([['POST', '/C001', { token: 't', idUsuario: 13, nombre: 'Estudiante', apellido: 'Demo', email: 'estudiante@gmail.com', rol: 'ESTUDIANTE' }]]);
    abrir({ onLoginSuccess });
    await user.type(screen.getByLabelText(/correo electrónico/i), 'estudiante@gmail.com');
    await user.type(screen.getByLabelText(/contraseña/i), 'Alumno2026');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    await waitFor(() => expect(onLoginSuccess).toHaveBeenCalled());
    expect(llamadas('POST')[0].url).toMatch(/\/C001$/);
  });

  it('en modo registro pide nombre, apellido y RUT', async () => {
    const user = userEvent.setup();
    instalarFetch([]);
    abrir();
    await user.click(screen.getByRole('button', { name: /crear cuenta nueva/i }));
    expect(screen.getByLabelText(/^nombre/i)).toHaveAttribute('autocomplete', 'given-name');
    expect(screen.getByLabelText(/contraseña/i)).toHaveAttribute('autocomplete', 'new-password');
    await user.click(screen.getByRole('button', { name: 'Registrarme' }));
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText(/ingresa un rut válido/i)).toBeInTheDocument();
  });
});
