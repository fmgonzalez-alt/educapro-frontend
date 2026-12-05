import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PagoExitoso } from './PagoExitoso';

const base = {
  idOperacion: 'OP-123456', estudiante: 'Estudiante Demo', rut: '19011022-2', correo: 'estudiante@gmail.com', sede: 'Sede Central / Online',
  cursos: [{ id: 'CRS002', codigo: 'CRS002', nombre: 'Diseño Gráfico Digital', profesor: 'María González', precio: 220000 }], total: 220000
};

const renderComprobante = (comprobante) =>
  render(<MemoryRouter initialEntries={[{ pathname: '/pago-exitoso', state: { comprobante } }]}><PagoExitoso /></MemoryRouter>);

describe('PagoExitoso (comprobante según el método de pago)', () => {
  it('débito: muestra "¡Pago realizado con éxito!" y Aprobado', () => {
    renderComprobante({ ...base, metodoPago: 'Débito', estadoPago: 'pagado' });
    expect(screen.getByRole('heading', { name: /pago realizado con éxito/i })).toBeInTheDocument();
    expect(screen.getByText('Aprobado')).toBeInTheDocument();
  });

  it('crédito: muestra el éxito y el detalle de las cuotas', () => {
    renderComprobante({ ...base, metodoPago: 'Crédito 4 cuotas', estadoPago: 'pagado', cuotas: 4, valorCuota: 55000 });
    expect(screen.getByRole('heading', { name: /pago realizado con éxito/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/4 cuotas de \$55\.000 CLP sin interés/);
  });

  it('efectivo: indica acercarse a la sucursal y queda pendiente de pago', () => {
    renderComprobante({ ...base, metodoPago: 'Efectivo', estadoPago: 'pendiente' });
    expect(screen.getByRole('heading', { name: /matrícula registrada/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Acércate a nuestra sucursal para tramitar el pago.');
    expect(screen.getByText('Pendiente de pago')).toBeInTheDocument();
    expect(screen.getByText('Total a pagar en sucursal:')).toBeInTheDocument();
  });

  it('sin comprobante ofrece volver al inicio', () => {
    render(<MemoryRouter><PagoExitoso /></MemoryRouter>);
    expect(screen.getByText(/no se registra información de pago/i)).toBeInTheDocument();
  });
});
