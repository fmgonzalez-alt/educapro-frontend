import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContactoPage, validarContacto } from './ContactoPage';

describe('ContactoPage', () => {
  beforeEach(() => {
    render(<ContactoPage />);
  });

  it('muestra el título principal de la página', () => {
    expect(
      screen.getByRole('heading', { level: 1, name: /canales oficiales educapro/i })
    ).toBeInTheDocument();
  });

  it('muestra las tres tarjetas de contacto con su título', () => {
    expect(screen.getByRole('heading', { name: /correo electrónico/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /linkedin oficial/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /mesa central y sedes/i })).toBeInTheDocument();
    expect(screen.getAllByRole('heading').length).toBe(5);
  });

  it('muestra los correos de contacto y admisión', () => {
    expect(screen.getByText('contacto@educapro.cl')).toBeInTheDocument();
    expect(screen.getByText('admision@educapro.cl')).toBeInTheDocument();
  });

  it('muestra el enlace de LinkedIn con atributos seguros', () => {
    const enlace = screen.getByRole('link', { name: /linkedin\.com\/company\/educapro-cl/i });
    expect(enlace).toHaveAttribute('href', 'https://linkedin.com');
    expect(enlace).toHaveAttribute('target', '_blank');
    expect(enlace).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('muestra las sedes y el teléfono de la mesa central', () => {
    expect(screen.getByText(/santiago \| valparaíso \| concepción/i)).toBeInTheDocument();
    expect(screen.getByText(/\+56 2 2900 0000/)).toBeInTheDocument();
  });

  it('muestra el texto descriptivo de la página', () => {
    expect(
      screen.getByText(/medios oficiales de comunicación institucionales/i)
    ).toBeInTheDocument();
  });

  it('el formulario tiene etiquetas asociadas, autocompletar y sugerencias', () => {
    expect(screen.getByLabelText(/^nombre/i)).toHaveAttribute('autocomplete', 'name');
    expect(screen.getByLabelText(/correo electrónico \*/i)).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText(/^asunto/i)).toHaveAttribute('list', 'sugerencias-asunto');
    expect(document.querySelectorAll('#sugerencias-asunto option').length).toBe(5);
  });

  it('no envía el formulario vacío y muestra un mensaje en cada campo', async () => {
    const user = userEvent.setup();
    spyOn(window, 'open');
    await user.click(screen.getByRole('button', { name: /enviar mensaje/i }));
    expect(screen.getByText('Escribe tu nombre.')).toBeInTheDocument();
    expect(screen.getByText('Escribe tu correo.')).toBeInTheDocument();
    expect(screen.getByText('Elige la sede.')).toBeInTheDocument();
    expect(screen.getByText(/escribe o elige un asunto/i)).toBeInTheDocument();
    expect(screen.getByText(/al menos 10 caracteres/i)).toBeInTheDocument();
    expect(window.open).not.toHaveBeenCalled();
  });

  it('con datos válidos abre el correo con el mensaje y limpia el formulario', async () => {
    const user = userEvent.setup();
    spyOn(window, 'open');
    await user.type(screen.getByLabelText(/^nombre/i), 'Fernanda González');
    await user.type(screen.getByLabelText(/correo electrónico \*/i), 'fernanda@correo.cl');
    await user.selectOptions(screen.getByLabelText(/^sede/i), 'Santiago');
    await user.type(screen.getByLabelText(/^asunto/i), 'Certificados');
    await user.type(screen.getByLabelText(/^mensaje/i), 'Necesito mi certificado del curso.');
    await user.click(screen.getByRole('button', { name: /enviar mensaje/i }));
    expect(window.open).toHaveBeenCalled();
    expect(window.open.calls.mostRecent().args[0]).toMatch(/^mailto:contacto@educapro\.cl\?subject=Certificados/);
    expect(screen.getByRole('status')).toHaveTextContent(/mensaje listo/i);
    expect(screen.getByLabelText(/^nombre/i)).toHaveValue('');
  });

  it('validarContacto rechaza un correo mal escrito', () => {
    const errores = validarContacto({ nombre: 'Ana', email: 'ana@', sede: 'Santiago', asunto: 'Cursos', mensaje: 'Hola, quiero información' });
    expect(Object.keys(errores)).toEqual(['email']);
  });
});
