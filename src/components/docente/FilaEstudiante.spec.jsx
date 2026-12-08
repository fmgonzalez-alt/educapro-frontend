import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilaEstudiante } from './FilaEstudiante';

const handlers = () => ({
  onGuardarNotas: jasmine.createSpy('onGuardarNotas'),
  onEliminarNotas: jasmine.createSpy('onEliminarNotas'),
  onMarcarAsistencia: jasmine.createSpy('onMarcarAsistencia'),
  onCambiarAsistencia: jasmine.createSpy('onCambiarAsistencia'),
  onEliminarAsistencia: jasmine.createSpy('onEliminarAsistencia'),
  onEmitirCertificado: jasmine.createSpy('onEmitirCertificado'),
  onReemitirCertificado: jasmine.createSpy('onReemitirCertificado'),
  onRevocarCertificado: jasmine.createSpy('onRevocarCertificado')
});

const renderFila = (props = {}) => {
  const h = handlers();
  render(
    <table><tbody>
      <FilaEstudiante
        matricula={{ idInscripcion: 10, idEstudiante: 7, idEstado: 2 }}
        nombre="Estudiante Demo"
        calificacion={undefined}
        asistencias={[]}
        certificado={undefined}
        {...h}
        {...props}
      />
    </tbody></table>
  );
  return h;
};

describe('FilaEstudiante (libro de clases)', () => {
  it('no guarda notas fuera del rango 1.0 - 7.0', async () => {
    const user = userEvent.setup();
    const h = renderFila();
    await user.type(screen.getByLabelText('Nota 1 de Estudiante Demo'), '8');
    await user.type(screen.getByLabelText('Nota 2 de Estudiante Demo'), '5');
    await user.type(screen.getByLabelText('Nota 3 de Estudiante Demo'), '5');
    await user.click(screen.getByRole('button', { name: /guardar notas \(post\)/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/entre 1.0 y 7.0/);
    expect(h.onGuardarNotas).not.toHaveBeenCalled();
  });

  it('guarda notas válidas (POST cuando aún no tiene)', async () => {
    const user = userEvent.setup();
    const h = renderFila();
    await user.type(screen.getByLabelText('Nota 1 de Estudiante Demo'), '5.5');
    await user.type(screen.getByLabelText('Nota 2 de Estudiante Demo'), '6');
    await user.type(screen.getByLabelText('Nota 3 de Estudiante Demo'), '4.2');
    await user.click(screen.getByRole('button', { name: /guardar notas \(post\)/i }));
    expect(h.onGuardarNotas).toHaveBeenCalledWith(jasmine.objectContaining({ idInscripcion: 10 }), undefined, { nota1: 5.5, nota2: 6, nota3: 4.2 });
  });

  it('con notas existentes ofrece actualizar (PUT) y borrar (DELETE)', async () => {
    const user = userEvent.setup();
    const cal = { idCalificacion: 3, nota1: 5, nota2: 5, nota3: 5, promedioFinal: 5 };
    const h = renderFila({ calificacion: cal });
    expect(screen.getByLabelText('Nota 1 de Estudiante Demo')).toHaveValue(5);
    await user.click(screen.getByRole('button', { name: /actualizar notas \(put\)/i }));
    expect(h.onGuardarNotas).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /borrar notas/i }));
    expect(h.onEliminarNotas).toHaveBeenCalledWith(cal);
  });

  it('calcula el porcentaje de asistencia y marca presente/ausente', async () => {
    const user = userEvent.setup();
    const asistencias = [
      { idAsistencia: 1, fecha: '2026-11-02', presente: true },
      { idAsistencia: 2, fecha: '2026-11-03', presente: true },
      { idAsistencia: 3, fecha: '2026-11-04', presente: true },
      { idAsistencia: 4, fecha: '2026-11-05', presente: false }
    ];
    const h = renderFila({ asistencias });
    expect(screen.getByText('75%')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Presente' }));
    expect(h.onMarcarAsistencia).toHaveBeenCalledWith(jasmine.objectContaining({ idInscripcion: 10 }), true);
    await user.click(screen.getByRole('button', { name: 'Ausente' }));
    expect(h.onMarcarAsistencia).toHaveBeenCalledWith(jasmine.objectContaining({ idInscripcion: 10 }), false);
  });

  it('el detalle de asistencia permite cambiar (PUT) y eliminar (DELETE)', async () => {
    const user = userEvent.setup();
    const registro = { idAsistencia: 1, fecha: '2026-11-02', presente: true };
    const h = renderFila({ asistencias: [registro] });
    await user.click(screen.getByRole('button', { name: 'Detalle' }));
    await user.click(screen.getByTitle('Cambiar (PUT)'));
    expect(h.onCambiarAsistencia).toHaveBeenCalledWith(registro);
    await user.click(screen.getByRole('button', { name: 'Eliminar asistencia del 2026-11-02' }));
    expect(h.onEliminarAsistencia).toHaveBeenCalledWith(registro);
  });

  it('solo ofrece emitir certificado cuando la matrícula está Aprobada', async () => {
    const user = userEvent.setup();
    const h = renderFila({ matricula: { idInscripcion: 10, idEstudiante: 7, idEstado: 3 } });
    await user.click(screen.getByRole('button', { name: /emitir certificado/i }));
    expect(h.onEmitirCertificado).toHaveBeenCalled();
  });

  it('una matrícula anulada no permite registrar nada', () => {
    renderFila({ matricula: { idInscripcion: 10, idEstudiante: 7, idEstado: 6 } });
    expect(screen.getByText('Matrícula anulada')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /guardar notas/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Presente' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Nota 1 de Estudiante Demo')).toBeDisabled();
  });

  it('con certificado emitido permite reemitir (PUT) y revocar (DELETE)', async () => {
    const user = userEvent.setup();
    const cert = { idCertificado: 4, idInscripcion: 10, codigoVerificacion: 'CERT-ABC12345' };
    const h = renderFila({ matricula: { idInscripcion: 10, idEstudiante: 7, idEstado: 5 }, certificado: cert });
    expect(screen.getByText('CERT-ABC12345')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reemitir \(put\)/i }));
    expect(h.onReemitirCertificado).toHaveBeenCalledWith(cert);
    await user.click(screen.getByRole('button', { name: /revocar \(delete\)/i }));
    expect(h.onRevocarCertificado).toHaveBeenCalledWith(cert);
  });
});
