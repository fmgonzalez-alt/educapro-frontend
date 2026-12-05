import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RutaProtegida } from './App';

describe('RutaProtegida (restricción de acceso por rol en el frontend)', () => {
  it('pide iniciar sesión si no hay usuario', async () => {
    const user = userEvent.setup();
    const onOpenLogin = jasmine.createSpy('onOpenLogin');
    render(<RutaProtegida isLoggedIn={false} user={null} onOpenLogin={onOpenLogin}><p>Contenido privado</p></RutaProtegida>);
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));
    expect(onOpenLogin).toHaveBeenCalled();
  });

  it('niega el panel admin a un DOCENTE', () => {
    render(<RutaProtegida isLoggedIn={true} user={{ nombre: 'Juan', rol: 'DOCENTE' }} roles={['ADMIN']}><p>Panel admin</p></RutaProtegida>);
    expect(screen.getByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument();
    expect(screen.queryByText('Panel admin')).not.toBeInTheDocument();
  });

  it('permite el panel docente a DOCENTE y ADMIN, pero no a ESTUDIANTE', () => {
    const { unmount } = render(<RutaProtegida isLoggedIn={true} user={{ rol: 'DOCENTE' }} roles={['ADMIN', 'DOCENTE']}><p>Libro de clases</p></RutaProtegida>);
    expect(screen.getByText('Libro de clases')).toBeInTheDocument();
    unmount();
    render(<RutaProtegida isLoggedIn={true} user={{ nombre: 'Ana', rol: 'ESTUDIANTE' }} roles={['ADMIN', 'DOCENTE']}><p>Libro de clases</p></RutaProtegida>);
    expect(screen.queryByText('Libro de clases')).not.toBeInTheDocument();
  });

  it('sin roles definidos basta con estar autenticado', () => {
    render(<RutaProtegida isLoggedIn={true} user={{ rol: 'ESTUDIANTE' }}><p>Mi progreso</p></RutaProtegida>);
    expect(screen.getByText('Mi progreso')).toBeInTheDocument();
  });
});
