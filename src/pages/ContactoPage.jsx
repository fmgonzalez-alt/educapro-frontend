import React, { useState } from 'react';
import { validarEmail } from '../utils/validaciones';

const SEDES = ['Santiago', 'Valparaíso', 'Concepción'];
const ASUNTOS = ['Información de cursos', 'Matrícula y pagos', 'Certificados', 'Recuperación de un curso', 'Convenios empresas'];
const VACIO = { nombre: '', email: '', sede: '', asunto: '', mensaje: '' };

/** Valida el formulario de contacto. Devuelve un objeto { campo: mensaje } solo con los errores. */
export const validarContacto = (f) => {
  const e = {};
  if (!f.nombre.trim()) e.nombre = 'Escribe tu nombre.';
  else if (f.nombre.trim().length < 3) e.nombre = 'El nombre debe tener al menos 3 letras.';
  if (!f.email.trim()) e.email = 'Escribe tu correo.';
  else if (!validarEmail(f.email)) e.email = 'El correo no es válido (ejemplo: nombre@correo.cl).';
  if (!SEDES.includes(f.sede)) e.sede = 'Elige la sede.';
  if (!f.asunto.trim()) e.asunto = 'Escribe o elige un asunto.';
  if (f.mensaje.trim().length < 10) e.mensaje = 'El mensaje debe tener al menos 10 caracteres.';
  else if (f.mensaje.length > 500) e.mensaje = 'El mensaje no puede superar 500 caracteres.';
  return e;
};

export const ContactoPage = () => {
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [enviado, setEnviado] = useState(false);

  const cambiar = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrores({ ...errores, [e.target.name]: undefined });
    setEnviado(false);
  };

  // Al enviar se valida; si todo está bien se abre el correo del usuario con el mensaje listo para mandar
  const enviar = (e) => {
    e.preventDefault();
    const encontrados = validarContacto(form);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    const cuerpo = `Nombre: ${form.nombre.trim()}\nCorreo: ${form.email.trim()}\nSede: ${form.sede}\n\n${form.mensaje.trim()}`;
    window.open(`mailto:contacto@educapro.cl?subject=${encodeURIComponent(form.asunto.trim())}&body=${encodeURIComponent(cuerpo)}`, '_self');
    setEnviado(true);
    setForm(VACIO);
  };

  const clase = (campo, base = 'form-control') => `${base} ${errores[campo] ? 'is-invalid' : ''}`;

  return (
    <div 
      style={{ 
        backgroundColor: '#181414', 
        color: '#d7cdbb',
        minHeight: 'calc(100vh - 60px)', 
        paddingTop: '4rem', 
        paddingBottom: '4rem' 
      }}
    >
      <div className="container" style={{ maxWidth: '950px' }}>
        <div 
          className="p-4 p-md-5 rounded-4 shadow-lg"
          style={{ backgroundColor: '#443434', border: '1px solid #c4827e' }}
        >
          <span 
            className="badge mb-3 px-3 py-2 fw-bold text-uppercase shadow-sm"
            style={{ backgroundColor: '#c4827e', color: '#ffffff' }}
          >
            Información de Contacto
          </span>
          <h1 className="fw-bold text-white mb-2">Canales Oficiales EducaPro</h1>
          <p className="lead mb-4" style={{ color: '#e3c0be' }}>
            A continuación se presentan los medios oficiales de comunicación institucionales para atención a estudiantes, docentes y convenios.
          </p>

          <div className="row g-4 text-light">
            <div className="col-12 col-md-4">
              <div className="p-4 rounded-3 h-100" style={{ backgroundColor: '#2b2222', border: '1px solid #c4827e' }}>
                <div className="fs-2 mb-2">✉️</div>
                <h5 className="fw-bold text-white mb-2">Correo Electrónico</h5>
                <p className="small mb-1 text-warning font-monospace">contacto@educapro.cl</p>
                <p className="small mb-0 text-warning font-monospace">admision@educapro.cl</p>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="p-4 rounded-3 h-100" style={{ backgroundColor: '#2b2222', border: '1px solid #c4827e' }}>
                <div className="fs-2 mb-2">💼</div>
                <h5 className="fw-bold text-white mb-2">LinkedIn Oficial</h5>
                <a 
                  href="https://linkedin.com" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="small text-warning text-decoration-none fw-semibold d-block mb-1"
                >
                  linkedin.com/company/educapro-cl
                </a>
                <small className="text-muted">Red profesional e inserción laboral</small>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="p-4 rounded-3 h-100" style={{ backgroundColor: '#2b2222', border: '1px solid #c4827e' }}>
                <div className="fs-2 mb-2">📍</div>
                <h5 className="fw-bold text-white mb-2">Mesa Central y Sedes</h5>
                <p className="small mb-1 text-light">Santiago | Valparaíso | Concepción</p>
                <p className="small mb-0 text-warning fw-bold">Mesa Central: +56 2 2900 0000</p>
              </div>
            </div>
          </div>

          <section className="ep-formulario p-4 mt-4" aria-labelledby="titulo-formulario">
            <h2 id="titulo-formulario" className="h4 fw-bold text-white mb-1">Escríbenos</h2>
            <p className="small mb-3" style={{ color: '#e3c0be' }}>Los campos con * son obligatorios.</p>

            {enviado && (
              <div className="alert alert-success py-2" role="status">
                Mensaje listo: se abrió tu correo para enviarlo a contacto@educapro.cl.
              </div>
            )}

            <form onSubmit={enviar} noValidate>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="contacto-nombre" className="form-label">Nombre *</label>
                  <input id="contacto-nombre" name="nombre" type="text" autoComplete="name" maxLength={100}
                    placeholder="Ej: Fernanda González" className={clase('nombre')} value={form.nombre} onChange={cambiar}
                    aria-describedby="error-nombre" />
                  {errores.nombre && <div id="error-nombre" className="invalid-feedback">{errores.nombre}</div>}
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="contacto-email" className="form-label">Correo electrónico *</label>
                  <input id="contacto-email" name="email" type="email" autoComplete="email" inputMode="email" maxLength={120}
                    placeholder="nombre@correo.cl" className={clase('email')} value={form.email} onChange={cambiar}
                    aria-describedby="error-email" />
                  {errores.email && <div id="error-email" className="invalid-feedback">{errores.email}</div>}
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="contacto-sede" className="form-label">Sede *</label>
                  <select id="contacto-sede" name="sede" className={clase('sede', 'form-select')} value={form.sede} onChange={cambiar}
                    aria-describedby="error-sede">
                    <option value="">-- Elige tu sede --</option>
                    {SEDES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {errores.sede && <div id="error-sede" className="invalid-feedback">{errores.sede}</div>}
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="contacto-asunto" className="form-label">Asunto *</label>
                  <input id="contacto-asunto" name="asunto" type="text" list="sugerencias-asunto" autoComplete="off" maxLength={80}
                    placeholder="Escribe o elige una sugerencia" className={clase('asunto')} value={form.asunto} onChange={cambiar}
                    aria-describedby="error-asunto" />
                  <datalist id="sugerencias-asunto">
                    {ASUNTOS.map((a) => <option key={a} value={a} />)}
                  </datalist>
                  {errores.asunto && <div id="error-asunto" className="invalid-feedback">{errores.asunto}</div>}
                </div>
                <div className="col-12">
                  <label htmlFor="contacto-mensaje" className="form-label">Mensaje *</label>
                  <textarea id="contacto-mensaje" name="mensaje" rows={4} maxLength={500}
                    placeholder="Cuéntanos en qué te podemos ayudar (mínimo 10 caracteres)" className={clase('mensaje')}
                    value={form.mensaje} onChange={cambiar} aria-describedby="ayuda-mensaje error-mensaje" />
                  <div id="ayuda-mensaje" className="form-text text-light opacity-75">{form.mensaje.length}/500 caracteres</div>
                  {errores.mensaje && <div id="error-mensaje" className="invalid-feedback d-block">{errores.mensaje}</div>}
                </div>
              </div>
              <button type="submit" className="btn btn-light ep-boton px-4 mt-3">Enviar mensaje</button>
            </form>
          </section>

        </div>
      </div>
    </div>
  );
};