import { generarHtmlCertificado, descargarCertificado } from './certificado';

const DATOS = {
  estudiante: 'Estudiante Demo', rut: '19011022-2', curso: 'Gestión de Proyectos', codigoCurso: 'CRS005',
  horas: 35, profesor: 'Ana Rodríguez', nota: 6.0, codigo: 'CERT-EBF7CF9D', fecha: '2026-12-03T22:31:38'
};

describe('utils/certificado (Descargar certificado)', () => {
  it('incluye los datos reales del estudiante, el curso y el código de verificación', () => {
    const html = generarHtmlCertificado(DATOS);
    ['Estudiante Demo', '19011022-2', 'Gestión de Proyectos', 'CRS005', '35 horas', 'Ana Rodríguez', 'CERT-EBF7CF9D'].forEach((t) =>
      expect(html).toContain(t));
  });

  it('escapa el texto para que no se pueda inyectar HTML', () => {
    const html = generarHtmlCertificado({ ...DATOS, estudiante: '<script>alert(1)</script>' });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('abre el certificado en una ventana nueva lista para imprimir', () => {
    const doc = { write: jasmine.createSpy('write'), close: jasmine.createSpy('close') };
    const ventana = { document: doc, focus: jasmine.createSpy('focus') };
    spyOn(window, 'open').and.returnValue(ventana);
    expect(descargarCertificado(DATOS)).toBe(true);
    expect(doc.write).toHaveBeenCalledWith(jasmine.stringContaining('CERT-EBF7CF9D'));
    expect(doc.close).toHaveBeenCalled();
  });

  it('avisa (devuelve false) si el navegador bloquea la ventana', () => {
    spyOn(window, 'open').and.returnValue(null);
    expect(descargarCertificado(DATOS)).toBe(false);
  });
});
