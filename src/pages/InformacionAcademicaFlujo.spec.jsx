import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InformacionAcademica } from './InformacionAcademica';
import { instalarFetch, llamadas } from '../testing/fetchMock';

const USER = { idUsuario: 13, nombre: 'Estudiante Demo', rut: '19011022-2', rol: 'ESTUDIANTE' };

const backend = (extra = []) =>
  instalarFetch([
    ...extra,
    ['GET', '/C041', [
      { idInscripcion: 7, idEstudiante: 13, idCurso: 4, idEstado: 4, montoPagado: 280000 },
      { idInscripcion: 8, idEstudiante: 13, idCurso: 5, idEstado: 5, montoPagado: 230000 }
    ]],
    ['GET', '/C071', [{ idCalificacion: 1, idInscripcion: 8, promedioFinal: 6.0 }]],
    ['GET', '/C081', []],
    ['GET', '/C091', [{ idCertificado: 3, idInscripcion: 8, codigoVerificacion: 'CERT-EBF7CF9D', fechaEmision: '2026-12-03T22:31:38' }]],
    ['GET', '/C020', [
      { idCurso: 4, codigo: 'CRS004', nombre: 'Electrónica Básica', area: 'Oficios Técnicos', duracionHoras: 45, precio: 280000, cupoMaximo: 15, idDocente: 10, idEstado: 1 },
      { idCurso: 5, codigo: 'CRS005', nombre: 'Gestión de Proyectos', area: 'Administración', duracionHoras: 35, precio: 230000, cupoMaximo: 20, idDocente: 11, idEstado: 1 }
    ]],
    ['GET', '/C030', [{ idUsuario: 10, nombre: 'Luis', apellido: 'Pérez' }, { idUsuario: 11, nombre: 'Ana', apellido: 'Rodríguez' }]],
    ['POST', '/C102', { idRecuperacion: 1, idInscripcion: 7, estado: 'PENDIENTE' }, 201]
  ]);

describe('InformacionAcademica - flujo del caso (recuperación y certificado)', () => {
  it('un curso Reprobado permite solicitar recuperación con motivo (POST)', async () => {
    const user = userEvent.setup();
    backend();
    render(<InformacionAcademica user={USER} />);
    await user.click(await screen.findByRole('button', { name: 'Solicitar recuperación' }));

    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/indica el motivo/i);

    await user.type(screen.getByLabelText(/motivo de la solicitud de recuperación/i), 'Estuve enfermo en la prueba final');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    await waitFor(() => expect(llamadas('POST')[0].body).toEqual({ idInscripcion: 7, motivo: 'Estuve enfermo en la prueba final' }));
    expect(await screen.findByText(/solicitud de recuperación enviada/i)).toBeInTheDocument();
  });

  it('un curso Certificado permite descargar el certificado con los datos reales', async () => {
    const user = userEvent.setup();
    backend();
    const doc = { write: jasmine.createSpy('write'), close: jasmine.createSpy('close') };
    spyOn(window, 'open').and.returnValue({ document: doc, focus: () => {} });
    render(<InformacionAcademica user={USER} />);
    await user.click(await screen.findByRole('button', { name: 'Descargar certificado' }));
    const html = doc.write.calls.mostRecent().args[0];
    expect(html).toContain('Estudiante Demo');
    expect(html).toContain('Gestión de Proyectos');
    expect(html).toContain('Ana Rodríguez');
    expect(html).toContain('CERT-EBF7CF9D');
  });
});
