// Certificado oficial de EducaPro (flujo del caso: Certificado -> "Descargar certificado").
// Se abre en una ventana nueva lista para imprimir o "Guardar como PDF".

const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Arma el HTML del certificado con los datos reales de la matrícula. */
export const generarHtmlCertificado = ({ estudiante, rut, curso, codigoCurso, horas, profesor, nota, codigo, fecha }) => {
  const fechaTexto = fecha ? new Date(fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }) : new Date().toLocaleDateString('es-CL');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Certificado ${escapar(codigo)} - EducaPro</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #1f2937; margin: 0; }
  .marco { border: 10px double #1e3a8a; padding: 40px 60px; text-align: center; min-height: 150mm; box-sizing: border-box; }
  .logo { font: bold 34px Arial, sans-serif; color: #2563eb; }
  .logo span { color: #111827; }
  h1 { font-size: 40px; letter-spacing: 4px; margin: 18px 0 6px; color: #1e3a8a; }
  .texto { font-size: 18px; margin: 10px 0; }
  .nombre { font-size: 32px; font-weight: bold; margin: 14px 0; border-bottom: 1px solid #9ca3af; display: inline-block; padding: 0 30px 6px; }
  .curso { font-size: 24px; font-weight: bold; color: #1e3a8a; }
  .datos { display: flex; justify-content: center; gap: 40px; margin-top: 24px; font-size: 15px; }
  .pie { margin-top: 36px; font-size: 13px; color: #4b5563; }
  .acciones { text-align: center; margin: 16px; }
  @media print { .acciones { display: none; } }
</style>
</head>
<body>
  <div class="acciones"><button onclick="window.print()">Imprimir / Guardar como PDF</button></div>
  <div class="marco">
    <div class="logo">Educa<span>Pro</span></div>
    <div class="texto">Instituto de Formación Técnica y Profesional</div>
    <h1>CERTIFICADO</h1>
    <div class="texto">Se certifica que</div>
    <div class="nombre">${escapar(estudiante)}</div>
    <div class="texto">RUT ${escapar(rut || '—')}, aprobó satisfactoriamente el curso</div>
    <div class="curso">${escapar(codigoCurso)} · ${escapar(curso)}</div>
    <div class="datos">
      <div><strong>Duración:</strong> ${escapar(horas)} horas</div>
      <div><strong>Nota final:</strong> ${escapar(nota ?? '—')}</div>
      <div><strong>Profesor:</strong> ${escapar(profesor)}</div>
    </div>
    <div class="pie">
      Emitido el ${escapar(fechaTexto)} · Código de verificación: <strong>${escapar(codigo)}</strong><br>
      Santiago · Valparaíso · Concepción
    </div>
  </div>
</body>
</html>`;
};

/** Abre el certificado en una ventana nueva para imprimirlo o guardarlo como PDF. Devuelve false si el navegador bloqueó la ventana. */
export const descargarCertificado = (datos) => {
  const ventana = window.open('', '_blank');
  if (!ventana) return false;
  ventana.document.write(generarHtmlCertificado(datos));
  ventana.document.close();
  ventana.focus();
  return true;
};
