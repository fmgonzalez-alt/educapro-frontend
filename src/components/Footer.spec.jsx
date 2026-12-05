import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Footer } from './Footer';

describe('Footer', () => {
  beforeEach(() => render(<MemoryRouter><Footer /></MemoryRouter>));

  it('es un pie de página (contentinfo) con las sedes', () => {
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByText(/santiago · valparaíso · concepción/i)).toBeInTheDocument();
  });

  it('tiene enlaces internos a las páginas principales', () => {
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Contacto' })).toHaveAttribute('href', '/contacto');
  });

  it('tiene enlaces de correo y teléfono', () => {
    expect(screen.getByRole('link', { name: 'contacto@educapro.cl' })).toHaveAttribute('href', 'mailto:contacto@educapro.cl');
    expect(screen.getByRole('link', { name: '+56 2 2900 0000' })).toHaveAttribute('href', 'tel:+56229000000');
  });
});
