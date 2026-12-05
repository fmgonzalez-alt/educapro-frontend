import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { CheckoutPage } from './CheckoutPage';
import { instalarFetch, llamadas } from '../testing/fetchMock';

const USER = { idUsuario: 13, nombre: 'Estudiante Demo', rut: '19011022-2', rol: 'ESTUDIANTE' };
const FUNDAMENTOS = { id: 'CRS001', idNumerico: 1, codigo: 'CRS001', nombre: 'Fundamentos de Programación', profesor: 'Juan López', precio: 250000 };
const DISENO = { id: 'CRS002', idNumerico: 2, codigo: 'CRS002', nombre: 'Diseño Gráfico Digital', profesor: 'María González', precio: 220000 };

const renderCheckout = (cart) => {
  const onRemove = jasmine.createSpy('onRemove');
  const onClear = jasmine.createSpy('onClear');
  render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/checkout" element={<CheckoutPage cart={cart} user={USER} onRemove={onRemove} onClear={onClear} />} />
        <Route path="/pago-exitoso" element={<p>Pago Institucional Realizado</p>} />
      </Routes>
    </MemoryRouter>
  );
  return { onRemove, onClear };
};

describe('CheckoutPage (pago de la matrícula)', () => {
  beforeEach(() => localStorage.setItem('educapro_user', JSON.stringify(USER)));
  afterEach(() => localStorage.clear());

  it('quita del carrito un curso que ya está matriculado y pagado, y lo explica', async () => {
    instalarFetch([['GET', '/C041', [{ idInscripcion: 5, idCurso: 1, idEstado: 1, montoPagado: 250000, metodoPago: 'Tarjeta' }]]]);
    const { onRemove } = renderCheckout([FUNDAMENTOS, DISENO]);
    // findByRole espera a que llegue la respuesta del backend y aparezca el aviso
    const aviso = await screen.findByRole('status');
    expect(onRemove).toHaveBeenCalledWith('CRS001');
    expect(onRemove).not.toHaveBeenCalledWith('CRS002');
    expect(aviso).toHaveTextContent(/ya está matriculado y pagado \(matrícula #5, \$250\.000 con Tarjeta\)/);
  });

  it('una matrícula anulada no bloquea volver a comprar el curso', async () => {
    instalarFetch([['GET', '/C041', [{ idInscripcion: 3, idCurso: 1, idEstado: 6 }]]]);
    const { onRemove } = renderCheckout([FUNDAMENTOS]);
    await waitFor(() => expect(window.fetch).toHaveBeenCalled());
    expect(onRemove).not.toHaveBeenCalled();
  });

  it('paga el carrito con el método elegido y muestra el comprobante', async () => {
    const user = userEvent.setup();
    instalarFetch([
      ['GET', '/C041', []],
      ['POST', '/C044', { idInscripcion: 6, montoPagado: 220000 }, 201]
    ]);
    const { onClear } = renderCheckout([DISENO]);
    await user.click(screen.getByLabelText(/débito/i));
    await user.click(screen.getByRole('button', { name: /confirmar y pagar matrícula/i }));
    expect(await screen.findByText('Pago Institucional Realizado')).toBeInTheDocument();
    expect(llamadas('POST')[0].body).toEqual({ idEstudiante: 13, idCurso: 2, metodoPago: 'Débito' });
    expect(onClear).toHaveBeenCalled();
  });

  it('crédito: exige elegir cuotas, muestra el valor de cada una y registra el número de cuotas', async () => {
    const user = userEvent.setup();
    spyOn(window, 'alert');
    instalarFetch([
      ['GET', '/C041', []],
      ['POST', '/C044', { idInscripcion: 7, montoPagado: 220000 }, 201]
    ]);
    renderCheckout([DISENO]);
    await user.click(screen.getByLabelText(/crédito/i));
    await user.click(screen.getByRole('button', { name: /confirmar y pagar matrícula/i }));
    expect(window.alert).toHaveBeenCalledWith(jasmine.stringContaining('cuotas'));

    expect(screen.getByRole('option', { name: '4 cuotas de $55.000 sin interés' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/número de cuotas/i), '4');
    await user.click(screen.getByRole('button', { name: /confirmar y pagar matrícula/i }));
    expect(await screen.findByText('Pago Institucional Realizado')).toBeInTheDocument();
    expect(llamadas('POST')[0].body.metodoPago).toBe('Crédito 4 cuotas');
  });

  it('efectivo: avisa que el pago se tramita en la sucursal', async () => {
    const user = userEvent.setup();
    instalarFetch([['GET', '/C041', []]]);
    renderCheckout([DISENO]);
    await user.click(screen.getByLabelText(/efectivo/i));
    expect(screen.getByText(/acércate a nuestra sucursal para tramitar el pago/i)).toBeInTheDocument();
  });
});
